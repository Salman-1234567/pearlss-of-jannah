'use client';

import JsonDocumentEditor from '@/components/JsonDocumentEditor';

export default function SettingsPage() {
  return <JsonDocumentEditor endpoint="/api/settings" dataKey="settings" title="Settings" />;
}
