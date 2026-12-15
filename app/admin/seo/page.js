'use client';

import JsonDocumentEditor from '@/components/JsonDocumentEditor';

export default function SeoPage() {
  return <JsonDocumentEditor endpoint="/api/settings" dataKey="settings" title="SEO Settings" />;
}
