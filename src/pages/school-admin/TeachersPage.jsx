import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';

const TABS = [
  { id: 'directory', label: 'Teachers Directory', icon: Users },
  { id: 'assignments', label: 'Class & Subject Assignments', icon: Link2 },
];

export default function TeachersPage() {
  const { activeSchool } = useAuth();
  const { classes, sections, subjects } = useAcademic();
  const {
    teachers,
    teacherAssignments,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    addTeacherAssignment,
    deleteTeacherAssignment,
  } = useSchoolData();

  const [activeTab, setActiveTab] = useState('directory');
  const [feedback, setFeedback] = useState(null);

  // Teacher form state
  const [fullName, setFullName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualification, setQualification] = useState('');
  const [status, setStatus] = useState('active');
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Assignment form state
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [assignClassId, setAssignClassId] = useState('');
  const [assignSectionId, setAssignSectionId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [isClassTeacher, setIsClassTeacher] = useState(false);

  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);
  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  const activeTeachers = useMemo(
    () => teachers.filter((t) => t.status === 'active'),
    [teachers],
  );

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        String(t.full_name || '').toLowerCase().includes(q) ||
        String(t.employee_code || '').toLowerCase().includes(q) ||
        String(t.email || '').toLowerCase().includes(q) ||
        String(t.qualification || '').toLowerCase().includes(q),
    );
  }, [teachers, searchQuery]);

  const effectiveClassId = assignClassId || classes[0]?.id || '';
  const availableSections = useMemo(
    () => sections.filter((s) => s.class_id === effectiveClassId),
    [sections, effectiveClassId],
  );

  const classTeacherCount = teacherAssignments.filter((a) => a.is_class_teacher).length;

  function resetTeacherForm() {
    setFullName('');
    setEmployeeCode('');
    setEmail('');
    setPhone('');
    setQualification('');
    setStatus('active');
    setEditingId(null);
  }

  function startEditTeacher(teacher) {
    setEditingId(teacher.id);
    setFullName(teacher.full_name || '');
    setEmployeeCode(teacher.employee_code || '');
    setEmail(teacher.email || '');
    setPhone(teacher.phone || '');
    setQualification(teacher.qualification || '');
    setStatus(teacher.status || 'active');
    setFeedback(null);
  }

  async function handleTeacherSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    if (editingId) {
      const res = await updateTeacher(editingId, {
        full_name: fullName,
        email,
        phone,
        qualification,
        status,
      });
      if (res.error) return setFeedback({ type: 'error', text: res.error });
      setFeedback({ type: 'success', text: `Updated teacher "${fullName}".` });
      resetTeacherForm();
      return;
    }

    const res = await addTeacher({
      full_name: fullName,
      employee_code: employeeCode,
      email,
      phone,
      qualification,
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({
      type: 'success',
      text: `Teacher "${res.data.full_name}" added with code ${res.data.employee_code}.`,
    });
    resetTeacherForm();
  }

  async function handleDeleteTeacher(teacher) {
    setFeedback(null);
    const res = await deleteTeacher(teacher.id);
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    if (editingId === teacher.id) resetTeacherForm();
    setFeedback({
      type: 'success',
      text: `Removed teacher "${teacher.full_name}" and their assignments.`,
    });
  }

  async function handleAssignmentSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    const targetTeacherId = assignTeacherId || activeTeachers[0]?.id || '';
    const targetClassId = effectiveClassId;
    const targetSubjectId = assignSubjectId || subjects[0]?.id || '';
    const targetSectionId = availableSections.some((s) => s.id === assignSectionId)
      ? assignSectionId
      : '';

    const res = await addTeacherAssignment({
      teacher_id: targetTeacherId,
      class_id: targetClassId,
      section_id: targetSectionId || null,
      subject_id: targetSubjectId,
      is_class_teacher: isClassTeacher,
    });

    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setIsClassTeacher(false);
    setFeedback({ type: 'success', text: 'Teacher assignment saved.' });
  }

  async function handleDeleteAssignment(item) {
    setFeedback(null);
    const res = await deleteTeacherAssignment(item.id);
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({ type: 'success', text: 'Assignment removed.' });
  }

  return (
    <DashboardLayout
      title="Teacher Management"
      subtitle={`Add teaching staff and assign classes, sections, and subjects for ${
        activeSchool?.name || 'your school'
      }`}
    >
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Teachers"
            value={teachers.length}
            subtitle="Registered in this school"
            icon={Users}
            accent="indigo"
          />
          <StatCard
            title="Active Staff"
            value={activeTeachers.length}
            subtitle="Available for classes"
            icon={UserCheck}
            accent="emerald"
          />
          <StatCard
            title="Subject Assignments"
            value={teacherAssignments.length}
            subtitle="Class-subject mappings"
            icon={BookOpen}
            accent="sky"
          />
          <StatCard
            title="Class Teachers"
            value={classTeacherCount}
            subtitle="Assigned homeroom leads"
            icon={Award}
            accent="amber"
          />
        </div>

        {/* Feedback */}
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

        {/* Main Tabbed Card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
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
                      ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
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
            {/* TAB 1: TEACHERS DIRECTORY */}
            {activeTab === 'directory' && (
              <div className="space-y-6">
                <form onSubmit={handleTeacherSubmit} className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Mrs. Priya Verma"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Employee Code
                    </label>
                    <input
                      type="text"
                      value={employeeCode}
                      onChange={(e) => setEmployeeCode(e.target.value)}
                      placeholder="Auto"
                      disabled={Boolean(editingId)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="priya@school.edu.in"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Phone (Optional)
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className={editingId ? 'sm:col-span-5' : 'sm:col-span-8'}>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Qualification (Optional)
                    </label>
                    <input
                      type="text"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="e.g. M.Sc. Mathematics, B.Ed"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {editingId && (
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  )}

                  <div className="flex items-end gap-2 sm:col-span-4">
                    <button
                      type="submit"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      {editingId ? 'Save Changes' : 'Add Teacher'}
                    </button>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetTeacherForm}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </form>

                {/* Search & Table */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Registered Teachers ({filteredTeachers.length})
                    </h3>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search name or code..."
                        className="rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {filteredTeachers.length === 0 ? (
                    <EmptyState
                      title="No teachers added yet"
                      description="Add your school's teachers above. Once added, switch to the Class & Subject Assignments tab to map them to classes."
                    />
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Code</th>
                            <th className="px-4 py-3">Teacher</th>
                            <th className="px-4 py-3">Qualification</th>
                            <th className="px-4 py-3">Assignments</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredTeachers.map((t) => {
                            const count = teacherAssignments.filter(
                              (a) => a.teacher_id === t.id,
                            ).length;
                            return (
                              <tr key={t.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3">
                                  <Badge tone="indigo">{t.employee_code}</Badge>
                                </td>
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-slate-900">{t.full_name}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {[t.email, t.phone].filter(Boolean).join(' · ') || 'No contact info'}
                                  </p>
                                </td>
                                <td className="px-4 py-3 text-slate-600">
                                  {t.qualification || '—'}
                                </td>
                                <td className="px-4 py-3">
                                  <Badge tone={count > 0 ? 'green' : 'slate'}>
                                    {count} {count === 1 ? 'class' : 'classes'}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3">
                                  <Badge tone={t.status === 'active' ? 'green' : 'slate'}>
                                    {t.status}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => startEditTeacher(t)}
                                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTeacher(t)}
                                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: CLASS & SUBJECT ASSIGNMENTS */}
            {activeTab === 'assignments' && (
              <div className="space-y-6">
                {activeTeachers.length === 0 || classes.length === 0 || subjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-6 py-8 text-center">
                    <p className="text-sm font-semibold text-amber-900">
                      Setup required before assigning teachers
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-xs text-amber-800">
                      You need at least 1 active Teacher, 1 Class, and 1 Subject to create an
                      assignment.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {activeTeachers.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('directory')}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Add a Teacher
                        </button>
                      )}
                      {(classes.length === 0 || subjects.length === 0) && (
                        <Link
                          to="/school-admin/classes"
                          className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          Open Academic Setup
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <form onSubmit={handleAssignmentSubmit} className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Teacher
                          </label>
                          <select
                            value={assignTeacherId || activeTeachers[0]?.id || ''}
                            onChange={(e) => setAssignTeacherId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            {activeTeachers.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.full_name} ({t.employee_code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Class
                          </label>
                          <select
                            value={effectiveClassId}
                            onChange={(e) => {
                              setAssignClassId(e.target.value);
                              setAssignSectionId('');
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            {classes.map((cls) => (
                              <option key={cls.id} value={cls.id}>
                                {cls.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Section
                          </label>
                          <select
                            value={assignSectionId}
                            onChange={(e) => setAssignSectionId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="">All Sections</option>
                            {availableSections.map((sec) => (
                              <option key={sec.id} value={sec.id}>
                                {sec.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Subject
                          </label>
                          <select
                            value={assignSubjectId || subjects[0]?.id || ''}
                            onChange={(e) => setAssignSubjectId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            {subjects.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {sub.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={isClassTeacher}
                            onChange={(e) => setIsClassTeacher(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          Assign as Class Teacher (homeroom lead for this class/section)
                        </label>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                          <Plus className="h-4 w-4" />
                          Assign Teacher
                        </button>
                      </div>
                    </form>

                    {teacherAssignments.length === 0 ? (
                      <EmptyState
                        title="No assignments yet"
                        description="Map teachers to their classes and subjects above. Assigned classes will show up automatically on the Teacher Dashboard."
                      />
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Teacher</th>
                              <th className="px-4 py-3">Class / Section</th>
                              <th className="px-4 py-3">Subject</th>
                              <th className="px-4 py-3">Role</th>
                              <th className="px-4 py-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {teacherAssignments.map((item) => {
                              const teacher = teacherMap[item.teacher_id];
                              const cls = classMap[item.class_id];
                              const sec = item.section_id ? sectionMap[item.section_id] : null;
                              const sub = subjectMap[item.subject_id];
                              return (
                                <tr key={item.id} className="hover:bg-slate-50/70">
                                  <td className="px-4 py-3">
                                    <p className="font-semibold text-slate-900">
                                      {teacher?.full_name || 'Unknown Teacher'}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {teacher?.employee_code || ''}
                                    </p>
                                  </td>
                                  <td className="px-4 py-3 font-medium text-slate-700">
                                    {cls?.name || 'Class'}
                                    {sec ? ` — Sec ${sec.name}` : ' (All Sections)'}
                                  </td>
                                  <td className="px-4 py-3">
                                    <Badge tone="indigo">{sub?.name || 'Subject'}</Badge>
                                  </td>
                                  <td className="px-4 py-3">
                                    <Badge tone={item.is_class_teacher ? 'green' : 'slate'}>
                                      {item.is_class_teacher ? 'Class Teacher' : 'Subject Teacher'}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAssignment(item)}
                                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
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
