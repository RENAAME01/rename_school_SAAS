import {
  Archive,
  ClipboardCheck,
  Clock,
  Cloud,
  CreditCard,
  Download,
  FileBarChart2,
  GraduationCap,
  HardDrive,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';
import { useBackup } from '../../context/BackupContext';
import { formatBytes, sanitizeCsvCell } from '../../lib/zipBackup';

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

function formatDateTime(iso) {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ReportsPage() {
  const { activeSchool, isLiveMode } = useAuth();
  const { classes, subjects } = useAcademic();
  const { students, attendanceRecords, exams, marksRecords } = useSchoolData();
  const { fees, payments } = useOperations();
  const {
    backups,
    running,
    lastStatus,
    autoBackupEnabled,
    autoDownloadZip,
    lastBackupAt,
    nextBackupAt,
    setAutoBackupEnabled,
    setAutoDownloadZip,
    runBackup,
    downloadBackup,
    deleteBackup,
  } = useBackup();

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
      title="School Reports & Automated ZIP Backups"
      subtitle={`Daily full-school backups & clean CSV registers for ${activeSchool?.name || 'your school'}`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Students" value={students.length} subtitle="Registered" icon={GraduationCap} accent="indigo" />
          <StatCard title="Avg Attendance" value={`${attendancePct}%`} subtitle={`${attendanceRecords.length} entries`} icon={ClipboardCheck} accent="emerald" />
          <StatCard title="Marks Saved" value={marksRecords.length} subtitle={`${exams.length} exam(s)`} icon={FileBarChart2} accent="sky" />
          <StatCard title="Fees Collected" value={`₹${totalCollected.toLocaleString('en-IN')}`} subtitle={`${payments.length} receipt(s)`} icon={CreditCard} accent="amber" />
        </div>

        {/* Automated 24-Hour Full-School Single-ZIP Backup */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Archive className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">Automated 24-Hour Full-School Backup (.zip)</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      autoBackupEnabled
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {autoBackupEnabled ? 'Auto 24h ON' : 'Paused'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Bundles every table (academic setup, students, attendance, teachers, exams, marks, timetable, homework, parents, notices, fees &amp; payments) into one single ZIP archive containing <code>manifest.json</code>, <code>json/*.json</code>, and safe <code>csv/*.csv</code> snapshots.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Last backup: <strong className="font-semibold text-slate-800">{formatDateTime(lastBackupAt)}</strong>
                  </span>
                  {autoBackupEnabled && nextBackupAt && (
                    <span className="inline-flex items-center gap-1">
                      Next auto run: <strong className="font-semibold text-slate-800">{formatDateTime(nextBackupAt)}</strong>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    {isLiveMode ? (
                      <>
                        <Cloud className="h-3.5 w-3.5 text-sky-500" />
                        Saved to Supabase Storage vault
                      </>
                    ) : (
                      <>
                        <HardDrive className="h-3.5 w-3.5 text-amber-500" />
                        Saved in local browser vault (keeps latest 7)
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={running}
                onClick={() => runBackup({ trigger: 'manual', forceDownload: true })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} />
                {running ? 'Creating ZIP...' : 'Backup Now (.zip)'}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoBackupEnabled}
                onChange={(e) => setAutoBackupEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Enable automatic backup every 24 hours
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoDownloadZip}
                onChange={(e) => setAutoDownloadZip(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Also auto-download ZIP file to device on 24h run
            </label>
          </div>

          {lastStatus && (
            <div
              className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                lastStatus.ok
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {lastStatus.message}
            </div>
          )}

          {/* Saved Daily Backups Vault */}
          <div className="mt-5">
            <h3 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              Saved Daily Backups ({backups.length})
            </h3>
            {backups.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
                No ZIP backups yet. Click <strong>Backup Now (.zip)</strong> above or wait for the automatic 24-hour cycle.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    <tr>
                      <th className="px-3.5 py-2.5">Archive File</th>
                      <th className="px-3.5 py-2.5">Created</th>
                      <th className="px-3.5 py-2.5">Trigger</th>
                      <th className="px-3.5 py-2.5">Records</th>
                      <th className="px-3.5 py-2.5">Size</th>
                      <th className="px-3.5 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {backups.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/80">
                        <td className="px-3.5 py-2.5 font-mono text-[11px] font-medium text-slate-800">
                          {b.file_name}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">{formatDateTime(b.created_at)}</td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              b.trigger_type === 'auto_24h'
                                ? 'bg-sky-100 text-sky-700'
                                : 'bg-indigo-100 text-indigo-700'
                            }`}
                          >
                            {b.trigger_type === 'auto_24h' ? 'Auto 24h' : 'Manual'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-700">{b.record_count ?? 0}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{formatBytes(b.size_bytes)}</td>
                        <td className="px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => downloadBackup(b)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <Download className="h-3 w-3" />
                              Download
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBackup(b)}
                              title="Delete backup"
                              className="inline-flex items-center rounded-md border border-rose-200 bg-white p-1 text-rose-600 transition hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
        </section>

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
