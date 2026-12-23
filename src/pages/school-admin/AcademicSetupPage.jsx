import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';

const TABS = [
  { id: 'classes', label: 'Classes', icon: Layers },
  { id: 'sections', label: 'Sections', icon: LayoutGrid },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'periods', label: 'Periods / Bell Schedule', icon: Clock },
];

export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [rawH, rawM] = String(timeStr).split(':');
  const h = Number(rawH);
  const m = rawM || '00';
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${m} ${suffix}`;
}

export default function AcademicSetupPage() {
  const { activeSchool } = useAuth();
  const {
    classes,
    sections,
    subjects,
    periods,
    loading,
    addClass,
    deleteClass,
    addSection,
    deleteSection,
    addSubject,
    deleteSubject,
    addPeriod,
    deletePeriod,
  } = useAcademic();

  const [activeTab, setActiveTab] = useState('classes');
  const [feedback, setFeedback] = useState(null); // { type: 'error' | 'success', text: string }

  // Form states
  const [className, setClassName] = useState('');
  const [gradeOrder, setGradeOrder] = useState('');

  const [sectionClassId, setSectionClassId] = useState('');
  const [sectionName, setSectionName] = useState('');

  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');

  const [periodName, setPeriodName] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [periodOrder, setPeriodOrder] = useState('');
  const [periodIsBreak, setPeriodIsBreak] = useState(false);

  function showMessage(type, text) {
    setFeedback({ type, text });
  }

  async function handleAddClass(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addClass({ name: className, grade_order: gradeOrder });
    if (res.error) return showMessage('error', res.error);
    setClassName('');
    setGradeOrder('');
    showMessage('success', `Class "${res.data.name}" added.`);
  }

  async function handleDeleteClass(item) {
    setFeedback(null);
    const res = await deleteClass(item.id);
    if (res.error) return showMessage('error', res.error);
    if (sectionClassId === item.id) setSectionClassId('');
    showMessage('success', `Class "${item.name}" and its sections removed.`);
  }

  async function handleAddSection(e) {
    e.preventDefault();
    setFeedback(null);
    const targetClassId = sectionClassId || classes[0]?.id || '';
    const res = await addSection({ class_id: targetClassId, name: sectionName });
    if (res.error) return showMessage('error', res.error);
    setSectionName('');
    showMessage('success', `Section "${res.data.name}" added.`);
  }

  async function handleDeleteSection(item) {
    setFeedback(null);
    const res = await deleteSection(item.id);
    if (res.error) return showMessage('error', res.error);
    showMessage('success', `Section "${item.name}" removed.`);
  }

  async function handleAddSubject(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addSubject({ name: subjectName, code: subjectCode });
    if (res.error) return showMessage('error', res.error);
    setSubjectName('');
    setSubjectCode('');
    showMessage('success', `Subject "${res.data.name}" added.`);
  }

  async function handleDeleteSubject(item) {
    setFeedback(null);
    const res = await deleteSubject(item.id);
    if (res.error) return showMessage('error', res.error);
    showMessage('success', `Subject "${item.name}" removed.`);
  }

  async function handleAddPeriod(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addPeriod({
      name: periodName,
      start_time: periodStart,
      end_time: periodEnd,
      is_break: periodIsBreak,
      sort_order: periodOrder,
    });
    if (res.error) return showMessage('error', res.error);
    setPeriodName('');
    setPeriodStart('');
    setPeriodEnd('');
    setPeriodOrder('');
    setPeriodIsBreak(false);
    showMessage('success', `Bell slot "${res.data.name}" added.`);
  }

  async function handleDeletePeriod(item) {
    setFeedback(null);
    const res = await deletePeriod(item.id);
    if (res.error) return showMessage('error', res.error);
    showMessage('success', `Bell slot "${item.name}" removed.`);
  }

  const classMap = Object.fromEntries(classes.map((c) => [c.id, c]));

  return (
    <DashboardLayout
      title="Academic Setup"
      subtitle={`Dynamic school structure for ${activeSchool?.name || 'your school'} — every school starts blank`}
    >
      <div className="space-y-6">
        {/* Live counts */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Classes"
            value={classes.length}
            subtitle="Configured by Principal"
            icon={Layers}
            accent="indigo"
          />
          <StatCard
            title="Sections"
            value={sections.length}
            subtitle="Linked to your classes"
            icon={LayoutGrid}
            accent="sky"
          />
          <StatCard
            title="Subjects"
            value={subjects.length}
            subtitle="School-wide curriculum"
            icon={BookOpen}
            accent="emerald"
          />
          <StatCard
            title="Bell Schedule Slots"
            value={periods.length}
            subtitle={`${periods.filter((p) => !p.is_break).length} periods · ${periods.filter((p) => p.is_break).length} breaks`}
            icon={Clock}
            accent="amber"
          />
        </div>

        {/* Feedback alert */}
        {feedback && (
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Main tabbed card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-slate-200 px-4 pt-3">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setFeedback(null);
                  }}
                  className={`flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'border-indigo-600 text-indigo-700 bg-indigo-50/50'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {loading && (
              <p className="mb-4 text-xs font-medium text-slate-500">Syncing school data...</p>
            )}

            {/* TAB 1: CLASSES */}
            {activeTab === 'classes' && (
              <div className="space-y-6">
                <form onSubmit={handleAddClass} className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Class Name
                    </label>
                    <input
                      type="text"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="e.g. Nursery, Class 1, Grade 10"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={gradeOrder}
                      onChange={(e) => setGradeOrder(e.target.value)}
                      placeholder={String(classes.length + 1)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      Add Class
                    </button>
                  </div>
                </form>

                {classes.length === 0 ? (
                  <EmptyState
                    title="No classes added yet"
                    description="Every school starts blank. Add your first class above (e.g. Nursery, Class 1, or Class 10)."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Order</th>
                          <th className="px-4 py-3">Class Name</th>
                          <th className="px-4 py-3">Sections</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {classes.map((cls) => {
                          const secCount = sections.filter((s) => s.class_id === cls.id).length;
                          return (
                            <tr key={cls.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 text-slate-500">#{cls.grade_order}</td>
                              <td className="px-4 py-3 font-semibold text-slate-900">{cls.name}</td>
                              <td className="px-4 py-3">
                                <Badge tone={secCount > 0 ? 'indigo' : 'slate'}>
                                  {secCount} {secCount === 1 ? 'section' : 'sections'}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteClass(cls)}
                                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SECTIONS */}
            {activeTab === 'sections' && (
              <div className="space-y-6">
                {classes.length === 0 ? (
                  <EmptyState
                    title="Add at least one Class first"
                    description="Sections belong to a Class. Switch to the Classes tab and add your classes before creating sections."
                  />
                ) : (
                  <>
                    <form onSubmit={handleAddSection} className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Select Class
                        </label>
                        <select
                          value={sectionClassId || classes[0]?.id || ''}
                          onChange={(e) => setSectionClassId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        >
                          {classes.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Section Name
                        </label>
                        <input
                          type="text"
                          value={sectionName}
                          onChange={(e) => setSectionName(e.target.value)}
                          placeholder="e.g. A, B, Rose, Science"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="flex items-end sm:col-span-3">
                        <button
                          type="submit"
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                          <Plus className="h-4 w-4" />
                          Add Section
                        </button>
                      </div>
                    </form>

                    {sections.length === 0 ? (
                      <EmptyState
                        title="No sections added yet"
                        description="Select a class above and add sections like A, B, or C."
                      />
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Class</th>
                              <th className="px-4 py-3">Section</th>
                              <th className="px-4 py-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {sections.map((sec) => (
                              <tr key={sec.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3 font-medium text-slate-700">
                                  {classMap[sec.class_id]?.name || 'Unknown Class'}
                                </td>
                                <td className="px-4 py-3">
                                  <Badge tone="indigo">{sec.name}</Badge>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSection(sec)}
                                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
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
                  </>
                )}
              </div>
            )}

            {/* TAB 3: SUBJECTS */}
            {activeTab === 'subjects' && (
              <div className="space-y-6">
                <form onSubmit={handleAddSubject} className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Subject Name
                    </label>
                    <input
                      type="text"
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      placeholder="e.g. Mathematics, English, Computer Science"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Subject Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={subjectCode}
                      onChange={(e) => setSubjectCode(e.target.value)}
                      placeholder="e.g. MATH-101"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      Add Subject
                    </button>
                  </div>
                </form>

                {subjects.length === 0 ? (
                  <EmptyState
                    title="No subjects added yet"
                    description="Add the subjects taught at your school. Teachers and timetables will use this list."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Subject Name</th>
                          <th className="px-4 py-3">Code</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {subjects.map((sub) => (
                          <tr key={sub.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-semibold text-slate-900">{sub.name}</td>
                            <td className="px-4 py-3">
                              {sub.code ? (
                                <Badge tone="green">{sub.code}</Badge>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteSubject(sub)}
                                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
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

            {/* TAB 4: PERIODS / BELL SCHEDULE */}
            {activeTab === 'periods' && (
              <div className="space-y-6">
                <form onSubmit={handleAddPeriod} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Slot / Period Name
                      </label>
                      <input
                        type="text"
                        value={periodName}
                        onChange={(e) => setPeriodName(e.target.value)}
                        placeholder="e.g. Period 1, Assembly, Lunch Break"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={periodStart}
                        onChange={(e) => setPeriodStart(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={periodEnd}
                        onChange={(e) => setPeriodEnd(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Order
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={periodOrder}
                        onChange={(e) => setPeriodOrder(e.target.value)}
                        placeholder={String(periods.length + 1)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={periodIsBreak}
                        onChange={(e) => setPeriodIsBreak(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Mark as Break / Recess / Assembly (non-teaching slot)
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      Add Bell Slot
                    </button>
                  </div>
                </form>

                {periods.length === 0 ? (
                  <EmptyState
                    title="No bell schedule configured yet"
                    description="Add your school's daily periods and breaks. Students and teachers will see these timings automatically."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Order</th>
                          <th className="px-4 py-3">Slot Name</th>
                          <th className="px-4 py-3">Timings</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {periods.map((slot) => (
                          <tr key={slot.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 text-slate-500">#{slot.sort_order}</td>
                            <td className="px-4 py-3 font-semibold text-slate-900">{slot.name}</td>
                            <td className="px-4 py-3 text-slate-700">
                              {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={slot.is_break ? 'amber' : 'indigo'}>
                                {slot.is_break ? 'Break' : 'Class Period'}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeletePeriod(slot)}
                                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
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
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">{description}</p>
    </div>
  );
}
