'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from '@/components/useApi';
import MediaPicker from '@/components/MediaPicker';
import { getDiscountPercent } from '@/lib/catalog';

const money = (value) => `₹${Math.floor(Number(value) || 0).toLocaleString('en-IN')}`;

function emptyForm(category = 'tote') {
  return {
    name: '',
    slug: '',
    description: '',
    category,
    categoryLabel: '',
    regularPrice: '',
    salePrice: '',
    badge: '',
    sku: '',
    stock: '0',
    images: [],
    alt: '',
    displayOrder: '99',
    enabled: true,
    isNew: false,
    isBestseller: false,
    seoTitle: '',
    seoDescription: '',
  };
}

function formFromProduct(product) {
  const images = Array.isArray(product.images) && product.images.length
    ? product.images.filter(Boolean)
    : product.image ? [product.image] : [];
  return {
    name: product.name || '',
    slug: product.slug || '',
    description: product.description || '',
    category: product.category || 'tote',
    categoryLabel: product.categoryLabel || '',
    regularPrice: String(product.regularPrice ?? product.originalPrice ?? product.price ?? ''),
    salePrice: product.salePrice ? String(product.salePrice) : '',
    badge: product.badge || '',
    sku: product.sku || '',
    stock: String(product.stock ?? 0),
    images,
    alt: product.alt || '',
    displayOrder: String(product.displayOrder ?? 99),
    enabled: product.enabled !== false,
    isNew: !!product.isNew,
    isBestseller: !!product.isBestseller,
    seoTitle: product.seoTitle || '',
    seoDescription: product.seoDescription || '',
  };
}

