'use client';

import CrudManager from '@/components/CrudManager';

const fields = [
  { key: 'name', label: 'Banner Name' },
  { key: 'location', label: 'Location', default: 'homepage-middle' },
  { key: 'heading', label: 'Heading' },
  { key: 'text', label: 'Text', type: 'textarea', rows: 2 },
  { key: 'image', label: 'Image URL', placeholder: '/uploads/banners/image.jpg' },
  { key: 'buttonText', label: 'Button Text' },
  { key: 'buttonLink', label: 'Button Link' },
  { key: 'displayOrder', label: 'Display Order', type: 'number', default: 99 },
  { key: 'enabled', label: 'Enabled', type: 'bool', default: true },
];

export default function BannersPage() {
  return (
    <CrudManager
      endpoint="/api/banners"
      title="Banners"
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'heading', label: 'Heading' },
        { key: 'image', label: 'Image', type: 'image' },
        { key: 'enabled', label: 'Enabled', type: 'bool' },
      ]}
      fields={fields}
    />
  );
}
