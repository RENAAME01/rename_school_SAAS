import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';

const STATUS_TONE = {
  active: 'green',
  graduated: 'indigo',
  transferred: 'amber',
  inactive: 'slate',
};

function parseCsvText(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] || '';
    });
    return obj;
  });
}

export default function StudentsPage() {
  const { activeSchool } = useAuth();
  const { classes, sections } = useAcademic();
  const { students, addStudent, updateStudent, deleteStudent, bulkImportStudents } = useSchoolData();

  const [fullName, setFullName] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [dob, setDob] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [status, setStatus] = useState('active');
  const [editingId, setEditingId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);

  const activeClassId = classId || classes[0]?.id || '';
  const availableSections = useMemo(
    () => sections.filter((s) => s.class_id === activeClassId),
    [sections, activeClassId],
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (filterClassId !== 'all' && s.class_id !== filterClassId) return false;
      if (!q) return true;
      return (
        String(s.full_name || '').toLowerCase().includes(q) ||
        String(s.student_code || '').toLowerCase().includes(q) ||
        String(s.roll_number || '').toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, filterClassId]);

  const activeStudentsCount = students.filter((s) => s.status === 'active').length;
  const classesWithStudents = new Set(students.map((s) => s.class_id).filter(Boolean)).size;

  function resetForm() {
    setFullName('');
    setClassId('');
    setSectionId('');
    setRollNumber('');
    setDob('');
    setStudentCode('');
    setStatus('active');
    setEditingId(null);
  }

  function startEdit(student) {
    setEditingId(student.id);
    setFullName(student.full_name || '');
    setClassId(student.class_id || '');
    setSectionId(student.section_id || '');
    setRollNumber(student.roll_number || '');
    setDob(student.date_of_birth || '');
    setStudentCode(student.student_code || '');
    setStatus(student.status || 'active');
    setFeedback(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    const chosenClassId = activeClassId || null;
    const validSectionId = availableSections.some((s) => s.id === sectionId)
      ? sectionId
      : availableSections[0]?.id || null;

    if (editingId) {
      const res = await updateStudent(editingId, {
        full_name: fullName,
        class_id: chosenClassId,
        section_id: validSectionId,
        roll_number: rollNumber,
        date_of_birth: dob,
        status,
      });
      if (res.error) return setFeedback({ type: 'error', text: res.error });
      setFeedback({ type: 'success', text: `Updated student "${fullName}".` });
      resetForm();
      return;
    }

    const res = await addStudent({
      full_name: fullName,
      class_id: chosenClassId,
      section_id: validSectionId,
      roll_number: rollNumber,
      date_of_birth: dob,
      student_code: studentCode,
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({
      type: 'success',
      text: `Student "${res.data.full_name}" registered with permanent code ${res.data.student_code}.`,
    });
    resetForm();
  }

  async function handleDelete(student) {
    setFeedback(null);
    const res = await deleteStudent(student.id);
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    if (editingId === student.id) resetForm();
    setFeedback({ type: 'success', text: `Removed student "${student.full_name}".` });
  }

  function handleDownloadTemplate() {
    const sampleClass = classes[0]?.name || 'Class 1';
    const sampleSection = sections.find((s) => s.class_id === classes[0]?.id)?.name || 'A';
    const csv = [
      'full_name,class_name,section_name,roll_number,date_of_birth,student_code',
      `Aarav Sharma,${sampleClass},${sampleSection},1,2012-05-14,`,
      `Ananya Verma,${sampleClass},${sampleSection},2,2012-08-21,`,
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCsvUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    try {
      const text = await file.text();
      const rawRows = parseCsvText(text);
      if (rawRows.length === 0) {
        setFeedback({ type: 'error', text: 'CSV file is empty or missing header/data rows.' });
        return;
      }

      const mappedRows = rawRows.map((row) => {
        const matchedClass = classes.find(
          (c) => c.name.toLowerCase() === String(row.class_name || '').trim().toLowerCase(),
        );
        const matchedSection = matchedClass
          ? sections.find(
              (s) =>
                s.class_id === matchedClass.id &&
                s.name.toLowerCase() === String(row.section_name || '').trim().toLowerCase(),
            )
          : null;

        return {
          full_name: row.full_name || row.name || '',
          class_id: matchedClass?.id || null,
          section_id: matchedSection?.id || null,
          roll_number: row.roll_number || '',
          date_of_birth: row.date_of_birth || '',
          student_code: row.student_code || '',
        };
      });

      const res = await bulkImportStudents(mappedRows);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: `Imported ${res.addedCount} student(s) successfully${
            res.skippedCount > 0 ? ` (${res.skippedCount} skipped)` : ''
          }.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Could not read CSV file. Please use UTF-8 CSV format.' });
    } finally {
      e.target.value = '';
    }
  }

  return (
    <DashboardLayout
      title="Student Management"
      subtitle={`Register students, assign permanent student_code IDs, or bulk import CSV for ${
        activeSchool?.name || 'your school'
      }`}
    >
      <div className="space-y-6">
        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Students"
            value={students.length}
            subtitle="Registered in this school"
            icon={GraduationCap}
            accent="indigo"
          />
          <StatCard
            title="Active Students"
            value={activeStudentsCount}
            subtitle="Eligible for daily attendance"
            icon={Users}
            accent="emerald"
          />
          <StatCard
            title="Classes Covered"
            value={`${classesWithStudents} / ${classes.length}`}
            subtitle="Classes with enrolled students"
            icon={Layers}
            accent="sky"
          />
          <StatCard
            title="Permanent IDs"
            value="Auto"
            subtitle={`Prefix: ${(activeSchool?.code || 'STU').split('-')[0]}-XXXX`}
            icon={CheckCircle2}
            accent="amber"
          />
        </div>

        {/* Helpful prompt if no classes exist yet */}
        {classes.length === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span>
              No classes configured yet. Add your school&apos;s Classes &amp; Sections first so
              students can be assigned cleanly.
            </span>
            <Link
              to="/school-admin/classes"
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Open Academic Setup
            </Link>
          </div>
        )}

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

        {/* Add / Edit Student Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Student Record' : 'Add New Student'}
              </h2>
              <p className="text-xs text-slate-500">
                Leave Student Code blank to auto-generate a permanent school-scoped ID.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCsvPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-3.5 w-3.5" />
              {showCsvPanel ? 'Hide CSV Bulk Import' : 'Bulk Import CSV'}
            </button>
          </div>

          {showCsvPanel && (
            <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-indigo-900">CSV Bulk Import</p>
                  <p className="mt-0.5 text-[11px] text-indigo-700">
                    Columns: <code>full_name, class_name, section_name, roll_number, date_of_birth, student_code</code>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Sample CSV
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
                    <Upload className="h-3.5 w-3.5" />
                    Upload CSV File
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Class</label>
              <select
                value={activeClassId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setSectionId('');
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                disabled={classes.length === 0}
              >
                {classes.length === 0 ? (
                  <option value="">No classes</option>
                ) : (
                  classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Section</label>
              <select
                value={sectionId || availableSections[0]?.id || ''}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                disabled={availableSections.length === 0}
              >
                {availableSections.length === 0 ? (
                  <option value="">None</option>
                ) : (
                  availableSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Roll No.</label>
              <input
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 12"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Student Code
              </label>
              <input
                type="text"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="Auto"
                disabled={Boolean(editingId)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Date of Birth (Optional)
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {editingId && (
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="graduated">Graduated</option>
                  <option value="transferred">Transferred</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            )}

            <div className="flex items-end gap-2 sm:col-span-6">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                {editingId ? 'Save Changes' : 'Add Student'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Directory Table */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">
              Student Directory ({filteredStudents.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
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
              <select
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">No students found</p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Add students using the form above or upload a CSV file. Once enrolled, they will
                automatically appear in Daily Attendance.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student Code</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Class / Section</th>
                    <th className="px-4 py-3">Roll No.</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Badge tone="indigo">{stu.student_code}</Badge>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{stu.full_name}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {classMap[stu.class_id]?.name || 'Unassigned'}
                        {stu.section_id && sectionMap[stu.section_id]
                          ? ` — ${sectionMap[stu.section_id].name}`
                          : ''}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{stu.roll_number || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[stu.status] || 'slate'}>{stu.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(stu)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(stu)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
