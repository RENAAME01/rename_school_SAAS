import { useMemo } from 'react';
import { Award, ClipboardCheck, CreditCard, GraduationCap } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { calculateGrade, useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

export default function ParentDashboard() {
  const { user, isLiveMode } = useAuth();
  const { classes, sections, subjects } = useAcademic();
  const { students, attendanceRecords, marksRecords } = useSchoolData();
  const {
    parents,
    parentLinks,
    fees,
    payments,
    notices,
    selectedParentChildId: selectedChildId,
    setSelectedParentChildId: setSelectedChildId,
  } = useOperations();

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  // Match exact same child-resolution logic as ParentPortalPages.jsx
  const linkedChildren = useMemo(() => {
    if (isLiveMode && user?.id) {
      const myParent = parents.find((p) => p.user_id === user.id);
      if (myParent) {
        const linkedIds = new Set(
          parentLinks.filter((l) => l.parent_id === myParent.id).map((l) => l.student_id),
        );
        return students.filter((s) => linkedIds.has(s.id));
      }
      // RLS in Production already scopes `students` to linked children for a parent user
      return students;
    }

    if (parentLinks.length > 0) {
      const linkedIds = new Set(parentLinks.map((l) => l.student_id));
      const matched = students.filter((s) => linkedIds.has(s.id));
      if (matched.length > 0) return matched;
    }
    return students;
  }, [isLiveMode, user?.id, parents, parentLinks, students]);

  const activeChild =
    linkedChildren.find((c) => c.id === selectedChildId) || linkedChildren[0] || null;

  // Live metrics for activeChild
  const childStats = useMemo(() => {
    if (!activeChild) return null;

    const myAttendance = attendanceRecords.filter((r) => r.student_id === activeChild.id);
    const presentDays = myAttendance.filter(
      (r) => r.status === 'present' || r.status === 'late',
    ).length;
    const attendanceRate =
      myAttendance.length > 0 ? Math.round((presentDays / myAttendance.length) * 100) : null;

    const myMarks = marksRecords.filter((m) => m.student_id === activeChild.id);
    const totalObtained = myMarks.reduce((sum, m) => sum + Number(m.marks_obtained || 0), 0);
    const totalMax = myMarks.reduce((sum, m) => sum + Number(m.max_marks || 100), 0);
    const averagePercent =
      myMarks.length > 0 && totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : null;
    const latestGrade = averagePercent !== null ? calculateGrade(averagePercent, 100) : null;

    const myFees = fees.filter((f) => f.student_id === activeChild.id);
    const myPayments = payments.filter((p) => p.student_id === activeChild.id);
    const totalBilled = myFees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const totalPaid = myPayments.reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);
    const pendingFeeAmount = Math.max(0, totalBilled - totalPaid);
    const feeStatus =
      myFees.length === 0 ? 'No Invoices' : pendingFeeAmount === 0 ? 'Paid' : 'Pending';

    const classLabel = classMap[activeChild.class_id]?.name || 'Unassigned';
    const sectionLabel =
      activeChild.section_id && sectionMap[activeChild.section_id]
        ? ` - ${sectionMap[activeChild.section_id].name}`
        : '';

    return {
      className: `${classLabel}${sectionLabel}`,
      attendanceRate,
      attendanceDays: `${presentDays} / ${myAttendance.length} days`,
      averagePercent,
      latestGrade,
      feeStatus,
      pendingFeeAmount,
      recentMarks: myMarks.slice(0, 6).map((m) => ({
        id: m.id,
        subject: subjectMap[m.subject_id]?.name || 'Subject',
        score: `${m.marks_obtained} / ${m.max_marks}`,
        grade: m.grade || calculateGrade(m.marks_obtained, m.max_marks),
      })),
    };
  }, [activeChild, attendanceRecords, marksRecords, fees, payments, classMap, sectionMap, subjectMap]);

  const parentNotices = useMemo(
    () =>
      notices
        .filter((n) => !n.audience || n.audience === 'all' || n.audience === 'parents')
        .slice(0, 5),
    [notices],
  );

  return (
    <DashboardLayout
      title="Parent Portal"
      subtitle="Track linked children's live attendance, exam results, fees, and school notices"
    >
      <div className="space-y-6">
        {linkedChildren.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs">
            <p className="text-sm font-semibold text-slate-800">No students linked yet</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Once your School Admin enrolls students and links them to your parent account, live
              attendance, marks, and fee records will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            {/* Multi-child switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Linked Children ({linkedChildren.length})
                </p>
                <p className="text-xs text-slate-500">
                  Switch between children linked to your parent account.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {linkedChildren.map((item) => {
                  const clsName = classMap[item.class_id]?.name || 'Class';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedChildId(item.id)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                        item.id === activeChild?.id
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.full_name} ({clsName})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected child live KPIs */}
            {activeChild && childStats && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    title="Student Code"
                    value={activeChild.student_code}
                    subtitle={childStats.className}
                    icon={GraduationCap}
                    accent="indigo"
                  />
                  <StatCard
                    title="Attendance"
                    value={childStats.attendanceRate !== null ? `${childStats.attendanceRate}%` : '—'}
                    subtitle={
                      childStats.attendanceRate !== null
                        ? childStats.attendanceDays
                        : 'No attendance marked yet'
                    }
                    icon={ClipboardCheck}
                    accent="emerald"
                  />
                  <StatCard
                    title="Exam Average"
                    value={childStats.averagePercent !== null ? `${childStats.averagePercent}%` : '—'}
                    subtitle={
                      childStats.latestGrade
                        ? `Overall Grade: ${childStats.latestGrade}`
                        : 'No exam marks yet'
                    }
                    icon={Award}
                    accent="sky"
                  />
                  <StatCard
                    title="Fee Status"
                    value={childStats.feeStatus}
                    subtitle={
                      childStats.pendingFeeAmount > 0
                        ? `₹${childStats.pendingFeeAmount.toLocaleString('en-IN')} due`
                        : 'No pending dues'
                    }
                    icon={CreditCard}
                    accent="amber"
                  />
                </div>

                {/* Live Marks & Notices */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        Recent Exam Marks — {activeChild.full_name}
                      </h2>
                      <Badge tone={childStats.latestGrade ? 'indigo' : 'slate'}>
                        {childStats.latestGrade ? `Grade ${childStats.latestGrade}` : 'No Grades'}
                      </Badge>
                    </div>
                    {childStats.recentMarks.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                        <p className="text-xs font-semibold text-slate-700">No exam marks yet</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Exam results entered by teachers will appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {childStats.recentMarks.map((row) => (
                          <div key={row.id} className="flex items-center justify-between py-3 text-sm">
                            <span className="font-medium text-slate-700">{row.subject}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{row.score}</span>
                              <Badge tone="indigo">{row.grade}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h2 className="mb-4 text-sm font-bold text-slate-900">School Notices</h2>
                    {parentNotices.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                        <p className="text-xs font-semibold text-slate-700">No notices published yet</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Announcements from the school administration will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {parentNotices.map((notice) => (
                          <div
                            key={notice.id}
                            className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
                          >
                            <p className="text-xs font-semibold text-slate-900">{notice.title}</p>
                            <p className="mt-1 text-[11px] text-slate-500 capitalize">
                              {notice.audience || 'all'} · {String(notice.created_at || '').slice(0, 10)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
