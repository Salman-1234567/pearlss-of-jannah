export const MAX_IMAGE_BASE64_LENGTH = Math.floor(2 * 1024 * 1024 * 1.34);

export function optimizeImageForUpload(file, options = {}) {
  const maxSize = options.maxSize || 1400;
  const maxBase64Length = options.maxBase64Length || MAX_IMAGE_BASE64_LENGTH;

  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        let ext = 'webp';
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          ext = 'jpg';
        }

        let quality = 0.82;
        while (dataUrl.length > maxBase64Length && quality > 0.5) {
          quality -= 0.08;
          dataUrl = ext === 'webp'
            ? canvas.toDataURL('image/webp', quality)
            : canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > maxBase64Length) {
          reject(new Error('Image is still too large after optimization. Please use a smaller image.'));
          return;
        }

        resolve({ content: dataUrl.split(',')[1], ext, width, height });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
