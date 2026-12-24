import { useMemo, useState } from 'react';
import { Award, ClipboardCheck, CreditCard, Printer } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';
import { useAcademic } from '../../context/AcademicContext';
import { calculateGrade, useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';
import { gradeTone } from '../teacher/MarksEntryPage';

function useLinkedChildren() {
  const { students } = useSchoolData();
  const { parentLinks } = useOperations();

  return useMemo(() => {
    const linkedIds = new Set(parentLinks.map((l) => l.student_id));
    const linked = students.filter((s) => linkedIds.has(s.id));
    return linked.length > 0 ? linked : students;
  }, [students, parentLinks]);
}

function ChildSwitcher({ childrenList, selectedId, onSelect }) {
  if (childrenList.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs print:hidden">
      <span className="text-xs font-semibold text-slate-500">Child:</span>
      {childrenList.map((child) => (
        <button
          key={child.id}
          type="button"
          onClick={() => onSelect(child.id)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            child.id === selectedId
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {child.full_name} ({child.student_code})
        </button>
      ))}
    </div>
  );
}

export function ParentAttendancePage() {
  const childrenList = useLinkedChildren();
  const { attendanceRecords } = useSchoolData();
  const { selectedParentChildId: selectedId, setSelectedParentChildId: setSelectedId } = useOperations();
  const activeChild = childrenList.find((c) => c.id === selectedId) || childrenList[0] || null;

  const logs = useMemo(() => {
    if (!activeChild) return [];
    return attendanceRecords
      .filter((r) => r.student_id === activeChild.id)
      .sort((a, b) => String(b.attendance_date).localeCompare(String(a.attendance_date)));
  }, [attendanceRecords, activeChild]);

  return (
    <DashboardLayout
      title="Child Attendance History"
      subtitle="Live daily attendance logs for your linked children"
    >
      <div className="space-y-5">
        <ChildSwitcher childrenList={childrenList} selectedId={activeChild?.id} onSelect={setSelectedId} />
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {!activeChild || logs.length === 0 ? (
            <div className="py-10 text-center">
              <ClipboardCheck className="mx-auto h-7 w-7 text-indigo-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">No attendance logs yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Once teachers mark daily attendance for your child, every date will show here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{r.attendance_date}</td>
                      <td className="px-4 py-2.5">
                        <Badge tone={r.status === 'present' ? 'green' : r.status === 'absent' ? 'red' : 'amber'}>
                          {r.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500">{r.remarks || '—'}</td>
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

export function ParentResultsPage() {
  const childrenList = useLinkedChildren();
  const { subjects } = useAcademic();
  const { exams, marksRecords } = useSchoolData();
  const { selectedParentChildId: selectedId, setSelectedParentChildId: setSelectedId } = useOperations();
  const [examId, setExamId] = useState('');

  const activeChild = childrenList.find((c) => c.id === selectedId) || childrenList[0] || null;
  const activeExamId = examId || exams[0]?.id || '';
  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s.name]));

  const rows = useMemo(() => {
    if (!activeChild || !activeExamId) return [];
    return marksRecords.filter((m) => m.student_id === activeChild.id && m.exam_id === activeExamId);
  }, [marksRecords, activeChild, activeExamId]);

  const totalObt = rows.reduce((s, r) => s + Number(r.marks_obtained), 0);
  const totalMax = rows.reduce((s, r) => s + Number(r.max_marks), 0);

  return (
    <DashboardLayout
      title="Child Report Cards"
      subtitle="Exam scores and printable progress reports for linked children"
    >
      <div className="space-y-5">
        <ChildSwitcher childrenList={childrenList} selectedId={activeChild?.id} onSelect={setSelectedId} />
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {!activeChild || exams.length === 0 ? (
            <div className="py-10 text-center">
              <Award className="mx-auto h-7 w-7 text-indigo-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">No exam results yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Published exam marks and report cards will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <select
                  value={activeExamId}
                  onChange={(e) => setExamId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
              </div>

              {rows.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No marks entered for this exam yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Subject</th>
                        <th className="px-4 py-2.5">Score</th>
                        <th className="px-4 py-2.5">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            {subjectMap[r.subject_id] || 'Subject'}
                          </td>
                          <td className="px-4 py-2.5">
                            {r.marks_obtained} / {r.max_marks}
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge tone={gradeTone(r.grade)}>{r.grade}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-indigo-50/60 font-bold">
                      <tr>
                        <td className="px-4 py-2.5">Total</td>
                        <td className="px-4 py-2.5">
                          {totalObt} / {totalMax} ({totalMax > 0 ? ((totalObt / totalMax) * 100).toFixed(1) : 0}%)
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge tone={gradeTone(calculateGrade(totalObt, totalMax))}>
                            {calculateGrade(totalObt, totalMax)}
                          </Badge>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function ParentFeesPage() {
  const childrenList = useLinkedChildren();
  const {
    fees,
    payments,
    selectedParentChildId: selectedId,
    setSelectedParentChildId: setSelectedId,
  } = useOperations();
  const activeChild = childrenList.find((c) => c.id === selectedId) || childrenList[0] || null;

  const childFees = useMemo(
    () => (activeChild ? fees.filter((f) => f.student_id === activeChild.id) : []),
    [fees, activeChild],
  );

  return (
    <DashboardLayout
      title="Fee Dues & Payment History"
      subtitle="Track fee installments and payment receipts for linked children"
    >
      <div className="space-y-5">
        <ChildSwitcher childrenList={childrenList} selectedId={activeChild?.id} onSelect={setSelectedId} />
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {!activeChild || childFees.length === 0 ? (
            <div className="py-10 text-center">
              <CreditCard className="mx-auto h-7 w-7 text-indigo-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">No fee invoices found</p>
              <p className="mt-1 text-xs text-slate-500">
                Fee invoices created by the school office will appear here with due dates and payment status.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Fee Title</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-4 py-2.5">Paid</th>
                    <th className="px-4 py-2.5">Due Date</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {childFees.map((f) => {
                    const paid = payments
                      .filter((p) => p.fee_id === f.id)
                      .reduce((s, p) => s + Number(p.amount_paid), 0);
                    return (
                      <tr key={f.id}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{f.title}</td>
                        <td className="px-4 py-2.5">₹{Number(f.amount).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5 text-emerald-700 font-semibold">
                          ₹{paid.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">{f.due_date}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone={f.status === 'paid' ? 'green' : f.status === 'partial' ? 'indigo' : 'amber'}>
                            {f.status}
                          </Badge>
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
    </DashboardLayout>
  );
}
