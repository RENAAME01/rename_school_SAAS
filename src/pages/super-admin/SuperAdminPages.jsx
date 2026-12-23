import { useState } from 'react';
import { Building2, CheckCircle2, CreditCard, Plus, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';
import { useOperations } from '../../context/OperationsContext';

export function SchoolsOnboardingPage() {
  const { platformSchools, addPlatformSchool, updateSchoolStatus } = useOperations();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [city, setCity] = useState('');
  const [plan, setPlan] = useState('Standard');
  const [feedback, setFeedback] = useState(null);

  async function handleOnboard(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addPlatformSchool({ name, code, city, plan });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setName('');
    setCode('');
    setCity('');
    setFeedback({ type: 'success', text: `School "${res.data.name}" onboarded.` });
  }

  return (
    <DashboardLayout
      title="School Onboarding & Approvals"
      subtitle="Register new schools, approve pending requests, or suspend tenants"
    >
      <div className="space-y-6">
        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Onboard New School</h2>
          <form onSubmit={handleOnboard} className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">School Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. St. Xavier Public School"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">School Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="SXP-DEL"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="New Delhi"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Plan</label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>
            <div className="flex items-end sm:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Onboard
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Platform Schools ({platformSchools.length})
            </h2>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">School Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {platformSchools.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <Badge tone="indigo">{s.code || s.school_code}</Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                    <td className="px-4 py-3">
                      <Badge tone={s.status === 'active' ? 'green' : s.status === 'pending' ? 'amber' : 'red'}>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        {s.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() => updateSchoolStatus(s.id, 'active')}
                            className="rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Approve / Activate
                          </button>
                        )}
                        {s.status !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => updateSchoolStatus(s.id, 'suspended')}
                            className="rounded bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function SubscriptionsPage() {
  const { subscriptions, updateSubscriptionPlan } = useOperations();

  return (
    <DashboardLayout
      title="Subscription Plans & Expiry"
      subtitle="Manage SaaS plans, student caps, and active renewal dates across all schools"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Active Subscriptions ({subscriptions.length})</h2>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">School</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Student Cap</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Quick Upgrade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subscriptions.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {sub.school_name || sub.school_id}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    <Badge tone="indigo">{sub.plan}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{sub.student_limit}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{sub.expires_at}</td>
                  <td className="px-4 py-3">
                    <Badge tone={sub.status === 'active' ? 'green' : 'amber'}>{sub.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={sub.plan}
                      onChange={(e) =>
                        updateSubscriptionPlan(sub.id, {
                          plan: e.target.value,
                          status: 'active',
                          student_limit:
                            e.target.value === 'enterprise'
                              ? 5000
                              : e.target.value === 'premium'
                                ? 2000
                                : e.target.value === 'standard'
                                  ? 1000
                                  : 500,
                        })
                      }
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                    >
                      <option value="basic">Basic (500)</option>
                      <option value="standard">Standard (1000)</option>
                      <option value="premium">Premium (2000)</option>
                      <option value="enterprise">Enterprise (5000)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AuditLogsPage() {
  const { auditLogs } = useOperations();

  return (
    <DashboardLayout
      title="Platform Audit Logs"
      subtitle="Chronological activity trail of administrative and academic actions"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Recent Events ({auditLogs.length})</h2>
        </div>

        {auditLogs.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-indigo-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">No audit events recorded yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Actions like onboarding schools, creating fee invoices, logging payments, or publishing notices appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900">{log.action}</span>{' '}
                  <Badge tone="slate">{log.entity_type}</Badge>
                  <p className="mt-0.5 text-slate-500">
                    By {log.actor_name || log.details?.actor_name || 'Admin'} · {JSON.stringify(log.details || {})}
                  </p>
                </div>
                <span className="text-slate-400">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
