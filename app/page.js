import fs from 'fs/promises';
import path from 'path';
import { readJSONSafe } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

function attrHTML(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function when(condition, trueValue, falseValue = '') {
  return condition ? trueValue : falseValue;
}

function ifElse(condition, trueFn, falseFn) {
  return condition ? trueFn() : falseFn();
}

// Replace a regex match once, with proper string replacement handling
// The replacement can use $1, $2 etc. as backreferences to capture groups
// AND can also contain literal $1, $2 as text using a special escape mechanism
function replaceOnce(html, regex, replacementBuilder) {
  let done = false;
  return html.replace(regex, (...args) => {
    if (done) return args[0]; // Subsequent matches return original match
    done = true;

    // Build the replacement string using the builder function
    // This allows proper access to capture groups and safe string building
    const replacement = replacementBuilder(args);

    // Safely expand $1, $2, etc. backreferences
    // Only expand patterns that look like actual backreferences ($1, $2, $3...)
    // Literal $1, $2 text should be left as-is if they're part of the intended content
    const expanded = String(replacement).replace(/\$(\$|[0-9]+)/g, (_, token) => {
      if (token === '$') return '$';
      if (token === '&') return args[0];
      const n = Number(token);
      return args[n] !== undefined ? String(args[n]) : '';
    });

    return expanded;
  });
}

// Replace multiple matches sequentially with values array
function replaceSequential(html, regex, values) {
  let index = 0;
  return html.replace(regex, (full, prefix, suffix) => {
    const value = values[index++];
    if (value === undefined) return full;
    return `${prefix || ''}${esc(value)}${suffix || ''}`;
  });
}

function sectionHtml(category) {
  return `<a class="category-card" href="#new-arrivals" data-category="${attrHTML(category.slug)}">
    <div class="category-media">
      <img src="${attrHTML(category.image || '')}" alt="${attrHTML(`${category.name} collection`)}" loading="lazy" decoding="async" />
    </div>
    <div class="category-overlay"></div>
    <div class="category-content">
      <p class="category-label">${attrHTML(String(category.displayOrder || '').padStart(2, '0'))}</p>
      <h3 class="category-name">${esc(category.name)}</h3>
      <span class="category-link">Shop Now <span class="arrow">&rarr;</span></span>
    </div>
  </a>`;
}

export default async function HomePage() {
  const raw = await fs.readFile(path.join(process.cwd(), 'index.html'), 'utf8');
  let html = raw
    .replace(/<!doctype html>[\s\S]*?<body[^>]*>/i, '')
    .replace(/<\/body>[\s\S]*$/i, '');

  html = html
    .replace(/<link rel="preconnect"[^>]*>/g, '')
    .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '')
    .replace(/<link rel="stylesheet" href="styles\.css"[^>]*>/g, '');

  const [homepage, settings, categoriesRaw] = await Promise.all([
    readJSONSafe('homepage.json', {}),
    readJSONSafe('settings.json', {}),
    readJSONSafe('categories.json', []),
  ]);
  const categories = Array.isArray(categoriesRaw)
    ? categoriesRaw.filter((c) => c.enabled !== false).sort((a, b) => (a.displayOrder || 99) - (b.displayOrder || 99)).slice(0, 4)
    : [];

  const h = homepage || {};
  const announcement = h.announcement || {};
  if (announcement.enabled === false) {
    html = html.replace(/<div class="announcement-bar">[\s\S]*?<!-- Header -->/, '<!-- Header -->');
  } else {
    if (announcement.text) {
      html = replaceOnce(html, /<p class="announcement-text">[\s\S]*?<\/p>/,
        (args) => `<p class="announcement-text">${esc(announcement.text)}</p>`);
    }
    if (announcement.backgroundColor || announcement.textColor) {
      html = replaceOnce(html, /<div class="announcement-bar">/,
        (args) => `<div class="announcement-bar" style="background:${attrHTML(announcement.backgroundColor || '#15120F')};color:${attrHTML(announcement.textColor || '#EDE4D6')}">`);
    }
  }

  const hero = h.hero || {};
  
  // Hero eyebrow
  if (hero.eyebrow) {
    html = replaceOnce(html, /<p class="eyebrow hero-eyebrow">[\s\S]*?<\/p>/,
      (args) => `<p class="eyebrow hero-eyebrow">${esc(hero.eyebrow)}</p>`);
  }
  
  // Hero heading
  if (hero.heading) {
    html = replaceOnce(html, /<h1 class="hero-title">[\s\S]*?<\/h1>/,
      (args) => `<h1 class="hero-title">${esc(hero.heading).replace(/\n/g, '<br>')}</h1>`);
  }
  
  // Hero subheading
  if (hero.subheading) {
    html = replaceOnce(html, /<p class="hero-sub">[\s\S]*?<\/p>/,
      (args) => `<p class="hero-sub">${esc(hero.subheading)}</p>`);
  }
  
  // Hero desktop image: replace using replaceOnce for proper backreference handling
  if (hero.desktopImage) {
    html = replaceOnce(html, /(<img src=")[^"]*(" alt="Luxury handbag in a soft neutral setting")[^>]*>/g,
      (args) => {
        // args[0] = full match, args[1] = '<img src="', args[2] = '" alt="Luxury handbag in a soft neutral setting"'
        const url = attrHTML(hero.desktopImage);
        // Use the captured groups properly - return the full replacement without $1/$2 template literals
        return `${args[1]}${url}${args[2]}`;
      });
  }

  // Hero primary button
  if (hero.primaryButtonText) {
    html = replaceOnce(html, /(<a class="btn btn-primary" href="#new-arrivals" id="hero-shop-btn">)[^<]*(<\/a>)/,
      (args) => `$1${esc(hero.primaryButtonText)}$2`);
  }
  if (hero.primaryButtonLink) {
    html = replaceOnce(html, /<a class="btn btn-primary" href="[^"]*" id="hero-shop-btn">/,
      (args) => `<a class="btn btn-primary" href="${attrHTML(hero.primaryButtonLink)}" id="hero-shop-btn">`);
  }
  // Hero secondary button
  if (hero.secondaryButtonText) {
    html = replaceOnce(html, /(<a class="btn btn-outline-light" href="#new-arrivals" id="hero-explore-btn">)[^<]*(<\/a>)/,
      (args) => `$1${esc(hero.secondaryButtonText)}$2`);
  }
  if (hero.secondaryButtonLink) {
    html = replaceOnce(html, /<a class="btn btn-outline-light" href="[^"]*" id="hero-explore-btn">/,
      (args) => `<a class="btn btn-outline-light" href="${attrHTML(hero.secondaryButtonLink)}" id="hero-explore-btn">`);
  }

  const shop = h.shopByCategory || {};
  if (shop.enabled === false) {
    html = html.replace(/<section class="section section-categories"[\s\S]*?<\/section>/, '');
  } else {
    if (shop.eyebrow) {
      html = replaceOnce(html, /(<section class="section section-categories"[\s\S]*?<p class="eyebrow">)[^<]*(<\/p>)/,
        (args) => `$1${esc(shop.eyebrow)}$2`);
    }
    if (shop.heading) {
      html = replaceOnce(html, /(<section class="section section-categories"[\s\S]*?<h2 class="section-title">)[^<]*(<\/h2>)/,
        (args) => `$1${esc(shop.heading)}$2`);
    }
    if (shop.subheading) {
      html = replaceOnce(html, /(<section class="section section-categories"[\s\S]*?<p class="section-lead">)[^<]*(<\/p>)/,
        (args) => `$1${esc(shop.subheading)}$2`);
    }
    if (categories.length) {
      html = replaceOnce(html, /<div class="category-grid">[\s\S]*?<\/div>\s*<\/div>\s*<\/section>/,
        (args) => `<div class="category-grid">${categories.map(sectionHtml).join('')}</div></div></section>`);
    }
  }

  const newArrivals = h.newArrivals || {};
  if (newArrivals.enabled === false) {
    html = html.replace(/<section class="section section-products"[\s\S]*?<\/section>/, '');
  } else if (newArrivals.heading) {
    html = replaceOnce(html, /(<section class="section section-products"[\s\S]*?<h2 class="section-title">)[^<]*(<\/h2>)/,
      (args) => `$1${esc(newArrivals.heading)}$2`);
  }

  const best = h.bestSellers || {};
  if (best.enabled === false) {
    html = html.replace(/<section class="section section-bestsellers"[\s\S]*?<\/section>/, '');
  } else {
    if (best.heading) {
      html = replaceOnce(html, /(<section class="section section-bestsellers"[\s\S]*?<h2 class="section-title">)[^<]*(<\/h2>)/,
        (args) => `$1${esc(best.heading)}$2`);
    }
    if (best.subheading) {
      html = replaceOnce(html, /(<section class="section section-bestsellers"[\s\S]*?<p class="section-lead">)[^<]*(<\/p>)/,
        (args) => `$1${esc(best.subheading)}$2`);
    }
  }

  const story = h.brandStory || {};
  if (story.enabled === false) {
    html = html.replace(/<section class="section section-story"[\s\S]*?<\/section>/, '');
  } else {
    if (story.image) {
      html = replaceOnce(html, /(<div class="story-media-frame">\s*<img src=")[^"]*(")/,
        (args) => `$1${attrHTML(story.image)}$2`);
    }
    if (story.eyebrow) {
      html = replaceOnce(html, /(<section class="section section-story"[\s\S]*?<p class="eyebrow">)[^<]*(<\/p>)/,
        (args) => `$1${esc(story.eyebrow)}$2`);
    }
    if (story.heading) {
      html = replaceOnce(html, /(<section class="section section-story"[\s\S]*?<h2 class="section-title">)[^<]*(<\/h2>)/,
        (args) => `$1${esc(story.heading)}$2`);
    }
    if (story.text) {
      html = replaceOnce(html, /(<p class="story-text">)[^<]*(<\/p>)/, (args) => `$1${esc(story.text)}$2`);
    }
    if (story.text2) {
      html = replaceOnce(html, /(<p class="story-text">)[^<]*(<\/p>\s*<a class="link-arrow")/, (args) => `$1${esc(story.text2)}$2`);
    }
    if (story.buttonText) {
      html = replaceOnce(html, /(<a class="link-arrow" href="[^"]*">)[^<]*(<span class="arrow")/,
        (args) => `$1${esc(story.buttonText)} $2`);
    }
    if (story.buttonLink) {
      html = replaceOnce(html, /<a class="link-arrow" href="[^"]*">/,
        (args) => `<a class="link-arrow" href="${attrHTML(story.buttonLink)}">`);
    }
  }

  const promo = h.promoBanner || {};
  if (promo.enabled === false) {
    html = html.replace(/<section class="promo-banner"[\s\S]*?<\/section>/, '');
  } else {
    if (promo.image) {
      html = replaceOnce(html, /(<div class="promo-media">\s*<img src=")[^"]*(")/,
        (args) => `$1${attrHTML(promo.image)}$2`);
    }
    if (promo.eyebrow) {
      html = replaceOnce(html, /(<section class="promo-banner"[\s\S]*?<p class="eyebrow eyebrow-light">)[^<]*(<\/p>)/,
        (args) => `$1${esc(promo.eyebrow)}$2`);
    }
    if (promo.heading) {
      html = replaceOnce(html, /(<h2 class="promo-title">)[^<]*(<\/h2>)/, (args) => `$1${esc(promo.heading)}$2`);
    }
    if (promo.text) {
      html = replaceOnce(html, /(<p class="promo-text">)[^<]*(<\/p>)/, (args) => `$1${esc(promo.text)}$2`);
    }
    if (promo.buttonText) {
      html = replaceOnce(html, /(<a class="btn btn-primary" href="#new-arrivals">)[^<]*(<\/a>)/,
        (args) => `$1${esc(promo.buttonText)}$2`);
    }
    if (promo.buttonLink) {
      html = replaceOnce(html, /<a class="btn btn-primary" href="#new-arrivals">/,
        (args) => `<a class="btn btn-primary" href="${attrHTML(promo.buttonLink)}">`);
    }
  }

  const why = h.whyChooseUs || {};
  if (why.enabled === false) {
    html = html.replace(/<section class="section section-benefits"[\s\S]*?<\/section>/, '');
  } else {
    if (why.heading) {
      html = replaceOnce(html, /(<section class="section section-benefits"[\s\S]*?<h2 class="section-title">)[^<]*(<\/h2>)/,
        (args) => `$1${esc(why.heading)}$2`);
    }
    if (Array.isArray(why.items) && why.items.length) {
      html = replaceSequential(html, /(<h3 class="benefit-title">)[^<]*(<\/h3>)/g, why.items.map((i) => i.title));
      html = replaceSequential(html, /(<p class="benefit-text">)[^<]*(<\/p>)/g, why.items.map((i) => i.text));
    }
  }

  const newsletter = h.newsletter || {};
  if (newsletter.enabled === false) {
    html = html.replace(/<section class="section section-newsletter"[\s\S]*?<\/section>/, '');
  } else {
    if (newsletter.heading) {
      html = replaceOnce(html, /(<section class="section section-newsletter"[\s\S]*?<h2 class="section-title">)[^<]*(<\/h2>)/,
        (args) => `$1${esc(newsletter.heading)}$2`);
    }
    if (newsletter.text) {
      html = replaceOnce(html, /(<section class="section section-newsletter"[\s\S]*?<p class="section-lead">)[^<]*(<\/p>)/,
        (args) => `$1${esc(newsletter.text)}$2`);
    }
  }

  const footer = h.footer || {};
  const s = settings || {};
  if (footer.brandDescription) {
    html = replaceOnce(html, /(<p class="footer-tagline">)[^<]*(<\/p>)/, (args) => `$1${esc(footer.brandDescription)}$2`);
  }
  if (footer.copyright) {
    html = replaceOnce(html, /(<p class="copyright">)[^<]*(<\/p>)/, (args) => `$1${esc(footer.copyright)}$2`);
  }
  if (s.siteName) {
    html = html.replace(/<span class="brand-mark">[^<]*<\/span>/g, (args) => `<span class="brand-mark">${esc(s.logoText || s.siteName)}</span>`);
    html = html.replace(/<span class="brand-sub">[^<]*<\/span>/g, (args) => `<span class="brand-sub">${esc(s.logoSubtext || 'PURSE')}</span>`);
  }
  if (s.instagram) {
    html = replaceOnce(html, /<a class="social-link" href="https:\/\/www\.instagram\.com\/"/,
      (args) => `<a class="social-link" href="${attrHTML(s.instagram)}"`);
  }
  if (s.whatsapp) {
    html = replaceOnce(html, /<a class="social-link" href="https:\/\/wa\.me\/[^"]*"/,
      (args) => `<a class="social-link" href="${attrHTML(s.whatsapp)}"`);
  }
  if (s.contactEmail) {
    html = replaceOnce(html, /<a href="mailto:[^"]*">[^<]*<\/a>/,
      (args) => `<a href="mailto:${attrHTML(s.contactEmail)}">${esc(s.contactEmail)}</a>`);
  }
  if (s.contactPhone) {
    html = replaceOnce(html, /<a href="tel:[^"]*">[^<]*<\/a>/,
      (args) => `<a href="tel:${attrHTML(String(s.contactPhone).replace(/\s/g, ''))}">${esc(s.contactPhone)}</a>`);
  }
  if (s.businessHours) {
    html = replaceOnce(html, /(<span class="contact-label">Hours<\/span><span>)[^<]*(<\/span>)/,
      (args) => `$1${esc(s.businessHours)}$2`);
  }

  return (
    <div
      data-site-name={esc(s.siteName || 'PEARL PURSE')}
      dangerouslySetInnerHTML={{ __html: `${html}\n<script src="/app.js" defer></script>` }}
    />
  );
}