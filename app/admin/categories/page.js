'use client';

import CrudManager from '@/components/CrudManager';

const fields = [
  { key: 'name', label: 'Category Name' },
  { key: 'slug', label: 'Slug' },
  { key: 'description', label: 'Description', type: 'textarea', rows: 3 },
  { key: 'image', label: 'Image URL', placeholder: '/uploads/categories/image.jpg' },
  { key: 'displayOrder', label: 'Display Order', type: 'number', default: 99 },
  { key: 'enabled', label: 'Enabled', type: 'bool', default: true },
];

export default function CategoriesPage() {
  return (
    <CrudManager
      endpoint="/api/categories"
      title="Categories"
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'slug', label: 'Slug' },
        { key: 'image', label: 'Image', type: 'image' },
        { key: 'displayOrder', label: 'Order' },
        { key: 'enabled', label: 'Enabled', type: 'bool' },
      ]}
      fields={fields}
    />
  );
}
