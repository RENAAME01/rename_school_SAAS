import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Plus,
  Printer,
  Receipt,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

const FEE_TONE = {
  paid: 'green',
  partial: 'indigo',
  pending: 'amber',
  overdue: 'red',
};

export default function FeesPage() {
  const { activeSchool } = useAuth();
  const { students } = useSchoolData();
  const { fees, payments, addFee, recordPayment, deleteFee } = useOperations();

  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));

  const [payFeeId, setPayFeeId] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('upi');
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const studentMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);
  const feeMap = useMemo(() => Object.fromEntries(fees.map((f) => [f.id, f])), [fees]);

  const paidByFee = useMemo(() => {
    const map = {};
    for (const p of payments) {
      map[p.fee_id] = (map[p.fee_id] || 0) + Number(p.amount_paid);
    }
    return map;
  }, [payments]);

  const totalBilled = fees.reduce((s, f) => s + Number(f.amount), 0);
  const totalCollected = payments.reduce((s, p) => s + Number(p.amount_paid), 0);
  const totalPending = Math.max(0, totalBilled - totalCollected);

  async function handleAddFee(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addFee({
      student_id: studentId || students[0]?.id || '',
      title,
      amount,
      due_date: dueDate,
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setTitle('');
    setAmount('');
    setFeedback({ type: 'success', text: `Fee invoice "${res.data.title}" created.` });
  }

  async function handleLogPayment(fee) {
    setFeedback(null);
    const remaining = Math.max(0, Number(fee.amount) - (paidByFee[fee.id] || 0));
    const res = await recordPayment({
      fee_id: fee.id,
      student_id: fee.student_id,
      amount_paid: payAmount || remaining,
      payment_method: payMethod,
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setPayFeeId(null);
    setPayAmount('');
    setReceiptPayment(res.data);
    setFeedback({ type: 'success', text: `Payment recorded. Receipt ${res.data.transaction_ref} ready.` });
  }

  return (
    <DashboardLayout
      title="Fee Management & Receipts"
      subtitle={`Create student fee invoices, record payments, and print receipts for ${activeSchool?.name || 'your school'}`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Billed" value={`₹${totalBilled.toLocaleString('en-IN')}`} subtitle={`${fees.length} invoice(s)`} icon={IndianRupee} accent="indigo" />
          <StatCard title="Collected" value={`₹${totalCollected.toLocaleString('en-IN')}`} subtitle={`${payments.length} payment(s)`} icon={CheckCircle2} accent="emerald" />
          <StatCard title="Pending Dues" value={`₹${totalPending.toLocaleString('en-IN')}`} subtitle="Remaining balance" icon={CreditCard} accent="amber" />
          <StatCard title="Collection Rate" value={totalBilled > 0 ? `${Math.round((totalCollected / totalBilled) * 100)}%` : '0%'} subtitle="Current session" icon={Receipt} accent="sky" />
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

        {/* Printable Receipt Card */}
        {receiptPayment && (
          <div className="rounded-xl border-2 border-indigo-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Official Fee Receipt</p>
                <h3 className="text-lg font-bold text-slate-900">{activeSchool?.name}</h3>
                <p className="text-xs text-slate-500">Receipt Ref: {receiptPayment.transaction_ref}</p>
              </div>
              <div className="flex gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptPayment(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
              <div>
                <span className="text-slate-500">Student</span>
                <p className="font-bold text-slate-900">{studentMap[receiptPayment.student_id]?.full_name || 'Student'}</p>
              </div>
              <div>
                <span className="text-slate-500">Fee Head</span>
                <p className="font-bold text-slate-900">{feeMap[receiptPayment.fee_id]?.title || 'Tuition Fee'}</p>
              </div>
              <div>
                <span className="text-slate-500">Amount Paid</span>
                <p className="font-bold text-emerald-700">₹{Number(receiptPayment.amount_paid).toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-slate-500">Payment Mode</span>
                <p className="font-bold uppercase text-slate-900">{receiptPayment.payment_method}</p>
              </div>
            </div>
          </div>
        )}

        {/* Create Fee Invoice */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Create Fee Invoice</h2>
          {students.length === 0 ? (
            <p className="text-xs text-amber-700">Enroll students in Student Management first to create fee invoices.</p>
          ) : (
            <form onSubmit={handleAddFee} className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Student</label>
                <select
                  value={studentId || students[0]?.id || ''}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.student_code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Fee Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Q3 Tuition Fee"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="8500"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  required
                />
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
          )}
        </div>

        {/* Fee Ledger */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Fee Ledger ({fees.length})</h2>
          {fees.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No fee records created yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Fee Title</th>
                    <th className="px-4 py-3">Amount / Paid</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fees.map((f) => {
                    const paid = paidByFee[f.id] || 0;
                    const balance = Math.max(0, Number(f.amount) - paid);
                    return (
                      <tr key={f.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {studentMap[f.student_id]?.full_name || 'Student'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{f.title}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-bold text-slate-900">₹{Number(f.amount).toLocaleString('en-IN')}</span>
                          <span className="text-slate-500"> · Paid ₹{paid.toLocaleString('en-IN')}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{f.due_date}</td>
                        <td className="px-4 py-3">
                          <Badge tone={FEE_TONE[f.status] || 'slate'}>{f.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {payFeeId === f.id ? (
                            <div className="inline-flex flex-wrap items-center gap-1.5">
                              <input
                                type="number"
                                min="1"
                                max={balance}
                                value={payAmount}
                                onChange={(e) => setPayAmount(e.target.value)}
                                placeholder={String(balance)}
                                className="w-24 rounded border border-slate-200 px-2 py-1 text-xs"
                              />
                              <select
                                value={payMethod}
                                onChange={(e) => setPayMethod(e.target.value)}
                                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                              >
                                <option value="upi">UPI</option>
                                <option value="cash">Cash</option>
                                <option value="card">Card</option>
                                <option value="bank_transfer">Bank</option>
                                <option value="online">Online</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleLogPayment(f)}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                Confirm
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              {balance > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayFeeId(f.id);
                                    setPayAmount(String(balance));
                                  }}
                                  className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  Log Payment
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => deleteFee(f.id)}
                                className="text-rose-600 hover:text-rose-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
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
