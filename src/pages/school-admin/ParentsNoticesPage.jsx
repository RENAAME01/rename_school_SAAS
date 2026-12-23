import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Megaphone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

const TABS = [
  { id: 'parents', label: 'Parents & Child Linking', icon: Users },
  { id: 'notices', label: 'School Notices', icon: Megaphone },
];

export default function ParentsNoticesPage() {
  const { students } = useSchoolData();
  const {
    parents,
    parentLinks,
    notices,
    addParent,
    deleteParent,
    linkParentStudent,
    unlinkParentStudent,
    addNotice,
    deleteNotice,
  } = useOperations();

  const [activeTab, setActiveTab] = useState('parents');
  const [feedback, setFeedback] = useState(null);

  // Parent form
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  // Link form
  const [linkParentId, setLinkParentId] = useState('');
  const [linkStudentId, setLinkStudentId] = useState('');
  const [relationship, setRelationship] = useState('father');

  // Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeAudience, setNoticeAudience] = useState('all');

  const parentMap = useMemo(() => Object.fromEntries(parents.map((p) => [p.id, p])), [parents]);
  const studentMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);

  async function handleAddParent(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addParent({ full_name: parentName, email: parentEmail, phone: parentPhone });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setParentName('');
    setParentEmail('');
    setParentPhone('');
    setFeedback({ type: 'success', text: `Parent "${res.data.full_name}" added.` });
  }

  async function handleLink(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await linkParentStudent({
      parent_id: linkParentId || parents[0]?.id || '',
      student_id: linkStudentId || students[0]?.id || '',
      relationship,
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({ type: 'success', text: 'Parent linked to student.' });
  }

  async function handleAddNotice(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addNotice({ title: noticeTitle, body: noticeBody, audience: noticeAudience });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setNoticeTitle('');
    setNoticeBody('');
    setFeedback({ type: 'success', text: `Notice "${res.data.title}" published.` });
  }

  return (
    <DashboardLayout
      title="Parents, Child Linking & Notices"
      subtitle="Register parents, link multiple children to one parent account, and publish school notices"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title="Registered Parents" value={parents.length} subtitle="Guardian profiles" icon={Users} accent="indigo" />
          <StatCard title="Parent-Child Links" value={parentLinks.length} subtitle="Multi-child supported" icon={Link2} accent="emerald" />
          <StatCard title="Published Notices" value={notices.length} subtitle="School announcements" icon={Megaphone} accent="amber" />
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {feedback.type === 'error' ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap gap-1 border-b border-slate-200 px-4 pt-3">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setFeedback(null);
                  }}
                  className={`flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                      : 'border-transparent text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {activeTab === 'parents' && (
              <div className="space-y-6">
                <form onSubmit={handleAddParent} className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Parent Name</label>
                    <input
                      type="text"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="e.g. Mr. Rohit Sharma"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                    <input
                      type="email"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      placeholder="parent@email.com"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                    <input
                      type="text"
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+91 98765 00000"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </button>
                  </div>
                </form>

                {parents.length > 0 && students.length > 0 && (
                  <form
                    onSubmit={handleLink}
                    className="grid gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-semibold text-indigo-900">Select Parent</label>
                      <select
                        value={linkParentId || parents[0]?.id || ''}
                        onChange={(e) => setLinkParentId(e.target.value)}
                        className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm"
                      >
                        {parents.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.full_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-semibold text-indigo-900">Select Student</label>
                      <select
                        value={linkStudentId || students[0]?.id || ''}
                        onChange={(e) => setLinkStudentId(e.target.value)}
                        className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm"
                      >
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.full_name} ({s.student_code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-indigo-900">Relation</label>
                      <select
                        value={relationship}
                        onChange={(e) => setRelationship(e.target.value)}
                        className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm"
                      >
                        <option value="father">Father</option>
                        <option value="mother">Mother</option>
                        <option value="guardian">Guardian</option>
                        <option value="parent">Parent</option>
                      </select>
                    </div>
                    <div className="flex items-end sm:col-span-2">
                      <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Link Child
                      </button>
                    </div>
                  </form>
                )}

                {parentLinks.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Parent</th>
                          <th className="px-4 py-2.5">Linked Child</th>
                          <th className="px-4 py-2.5">Relationship</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parentLinks.map((lnk) => (
                          <tr key={lnk.id}>
                            <td className="px-4 py-2.5 font-semibold text-slate-900">
                              {parentMap[lnk.parent_id]?.full_name || 'Parent'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700">
                              {studentMap[lnk.student_id]?.full_name || 'Student'}{' '}
                              <span className="text-xs text-slate-400">
                                ({studentMap[lnk.student_id]?.student_code || ''})
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge tone="indigo">{lnk.relationship}</Badge>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => unlinkParentStudent(lnk.id)}
                                className="text-xs font-medium text-rose-600 hover:underline"
                              >
                                Unlink
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {parents.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Parent Name</th>
                          <th className="px-4 py-2.5">Contact</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parents.map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-2.5 font-semibold text-slate-900">{p.full_name}</td>
                            <td className="px-4 py-2.5 text-xs text-slate-600">
                              {[p.email, p.phone].filter(Boolean).join(' · ') || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => deleteParent(p.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notices' && (
              <div className="space-y-6">
                <form onSubmit={handleAddNotice} className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Notice Title</label>
                    <input
                      type="text"
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      placeholder="e.g. PTM on Saturday 9:00 AM"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Message</label>
                    <input
                      type="text"
                      value={noticeBody}
                      onChange={(e) => setNoticeBody(e.target.value)}
                      placeholder="Details for parents/students..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Audience</label>
                    <select
                      value={noticeAudience}
                      onChange={(e) => setNoticeAudience(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="all">All</option>
                      <option value="parents">Parents</option>
                      <option value="students">Students</option>
                      <option value="teachers">Teachers</option>
                    </select>
                  </div>
                  <div className="flex items-end sm:col-span-1">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </form>

                {notices.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">No notices published yet.</p>
                ) : (
                  <div className="space-y-3">
                    {notices.map((n) => (
                      <div
                        key={n.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">{n.title}</p>
                            <Badge tone="indigo">{n.audience}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteNotice(n.id)}
                          className="text-xs font-medium text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
