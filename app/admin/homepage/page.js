'use client';

import JsonDocumentEditor from '@/components/JsonDocumentEditor';

export default function HomepagePage() {
  return <JsonDocumentEditor endpoint="/api/homepage" dataKey="homepage" title="Homepage" />;
}