export default function ProductsPage() {
  const { request, loading, error, setError } = useApi();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [manualPath, setManualPath] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [productData, categoryData] = await Promise.all([
        request('/api/products?includeDisabled=true'),
        request('/api/categories'),
      ]);
      setProducts(productData.products || []);
      setCategories(categoryData.categories || []);
    } catch { /* handled by the API hook */ }
  }, [request]);

  useEffect(() => { load(); }, [load]);

  const categoryOptions = useMemo(() => {
    const options = categories
      .filter((c) => c.enabled !== false)
      .map((c) => ({ value: c.slug || c.id || c.name, label: c.name }));
    const current = form.category;
    if (current && !options.some((o) => o.value === current)) {
      options.unshift({ value: current, label: `${current} (current)` });
    }
    return options.length ? options : [{ value: 'tote', label: 'Tote Bags' }];
  }, [categories, form.category]);

  function openForm(product) {
    setError('');
    setNotice('');
    setManualPath('');
    if (product) {
      setEditing(product);
      setForm(formFromProduct(product));
    } else {
      setEditing(null);
      setForm(emptyForm(categoryOptions[0]?.value || 'tote'));
    }
    setFormOpen(true);
  }

  function closeForm() {
    setEditing(null);
    setFormOpen(false);
    setForm(emptyForm(categoryOptions[0]?.value || 'tote'));
    setMediaOpen(false);
    setManualPath('');
  }

  function setField(name, value) {
    setNotice('');
    setForm((current) => ({ ...current, [name]: value }));
  }

  function setImages(images) {
    setForm((current) => ({ ...current, images: images.slice(0, 10) }));
  }

  function moveImage(index, direction) {
    const next = [...form.images];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setImages(next);
  }

  function addManualPath() {
    const path = manualPath.trim();
    if (!path) return;
    if (!form.images.includes(path)) setImages([...form.images, path]);
    setManualPath('');
  }

  async function save() {
    setError('');
    setNotice('');
    const regular = Number(form.regularPrice);
    const sale = Number(form.salePrice);
    if (!String(form.name).trim()) {
      setError('Product name is required.');
      return;
    }
    if (!Number.isFinite(regular) || regular <= 0) {
      setError('Regular price must be greater than zero.');
      return;
    }
    if (form.salePrice && (!Number.isFinite(sale) || sale <= 0 || sale >= regular)) {
      setError('Sale price must be greater than zero and lower than the regular price.');
      return;
    }
    if (!form.images.length) {
      setNotice('Tip: add at least one product image for the best presentation.');
    }

    const selectedCategory = categoryOptions.find((o) => o.value === form.category);
    const images = form.images.filter(Boolean);
    const payload = {
      ...form,
      name: String(form.name).trim(),
      slug: String(form.slug || form.name).trim(),
      categoryLabel: form.categoryLabel || selectedCategory?.label || form.category,
      regularPrice: regular,
      salePrice: form.salePrice ? sale : null,
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
      displayOrder: Math.max(0, Math.floor(Number(form.displayOrder) || 99)),
      image: images[0] || '',
      images,
    };
    delete payload.imagesText;

    setBusy(true);
    try {
      if (editing) {
        await request(`/api/products/${encodeURIComponent(editing.id)}`, { method: 'PUT', body: payload });
        setNotice('Product updated. Public pages read the saved JSON immediately.');
      } else {
        await request('/api/products', { method: 'POST', body: payload });
        setNotice('Product created. Public pages read the saved JSON immediately.');
      }
      await load();
      closeForm();
    } catch { /* handled by the API hook */ } finally {
      setBusy(false);
    }
  }

  async function remove(product) {
    if (!window.confirm(`Delete "${product.name}"? This commits a deletion to GitHub and cannot be undone here.`)) return;
    try {
      await request(`/api/products/${encodeURIComponent(product.id)}`, { method: 'DELETE' });
      await load();
      setNotice(`Deleted ${product.name}.`);
    } catch { /* handled by the API hook */ }
    setConfirmDelete(null);
  }

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      {notice ? <div className="form-success">{notice}</div> : null}

      <div className="admin-actions-bar">
        <button className="primary-btn" onClick={() => openForm(null)}>+ Add Product</button>
        <button className="mini-btn" onClick={load}>Refresh</button>
        <span className="muted">Showing {products.length} products, including hidden ones</span>
      </div>

      {products.length === 0 ? (
        <div className="panel"><p className="muted">No products yet. Add your first product to get started.</p></div>
      ) : (
        <div className="panel table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Regular</th>
                <th>Sale</th>
                <th>Discount</th>
                <th>Stock</th>
                <th>Visibility</th>
                <th>Flags</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const discount = getDiscountPercent(product);
                return (
                  <tr key={product.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '220px' }}>
                        <img className="thumb" src={product.image || ''} alt="" />
                        <div>
                          <strong>{product.name}</strong><br />
                          <small>{product.sku || 'No SKU'}</small>
                        </div>
                      </div>
                    </td>
                    <td>{product.categoryLabel || product.category}</td>
                    <td>{money(product.regularPrice ?? product.originalPrice ?? product.price)}</td>
                    <td>{product.salePrice ? money(product.salePrice) : '—'}</td>
                    <td>{discount > 0 ? <span className="pill success">{discount}% off</span> : '—'}</td>
                    <td>{product.stock}</td>
                    <td><span className={product.enabled === false ? 'pill danger' : 'pill success'}>{product.enabled === false ? 'Hidden' : 'Visible'}</span></td>
                    <td>
                      {product.isBestseller ? <span className="pill">Best</span> : null}
                      {product.isNew ? <span className="pill info">New</span> : null}
                    </td>
                    <td className="row-actions">
                      <button className="mini-btn" onClick={() => openForm(product)}>Edit</button>
                      {' '}
                      <button className="mini-btn danger" onClick={() => setConfirmDelete(product)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {formOpen ? (
          <div className="modal-backdrop" onClick={() => { if (!busy && !mediaOpen) closeForm(); }}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ width: 'min(940px, 100%)' }}>
              <div className="modal-head">
                <h2>{editing ? `Edit ${editing.name}` : 'Add New Product'}</h2>
                <button type="button" className="mini-btn" onClick={closeForm} disabled={busy}>Close</button>
              </div>

              <div className="admin-form">
                <label className="form-field">
                  <span>Product Name *</span>
                  <input className="field-input" value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Aurelia Tote" />
                </label>
                <label className="form-field">
                  <span>Slug</span>
                  <input className="field-input" value={form.slug} onChange={(e) => setField('slug', e.target.value)} placeholder="aurelia-tote" />
                </label>
                <label className="form-field">
                  <span>Category</span>
                  <select className="field-input" value={form.category} onChange={(e) => {
                    const selected = categoryOptions.find((o) => o.value === e.target.value);
                    setForm((current) => ({
                      ...current,
                      category: e.target.value,
                      categoryLabel: current.categoryLabel || selected?.label || e.target.value,
                    }));
                  }}>
                    {categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </label>
                <label className="form-field">
                  <span>Category Label</span>
                  <input className="field-input" value={form.categoryLabel} onChange={(e) => setField('categoryLabel', e.target.value)} placeholder="Tote Bag" />
                </label>
                <label className="form-field">
                  <span>Regular Price (₹) *</span>
                  <input className="field-input" type="number" min="1" value={form.regularPrice} onChange={(e) => setField('regularPrice', e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Sale Price (₹)</span>
                  <input className="field-input" type="number" min="0" value={form.salePrice} onChange={(e) => setField('salePrice', e.target.value)} placeholder="Leave blank for no discount" />
                </label>
                <label className="form-field">
                  <span>SKU</span>
                  <input className="field-input" value={form.sku} onChange={(e) => setField('sku', e.target.value)} placeholder="PP-TOTE-001" />
                </label>
                <label className="form-field">
                  <span>Stock</span>
                  <input className="field-input" type="number" min="0" value={form.stock} onChange={(e) => setField('stock', e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Badge</span>
                  <input className="field-input" value={form.badge} onChange={(e) => setField('badge', e.target.value)} placeholder="New / Sale / Bestseller" />
                </label>
                <label className="form-field">
                  <span>Display Order</span>
                  <input className="field-input" type="number" min="0" value={form.displayOrder} onChange={(e) => setField('displayOrder', e.target.value)} />
                </label>
                <label className="form-field full">
                  <span>Description</span>
                  <textarea className="field-input" rows="3" value={form.description} onChange={(e) => setField('description', e.target.value)} />
                </label>

                <div className="form-field full">
                  <span>Product Images</span>
                  <div className="media-toolbar">
                    <button type="button" className="primary-btn" onClick={() => setMediaOpen(true)}>Choose from Media Library</button>
                    <input
                      className="field-input"
                      style={{ flex: 1, minWidth: '220px' }}
                      value={manualPath}
                      onChange={(e) => setManualPath(e.target.value)}
                      placeholder="/uploads/products/image.webp"
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addManualPath(); } }}
                    />
                    <button type="button" className="mini-btn" onClick={addManualPath}>Add Path</button>
                    <span className="pill">{form.images.length} images</span>
                  </div>

                  {form.images.length ? (
                    <div className="image-strip">
                      {form.images.map((src, index) => (
                        <div className="image-strip-item" key={`${src}-${index}`}>
                          <img src={src} alt={`Product image ${index + 1}`} />
                          <button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => setImages(form.images.filter((_, i) => i !== index))}>×</button>
                          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'space-between', background: 'rgba(0,0,0,.78)' }}>
                            <button type="button" className="mini-btn" style={{ border: 'none', padding: '2px 5px' }} onClick={() => moveImage(index, -1)} disabled={index === 0}>←</button>
                            <span style={{ fontSize: '9px', alignSelf: 'center', color: '#e0c89b' }}>{index === 0 ? 'Main' : `#${index + 1}`}</span>
                            <button type="button" className="mini-btn" style={{ border: 'none', padding: '2px 5px' }} onClick={() => moveImage(index, 1)} disabled={index === form.images.length - 1}>→</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <p className="muted">No images selected. Use the media library or paste a saved image path.</p>}
                </div>

                <label className="form-field full">
                  <span>Image Alt Text</span>
                  <input className="field-input" value={form.alt} onChange={(e) => setField('alt', e.target.value)} placeholder="Descriptive text for accessibility" />
                </label>
                <label className="checkbox-field form-field">
                  <input type="checkbox" checked={!!form.enabled} onChange={(e) => setField('enabled', e.target.checked)} />
                  <span>Visible on website</span>
                </label>
                <label className="checkbox-field form-field">
                  <input type="checkbox" checked={!!form.isNew} onChange={(e) => setField('isNew', e.target.checked)} />
                  <span>New Arrival</span>
                </label>
                <label className="checkbox-field form-field">
                  <input type="checkbox" checked={!!form.isBestseller} onChange={(e) => setField('isBestseller', e.target.checked)} />
                  <span>Bestseller</span>
                </label>
                <label className="form-field full">
                  <span>SEO Title</span>
                  <input className="field-input" value={form.seoTitle} onChange={(e) => setField('seoTitle', e.target.value)} />
                </label>
                <label className="form-field full">
                  <span>SEO Description</span>
                  <textarea className="field-input" rows="2" value={form.seoDescription} onChange={(e) => setField('seoDescription', e.target.value)} />
                </label>

                <div className="form-actions">
                  <button type="button" className="mini-btn" onClick={closeForm} disabled={busy}>Cancel</button>
                  <button type="button" className="primary-btn" onClick={save} disabled={busy || loading}>
                    {busy ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </div>
            </div>
          </div>
      ) : null}

      <MediaPicker
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        folder="products"
        selected={form.images}
        onSelect={setImages}
        title="Product Media Library"
      />

      {confirmDelete ? (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="admin-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h2>Delete Product</h2></div>
            <p className="muted">Delete “{confirmDelete.name}” from the GitHub repository? This cannot be undone from the dashboard.</p>
            <div className="form-actions">
              <button className="mini-btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="primary-btn" style={{ background: '#d38b7d', borderColor: '#d38b7d' }} onClick={() => remove(confirmDelete)}>Delete Product</button>
            </div>
          </div>
        </div>
      ) : null}

      {loading && !products.length ? <p className="muted">Loading products…</p> : null}
    </div>
  );
}
