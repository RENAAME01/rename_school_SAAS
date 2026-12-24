import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AUDIT_LOGS_STORAGE_KEY,
  AUDIT_UPDATED_EVENT,
  logAuditEvent,
  readDemoAuditLogs,
} from '../lib/auditLogger';
import { DEMO_SCHOOLS } from '../lib/demoData';
import { useAuth } from './AuthContext';

const OperationsContext = createContext(null);

const KEY = {
  assignments: (sid) => `rename_school_saas_assignments_${sid}`,
  submissions: (sid) => `rename_school_saas_submissions_${sid}`,
  parents: (sid) => `rename_school_saas_parents_${sid}`,
  parentLinks: (sid) => `rename_school_saas_parent_links_${sid}`,
  notices: (sid) => `rename_school_saas_notices_${sid}`,
  fees: (sid) => `rename_school_saas_fees_${sid}`,
  payments: (sid) => `rename_school_saas_payments_${sid}`,
  platformSchools: 'rename_school_saas_platform_schools',
  subscriptions: 'rename_school_saas_subscriptions',
  auditLogs: AUDIT_LOGS_STORAGE_KEY,
};

function generateLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `loc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readJson(key, fallback = []) {
  if (!key || typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, data) {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore quota errors in demo mode
  }
}

function computeDemoSchoolCounts(schools) {
  const counts = {};
  for (const s of schools) {
    const stuList = readJson(`rename_school_saas_students_${s.id}`, []);
    const tchList = readJson(`rename_school_saas_teachers_${s.id}`, []);
    counts[s.id] = {
      studentsCount: stuList.filter((item) => item.status !== 'inactive').length,
      teachersCount: tchList.filter((item) => item.status !== 'inactive').length,
    };
  }
  return counts;
}

const DEFAULT_SUBSCRIPTIONS = DEMO_SCHOOLS.map((s) => ({
  id: `sub-${s.id}`,
  school_id: s.id,
  school_name: s.name,
  plan: s.plan.toLowerCase(),
  status: s.status === 'active' ? 'active' : 'trial',
  student_limit: s.plan === 'Premium' ? 2000 : s.plan === 'Standard' ? 1000 : 500,
  starts_at: '2026-04-01',
  expires_at: s.expiresAt,
}));

export function OperationsProvider({ children }) {
  const { user, activeSchool, isLiveMode } = useAuth();
  const schoolId = user?.schoolId || activeSchool?.id || null;

  // School-scoped blank-start state
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [parents, setParents] = useState([]);
  const [parentLinks, setParentLinks] = useState([]);
  const [notices, setNotices] = useState([]);
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);

  // Platform-wide state (Super Admin)
  const [platformSchools, setPlatformSchools] = useState(DEMO_SCHOOLS);
  const [subscriptions, setSubscriptions] = useState(DEFAULT_SUBSCRIPTIONS);
  const [auditLogs, setAuditLogs] = useState([]);
  const [schoolCounts, setSchoolCounts] = useState({});
  const [loading, setLoading] = useState(false);

  // Shared Parent Portal selected child (persists across /parent/* route switches & reloads)
  const selectedChildStorageKey = `rename_school_saas_selected_child_${schoolId || 'default'}`;
  const [selectedParentChildId, setSelectedParentChildIdState] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.sessionStorage.getItem(selectedChildStorageKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setSelectedParentChildIdState(window.sessionStorage.getItem(selectedChildStorageKey) || '');
    } catch {
      setSelectedParentChildIdState('');
    }
  }, [selectedChildStorageKey]);

  const setSelectedParentChildId = useCallback(
    (childId) => {
      setSelectedParentChildIdState(childId || '');
      if (typeof window !== 'undefined') {
        try {
          if (childId) {
            window.sessionStorage.setItem(selectedChildStorageKey, childId);
          } else {
            window.sessionStorage.removeItem(selectedChildStorageKey);
          }
        } catch {
          // Ignore storage errors
        }
      }
    },
    [selectedChildStorageKey],
  );

  const loadData = useCallback(async () => {
    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      const schools = readJson(KEY.platformSchools, DEMO_SCHOOLS);
      setPlatformSchools(schools);
      setSubscriptions(readJson(KEY.subscriptions, DEFAULT_SUBSCRIPTIONS));
      setAuditLogs(readDemoAuditLogs());
      setSchoolCounts(computeDemoSchoolCounts(schools));

      if (!schoolId) {
        setAssignments([]);
        setSubmissions([]);
        setParents([]);
        setParentLinks([]);
        setNotices([]);
        setFees([]);
        setPayments([]);
        return;
      }

      setAssignments(readJson(KEY.assignments(schoolId), []));
      setSubmissions(readJson(KEY.submissions(schoolId), []));
      setParents(readJson(KEY.parents(schoolId), []));
      setParentLinks(readJson(KEY.parentLinks(schoolId), []));
      setNotices(readJson(KEY.notices(schoolId), []));
      setFees(readJson(KEY.fees(schoolId), []));
      setPayments(readJson(KEY.payments(schoolId), []));
      return;
    }

    setLoading(true);
    try {
      const queries = [
        supabase.from('schools').select('*').order('created_at', { ascending: false }),
        supabase.from('subscriptions').select('*').order('created_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(150),
      ];

      if (schoolId) {
        queries.push(
          supabase.from('assignments').select('*').eq('school_id', schoolId).order('due_date', { ascending: true }),
          supabase.from('submissions').select('*').eq('school_id', schoolId).order('submitted_at', { ascending: false }),
          supabase.from('parents').select('*').eq('school_id', schoolId).order('full_name', { ascending: true }),
          supabase.from('parent_student_links').select('*').eq('school_id', schoolId),
          supabase.from('notices').select('*').eq('school_id', schoolId).order('created_at', { ascending: false }),
          supabase.from('fees').select('*').eq('school_id', schoolId).order('due_date', { ascending: true }),
          supabase.from('payments').select('*').eq('school_id', schoolId).order('paid_at', { ascending: false }),
        );
      }

      if (user?.role === 'super_admin') {
        queries.push(
          supabase.from('students').select('id, school_id, status'),
          supabase.from('teachers').select('id, school_id, status'),
        );
      }

      const results = await Promise.all(queries);
      setPlatformSchools(results[0].data || []);
      setSubscriptions(results[1].data || []);
      setAuditLogs(results[2].data || []);

      let idx = 3;
      if (schoolId) {
        setAssignments(results[idx++].data || []);
        setSubmissions(results[idx++].data || []);
        setParents(results[idx++].data || []);
        setParentLinks(results[idx++].data || []);
        setNotices(results[idx++].data || []);
        setFees(results[idx++].data || []);
        setPayments(results[idx++].data || []);
      }

      if (user?.role === 'super_admin') {
        const allStudents = results[idx++]?.data || [];
        const allTeachers = results[idx++]?.data || [];
        const counts = {};
        for (const st of allStudents) {
          if (!counts[st.school_id]) counts[st.school_id] = { studentsCount: 0, teachersCount: 0 };
          if (st.status !== 'inactive') counts[st.school_id].studentsCount += 1;
        }
        for (const tc of allTeachers) {
          if (!counts[tc.school_id]) counts[tc.school_id] = { studentsCount: 0, teachersCount: 0 };
          if (tc.status !== 'inactive') counts[tc.school_id].teachersCount += 1;
        }
        setSchoolCounts(counts);
      }
    } finally {
      setLoading(false);
    }
  }, [schoolId, isLiveMode, user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Live Cross-Tab & Realtime Sync + Same-Tab Audit Updates
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadData();
    };
    const handleFocus = () => loadData();
    const handleAuditUpdate = () => {
      if (!isLiveMode || !isSupabaseConfigured || !supabase) {
        setAuditLogs(readDemoAuditLogs());
      } else {
        loadData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener(AUDIT_UPDATED_EVENT, handleAuditUpdate);

    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      const handleStorage = (e) => {
        if (!e.key || e.key.startsWith('rename_school_saas_')) {
          loadData();
        }
      };
      window.addEventListener('storage', handleStorage);
      return () => {
        window.removeEventListener('storage', handleStorage);
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('focus', handleFocus);
        window.removeEventListener(AUDIT_UPDATED_EVENT, handleAuditUpdate);
      };
    }

    const channel = supabase.channel(`operations-sync-${schoolId || 'platform'}`);
    channel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schools' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscriptions' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audit_logs' }, () => loadData());

    if (schoolId) {
      channel
        .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments', filter: `school_id=eq.${schoolId}` }, () => loadData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'submissions', filter: `school_id=eq.${schoolId}` }, () => loadData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'parents', filter: `school_id=eq.${schoolId}` }, () => loadData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_student_links', filter: `school_id=eq.${schoolId}` }, () => loadData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notices', filter: `school_id=eq.${schoolId}` }, () => loadData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'fees', filter: `school_id=eq.${schoolId}` }, () => loadData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'payments', filter: `school_id=eq.${schoolId}` }, () => loadData());
    }

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener(AUDIT_UPDATED_EVENT, handleAuditUpdate);
    };
  }, [schoolId, isLiveMode, loadData]);

  function recordAudit(action, entityType, details = {}, entityId = null) {
    logAuditEvent({
      schoolId,
      user,
      isLiveMode,
      action,
      entityType,
      entityId,
      details,
    });
  }

  // --- HOMEWORK / ASSIGNMENTS ---
  async function addAssignment({ class_id, section_id = null, subject_id, title, description = '', due_date }) {
    const trimmedTitle = String(title || '').trim();
    if (!trimmedTitle) return { error: 'Assignment title is required.' };
    if (!class_id || !subject_id || !due_date) return { error: 'Class, subject, and due date are required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const payload = {
      school_id: schoolId,
      class_id,
      section_id: section_id || null,
      subject_id,
      title: trimmedTitle,
      description: String(description || '').trim() || null,
      due_date,
    };

    if (!isLiveMode || !supabase) {
      const item = { ...payload, id: generateLocalId(), created_at: new Date().toISOString() };
      const next = [item, ...assignments];
      setAssignments(next);
      writeJson(KEY.assignments(schoolId), next);
      recordAudit('Published assignment', 'assignment', { title: trimmedTitle }, item.id);
      return { data: item, error: null };
    }

    const { data, error } = await supabase.from('assignments').insert([payload]).select().single();
    if (error) return { error: error.message };
    setAssignments((prev) => [data, ...prev]);
    recordAudit('Published assignment', 'assignment', { title: trimmedTitle }, data.id);
    return { data, error: null };
  }

  async function deleteAssignment(id) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!isLiveMode || !supabase) {
      const nextA = assignments.filter((a) => a.id !== id);
      const nextS = submissions.filter((s) => s.assignment_id !== id);
      setAssignments(nextA);
      setSubmissions(nextS);
      writeJson(KEY.assignments(schoolId), nextA);
      writeJson(KEY.submissions(schoolId), nextS);
      recordAudit('Deleted assignment', 'assignment', {}, id);
      return { error: null };
    }
    const { error } = await supabase.from('assignments').delete().eq('id', id).eq('school_id', schoolId);
    if (error) return { error: error.message };
    setAssignments((prev) => prev.filter((a) => a.id !== id));
    setSubmissions((prev) => prev.filter((s) => s.assignment_id !== id));
    recordAudit('Deleted assignment', 'assignment', {}, id);
    return { error: null };
  }

  async function submitHomework({ assignment_id, student_id, notes = '', submission_url = '' }) {
    if (!schoolId || !assignment_id || !student_id) return { error: 'Missing submission details.' };

    const payload = {
      school_id: schoolId,
      assignment_id,
      student_id,
      notes: String(notes || '').trim() || null,
      submission_url: String(submission_url || '').trim() || null,
      status: 'submitted',
    };

    if (!isLiveMode || !supabase) {
      const remaining = submissions.filter(
        (s) => !(s.assignment_id === assignment_id && s.student_id === student_id),
      );
      const item = { ...payload, id: generateLocalId(), score: null, submitted_at: new Date().toISOString() };
      const next = [item, ...remaining];
      setSubmissions(next);
      writeJson(KEY.submissions(schoolId), next);
      recordAudit('Submitted homework', 'submission', { assignment_id }, item.id);
      return { data: item, error: null };
    }

    const { data, error } = await supabase
      .from('submissions')
      .upsert([payload], { onConflict: 'assignment_id,student_id' })
      .select()
      .single();
    if (error) return { error: error.message };
    setSubmissions((prev) => [
      data,
      ...prev.filter((s) => !(s.assignment_id === assignment_id && s.student_id === student_id)),
    ]);
    recordAudit('Submitted homework', 'submission', { assignment_id }, data.id);
    return { data, error: null };
  }

  async function gradeSubmission(submissionId, score) {
    const numScore = Number(score);
    if (Number.isNaN(numScore) || numScore < 0) return { error: 'Enter a valid numeric score.' };

    if (!isLiveMode || !supabase) {
      const next = submissions.map((s) =>
        s.id === submissionId ? { ...s, score: numScore, status: 'graded' } : s,
      );
      setSubmissions(next);
      writeJson(KEY.submissions(schoolId), next);
      recordAudit('Graded homework submission', 'submission', { score: numScore }, submissionId);
      return { error: null };
    }

    const { data, error } = await supabase
      .from('submissions')
      .update({ score: numScore, status: 'graded' })
      .eq('id', submissionId)
      .eq('school_id', schoolId)
      .select()
      .single();
    if (error) return { error: error.message };
    setSubmissions((prev) => prev.map((s) => (s.id === submissionId ? data : s)));
    recordAudit('Graded homework submission', 'submission', { score: numScore }, submissionId);
    return { data, error: null };
  }

  // --- PARENTS & PARENT-STUDENT LINKS ---
  async function addParent({ full_name, email = '', phone = '' }) {
    const trimmed = String(full_name || '').trim();
    if (!trimmed) return { error: 'Parent name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const payload = {
      school_id: schoolId,
      full_name: trimmed,
      email: String(email || '').trim() || null,
      phone: String(phone || '').trim() || null,
    };

    if (!isLiveMode || !supabase) {
      const item = { ...payload, id: generateLocalId(), created_at: new Date().toISOString() };
      const next = [...parents, item];
      setParents(next);
      writeJson(KEY.parents(schoolId), next);
      recordAudit('Added parent', 'parent', { name: trimmed }, item.id);
      return { data: item, error: null };
    }

    const { data, error } = await supabase.from('parents').insert([payload]).select().single();
    if (error) return { error: error.message };
    setParents((prev) => [...prev, data]);
    recordAudit('Added parent', 'parent', { name: trimmed }, data.id);
    return { data, error: null };
  }

  async function deleteParent(parentId) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!isLiveMode || !supabase) {
      const nextP = parents.filter((p) => p.id !== parentId);
      const nextL = parentLinks.filter((l) => l.parent_id !== parentId);
      setParents(nextP);
      setParentLinks(nextL);
      writeJson(KEY.parents(schoolId), nextP);
      writeJson(KEY.parentLinks(schoolId), nextL);
      recordAudit('Deleted parent', 'parent', {}, parentId);
      return { error: null };
    }
    const { error } = await supabase.from('parents').delete().eq('id', parentId).eq('school_id', schoolId);
    if (error) return { error: error.message };
    setParents((prev) => prev.filter((p) => p.id !== parentId));
    setParentLinks((prev) => prev.filter((l) => l.parent_id !== parentId));
    recordAudit('Deleted parent', 'parent', {}, parentId);
    return { error: null };
  }

  async function linkParentStudent({ parent_id, student_id, relationship = 'parent' }) {
    if (!schoolId || !parent_id || !student_id) return { error: 'Select both parent and student.' };

    const payload = { school_id: schoolId, parent_id, student_id, relationship, is_primary: true };

    if (!isLiveMode || !supabase) {
      const dup = parentLinks.some((l) => l.parent_id === parent_id && l.student_id === student_id);
      if (dup) return { error: 'This parent is already linked to the selected student.' };
      const item = { ...payload, id: generateLocalId(), created_at: new Date().toISOString() };
      const next = [item, ...parentLinks];
      setParentLinks(next);
      writeJson(KEY.parentLinks(schoolId), next);
      recordAudit('Linked parent to student', 'parent_student_link', { relationship }, item.id);
      return { data: item, error: null };
    }

    const { data, error } = await supabase.from('parent_student_links').insert([payload]).select().single();
    if (error) return { error: error.message };
    setParentLinks((prev) => [data, ...prev]);
    recordAudit('Linked parent to student', 'parent_student_link', { relationship }, data.id);
    return { data, error: null };
  }

  async function unlinkParentStudent(linkId) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!isLiveMode || !supabase) {
      const next = parentLinks.filter((l) => l.id !== linkId);
      setParentLinks(next);
      writeJson(KEY.parentLinks(schoolId), next);
      recordAudit('Unlinked parent from student', 'parent_student_link', {}, linkId);
      return { error: null };
    }
    const { error } = await supabase.from('parent_student_links').delete().eq('id', linkId).eq('school_id', schoolId);
    if (error) return { error: error.message };
    setParentLinks((prev) => prev.filter((l) => l.id !== linkId));
    recordAudit('Unlinked parent from student', 'parent_student_link', {}, linkId);
    return { error: null };
  }

  // --- NOTICES ---
  async function addNotice({ title, body, audience = 'all' }) {
    const t = String(title || '').trim();
    const b = String(body || '').trim();
    if (!t || !b) return { error: 'Notice title and message are required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const payload = {
      school_id: schoolId,
      title: t,
      body: b,
      audience,
      created_by: isLiveMode ? user?.id || null : null,
    };

    if (!isLiveMode || !supabase) {
      const item = { ...payload, id: generateLocalId(), created_at: new Date().toISOString() };
      const next = [item, ...notices];
      setNotices(next);
      writeJson(KEY.notices(schoolId), next);
      recordAudit('Published notice', 'notice', { title: t, audience }, item.id);
      return { data: item, error: null };
    }

    const { data, error } = await supabase.from('notices').insert([payload]).select().single();
    if (error) return { error: error.message };
    setNotices((prev) => [data, ...prev]);
    recordAudit('Published notice', 'notice', { title: t, audience }, data.id);
    return { data, error: null };
  }

  async function deleteNotice(noticeId) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!isLiveMode || !supabase) {
      const next = notices.filter((n) => n.id !== noticeId);
      setNotices(next);
      writeJson(KEY.notices(schoolId), next);
      recordAudit('Deleted notice', 'notice', {}, noticeId);
      return { error: null };
    }
    const { error } = await supabase.from('notices').delete().eq('id', noticeId).eq('school_id', schoolId);
    if (error) return { error: error.message };
    setNotices((prev) => prev.filter((n) => n.id !== noticeId));
    recordAudit('Deleted notice', 'notice', {}, noticeId);
    return { error: null };
  }

  // --- FEES & PAYMENTS ---
  async function addFee({ student_id, title, amount, due_date }) {
    const t = String(title || '').trim();
    const amt = Number(amount);
    if (!student_id || !t || !due_date || Number.isNaN(amt) || amt <= 0) {
      return { error: 'Student, fee title, valid amount (> 0), and due date are required.' };
    }
    if (!schoolId) return { error: 'No active school selected.' };

    const payload = {
      school_id: schoolId,
      student_id,
      title: t,
      amount: amt,
      due_date,
      status: 'pending',
    };

    if (!isLiveMode || !supabase) {
      const item = { ...payload, id: generateLocalId(), created_at: new Date().toISOString() };
      const next = [item, ...fees];
      setFees(next);
      writeJson(KEY.fees(schoolId), next);
      recordAudit('Created fee invoice', 'fee', { title: t, amount: amt }, item.id);
      return { data: item, error: null };
    }

    const { data, error } = await supabase.from('fees').insert([payload]).select().single();
    if (error) return { error: error.message };
    setFees((prev) => [data, ...prev]);
    recordAudit('Created fee invoice', 'fee', { title: t, amount: amt }, data.id);
    return { data, error: null };
  }

  async function recordPayment({ fee_id, student_id, amount_paid, payment_method = 'upi', transaction_ref = '' }) {
    const amt = Number(amount_paid);
    if (!fee_id || !student_id || Number.isNaN(amt) || amt <= 0) {
      return { error: 'Enter a valid payment amount greater than 0.' };
    }
    if (!schoolId) return { error: 'No active school selected.' };

    const fee = fees.find((f) => f.id === fee_id);
    if (!fee) return { error: 'Fee record not found.' };

    const priorPaid = payments
      .filter((p) => p.fee_id === fee_id)
      .reduce((sum, p) => sum + Number(p.amount_paid), 0);
    const totalPaid = priorPaid + amt;
    const nextStatus = totalPaid >= Number(fee.amount) ? 'paid' : 'partial';

    const payload = {
      school_id: schoolId,
      fee_id,
      student_id,
      amount_paid: amt,
      payment_method,
      transaction_ref: String(transaction_ref || '').trim() || `RCPT-${Date.now().toString().slice(-6)}`,
    };

    if (!isLiveMode || !supabase) {
      const paymentItem = { ...payload, id: generateLocalId(), paid_at: new Date().toISOString() };
      const nextPayments = [paymentItem, ...payments];
      const nextFees = fees.map((f) => (f.id === fee_id ? { ...f, status: nextStatus } : f));
      setPayments(nextPayments);
      setFees(nextFees);
      writeJson(KEY.payments(schoolId), nextPayments);
      writeJson(KEY.fees(schoolId), nextFees);
      recordAudit('Logged fee payment', 'payment', { amount: amt, method: payment_method }, paymentItem.id);
      return { data: paymentItem, error: null };
    }

    const { data: payData, error: payErr } = await supabase.from('payments').insert([payload]).select().single();
    if (payErr) return { error: payErr.message };

    await supabase.from('fees').update({ status: nextStatus }).eq('id', fee_id).eq('school_id', schoolId);
    setPayments((prev) => [payData, ...prev]);
    setFees((prev) => prev.map((f) => (f.id === fee_id ? { ...f, status: nextStatus } : f)));
    recordAudit('Logged fee payment', 'payment', { amount: amt, method: payment_method }, payData.id);
    return { data: payData, error: null };
  }

  async function deleteFee(feeId) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!isLiveMode || !supabase) {
      const nextF = fees.filter((f) => f.id !== feeId);
      const nextP = payments.filter((p) => p.fee_id !== feeId);
      setFees(nextF);
      setPayments(nextP);
      writeJson(KEY.fees(schoolId), nextF);
      writeJson(KEY.payments(schoolId), nextP);
      recordAudit('Deleted fee invoice', 'fee', {}, feeId);
      return { error: null };
    }
    const { error } = await supabase.from('fees').delete().eq('id', feeId).eq('school_id', schoolId);
    if (error) return { error: error.message };
    setFees((prev) => prev.filter((f) => f.id !== feeId));
    setPayments((prev) => prev.filter((p) => p.fee_id !== feeId));
    recordAudit('Deleted fee invoice', 'fee', {}, feeId);
    return { error: null };
  }

  // --- SUPER ADMIN: SCHOOLS & SUBSCRIPTIONS ---
  async function addPlatformSchool({ name, code, city = '', email = '', plan = 'Standard' }) {
    const trimmedName = String(name || '').trim();
    const trimmedCode = String(code || '').trim().toUpperCase();
    if (!trimmedName || !trimmedCode) return { error: 'School name and unique code are required.' };

    if (!isLiveMode || !supabase) {
      const dup = platformSchools.some(
        (s) => String(s.code || s.school_code).toLowerCase() === trimmedCode.toLowerCase(),
      );
      if (dup) return { error: `School code "${trimmedCode}" already exists.` };

      const id = `school-${Date.now()}`;
      const newSchool = {
        id,
        code: trimmedCode,
        school_code: trimmedCode,
        name: trimmedName,
        city: city || 'India',
        email,
        plan,
        status: 'active',
        studentsCount: 0,
        teachersCount: 0,
        attendanceRate: 0,
        feesCollectedPercent: 0,
        monthlyRevenue: plan === 'Enterprise' ? 75000 : plan === 'Premium' ? 45000 : plan === 'Standard' ? 28000 : 15000,
        expiresAt: '2027-12-31',
      };
      const nextSchools = [newSchool, ...platformSchools];
      const newSub = {
        id: `sub-${id}`,
        school_id: id,
        school_name: trimmedName,
        plan: plan.toLowerCase(),
        status: 'active',
        student_limit: plan === 'Enterprise' ? 5000 : plan === 'Premium' ? 2000 : plan === 'Standard' ? 1000 : 500,
        starts_at: new Date().toISOString().slice(0, 10),
        expires_at: '2027-12-31',
      };
      const nextSubs = [newSub, ...subscriptions];
      setPlatformSchools(nextSchools);
      setSubscriptions(nextSubs);
      setSchoolCounts(computeDemoSchoolCounts(nextSchools));
      writeJson(KEY.platformSchools, nextSchools);
      writeJson(KEY.subscriptions, nextSubs);
      recordAudit('Onboarded school', 'school', { name: trimmedName, code: trimmedCode }, id);
      return { data: newSchool, error: null };
    }

    const { data, error } = await supabase
      .from('schools')
      .insert([{ name: trimmedName, school_code: trimmedCode, email: email || null, address: city || null, status: 'active' }])
      .select()
      .single();
    if (error) return { error: error.message };
    setPlatformSchools((prev) => [data, ...prev]);
    recordAudit('Onboarded school', 'school', { name: trimmedName, code: trimmedCode }, data.id);
    return { data, error: null };
  }

  async function updateSchoolStatus(targetSchoolId, nextStatus) {
    if (!isLiveMode || !supabase) {
      const next = platformSchools.map((s) =>
        s.id === targetSchoolId ? { ...s, status: nextStatus } : s,
      );
      setPlatformSchools(next);
      writeJson(KEY.platformSchools, next);
      recordAudit(`Set school status to ${nextStatus}`, 'school', { schoolId: targetSchoolId }, targetSchoolId);
      return { error: null };
    }

    const { data, error } = await supabase
      .from('schools')
      .update({ status: nextStatus })
      .eq('id', targetSchoolId)
      .select()
      .single();
    if (error) return { error: error.message };
    setPlatformSchools((prev) => prev.map((s) => (s.id === targetSchoolId ? data : s)));
    recordAudit(`Set school status to ${nextStatus}`, 'school', { schoolId: targetSchoolId }, targetSchoolId);
    return { data, error: null };
  }

  async function updateSubscriptionPlan(subId, { plan, status, student_limit, expires_at }) {
    if (!isLiveMode || !supabase) {
      const next = subscriptions.map((s) =>
        s.id === subId
          ? {
              ...s,
              plan: plan || s.plan,
              status: status || s.status,
              student_limit: Number(student_limit) || s.student_limit,
              expires_at: expires_at || s.expires_at,
            }
          : s,
      );
      setSubscriptions(next);
      writeJson(KEY.subscriptions, next);
      recordAudit('Updated subscription', 'subscription', { subId, plan, status }, subId);
      return { error: null };
    }

    const { data, error } = await supabase
      .from('subscriptions')
      .update({ plan, status, student_limit: Number(student_limit), expires_at })
      .eq('id', subId)
      .select()
      .single();
    if (error) return { error: error.message };
    setSubscriptions((prev) => prev.map((s) => (s.id === subId ? data : s)));
    recordAudit('Updated subscription', 'subscription', { subId, plan, status }, subId);
    return { data, error: null };
  }

  return (
    <OperationsContext.Provider
      value={{
        assignments,
        submissions,
        parents,
        parentLinks,
        notices,
        fees,
        payments,
        platformSchools,
        subscriptions,
        auditLogs,
        schoolCounts,
        loading,
        selectedParentChildId,
        setSelectedParentChildId,
        refreshOperations: loadData,
        addAssignment,
        deleteAssignment,
        submitHomework,
        gradeSubmission,
        addParent,
        deleteParent,
        linkParentStudent,
        unlinkParentStudent,
        addNotice,
        deleteNotice,
        addFee,
        recordPayment,
        deleteFee,
        addPlatformSchool,
        updateSchoolStatus,
        updateSubscriptionPlan,
      }}
    >
      {children}
    </OperationsContext.Provider>
  );
}

export function useOperations() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useOperations must be used inside OperationsProvider');
  return ctx;
}
