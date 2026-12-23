import { Layers } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';

export default function ModulePlaceholderPage({ title, phase, description }) {
  return (
    <DashboardLayout title={title} subtitle={`Planned in ${phase}`}>
      <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Layers className="h-6 w-6" />
        </div>
        <div className="mt-4">
          <Badge tone="indigo">{phase}</Badge>
        </div>
        <h2 className="mt-3 text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
        <p className="mt-4 text-xs text-slate-400">
          Database tables and RLS policies for this module are already created in{' '}
          <code className="text-slate-600">supabase/migrations/</code>.
        </p>
      </div>
    </DashboardLayout>
  );
}
