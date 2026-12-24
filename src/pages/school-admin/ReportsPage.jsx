import { ClipboardCheck, CreditCard, Download, FileBarChart2, GraduationCap } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

function sanitizeCsvCell(value) {
  const str = String(value ?? '');
  // Prevent CSV Formula Injection in Excel / Google Sheets (=, +, -, @, tab, CR)
  const safe = /^[\s]*[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(filename, headers, rows) {
  const csvLines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const { activeSchool } = useAuth();
  const { classes, subjects } = useAcademic();
  const { students, attendanceRecords, exams, marksRecords } = useSchoolData();
  const { fees, payments } = useOperations();

  const classMap = Object.fromEntries(classes.map((c) => [c.id, c.name]));
  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s.name]));
  const studentMap = Object.fromEntries(students.map((s) => [s.id, s]));
  const examMap = Object.fromEntries(exams.map((e) => [e.id, e.name]));

  const presentCount = attendanceRecords.filter((a) => a.status === 'present' || a.status === 'late').length;
  const attendancePct = attendanceRecords.length > 0 ? Math.round((presentCount / attendanceRecords.length) * 100) : 0;
  const totalCollected = payments.reduce((s, p) => s + Number(p.amount_paid), 0);

  function exportStudents() {
    downloadCsv(
      'students_report.csv',
      ['student_code', 'full_name', 'class', 'roll_number', 'status'],
      students.map((s) => [s.student_code, s.full_name, classMap[s.class_id] || '', s.roll_number || '', s.status]),
    );
  }

  function exportAttendance() {
    downloadCsv(
      'attendance_register.csv',
      ['date', 'student_code', 'student_name', 'class', 'status', 'remarks'],
      attendanceRecords.map((r) => [
        r.attendance_date,
        studentMap[r.student_id]?.student_code || '',
        studentMap[r.student_id]?.full_name || '',
        classMap[r.class_id] || '',
        r.status,
        r.remarks || '',
      ]),
    );
  }

  function exportMarks() {
    downloadCsv(
      'exam_marks_report.csv',
      ['exam', 'student_code', 'student_name', 'subject', 'marks_obtained', 'max_marks', 'grade'],
      marksRecords.map((m) => [
        examMap[m.exam_id] || '',
        studentMap[m.student_id]?.student_code || '',
        studentMap[m.student_id]?.full_name || '',
        subjectMap[m.subject_id] || '',
        m.marks_obtained,
        m.max_marks,
        m.grade || '',
      ]),
    );
  }

  function exportFees() {
    downloadCsv(
      'fee_collection_report.csv',
      ['student_code', 'student_name', 'fee_title', 'amount', 'due_date', 'status'],
      fees.map((f) => [
        studentMap[f.student_id]?.student_code || '',
        studentMap[f.student_id]?.full_name || '',
        f.title,
        f.amount,
        f.due_date,
        f.status,
      ]),
    );
  }

  const cards = [
    {
      title: 'Student Directory Export',
      desc: `${students.length} student record(s) with permanent student_code IDs.`,
      onClick: exportStudents,
      disabled: students.length === 0,
    },
    {
      title: 'Attendance Register Export',
      desc: `${attendanceRecords.length} daily attendance log(s) across all classes.`,
      onClick: exportAttendance,
      disabled: attendanceRecords.length === 0,
    },
    {
      title: 'Exam Marks & Grades Export',
      desc: `${marksRecords.length} subject score(s) across ${exams.length} exam(s).`,
      onClick: exportMarks,
      disabled: marksRecords.length === 0,
    },
    {
      title: 'Fee Ledger Export',
      desc: `${fees.length} fee invoice(s) · ₹${totalCollected.toLocaleString('en-IN')} collected.`,
      onClick: exportFees,
      disabled: fees.length === 0,
    },
  ];

  return (
    <DashboardLayout
      title="School Reports & CSV Exports"
      subtitle={`Download clean CSV registers for ${activeSchool?.name || 'your school'}`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Students" value={students.length} subtitle="Registered" icon={GraduationCap} accent="indigo" />
          <StatCard title="Avg Attendance" value={`${attendancePct}%`} subtitle={`${attendanceRecords.length} entries`} icon={ClipboardCheck} accent="emerald" />
          <StatCard title="Marks Saved" value={marksRecords.length} subtitle={`${exams.length} exam(s)`} icon={FileBarChart2} accent="sky" />
          <StatCard title="Fees Collected" value={`₹${totalCollected.toLocaleString('en-IN')}`} subtitle={`${payments.length} receipt(s)`} icon={CreditCard} accent="amber" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <div
              key={c.title}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{c.desc}</p>
              </div>
              <button
                type="button"
                disabled={c.disabled}
                onClick={c.onClick}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
