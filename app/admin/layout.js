import { redirect } from 'next/navigation';
import AdminShell from '@/components/AdminShell';
import { requireAdmin, getAdminEmail } from '@/lib/auth';
import './admin.css';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const session = await requireAdmin();
  if (!session) redirect('/admin/login');

  return (
    <AdminShell email={getAdminEmail()}>
      {children}
    </AdminShell>
  );
}
