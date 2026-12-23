import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { logAuditEvent } from '../lib/auditLogger';
import { useAuth } from './AuthContext';

const SchoolDataContext = createContext(null);

function getStudentsKey(schoolId) {
  return `rename_school_saas_students_${schoolId}`;
}

function getAttendanceKey(schoolId) {
  return `rename_school_saas_attendance_${schoolId}`;
}

function getTeachersKey(schoolId) {
  return `rename_school_saas_teachers_${schoolId}`;
}

function getTeacherAssignmentsKey(schoolId) {
  return `rename_school_saas_teacher_assignments_${schoolId}`;
}

function getExamsKey(schoolId) {
  return `rename_school_saas_exams_${schoolId}`;
}

function getMarksKey(schoolId) {
  return `rename_school_saas_marks_${schoolId}`;
}

function getTimetablesKey(schoolId) {
  return `rename_school_saas_timetables_${schoolId}`;
}

export function calculateGrade(marksObtained, maxMarks = 100) {
  const max = Number(maxMarks) || 100;
  const obtained = Number(marksObtained);
  if (Number.isNaN(obtained) || max <= 0) return '—';
  const pct = (obtained / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 33) return 'D';
  return 'F';
}

function generateLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `loc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readJsonArray(key) {
  if (!key || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonArray(key, data) {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

function getSchoolPrefix(schoolCode, fallback) {
  return (schoolCode || fallback).split('-')[0].replace(/[^A-Z0-9]/gi, '').toUpperCase() || fallback;
}

function buildNextStudentCode(existingStudents, schoolCode) {
  const prefix = getSchoolPrefix(schoolCode, 'STU');
  let maxNum = 1000;
  for (const s of existingStudents) {
    const match = String(s.student_code || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

function buildNextEmployeeCode(existingTeachers, schoolCode) {
  const prefix = getSchoolPrefix(schoolCode, 'TCH');
  let maxNum = 100;
  for (const t of existingTeachers) {
    const match = String(t.employee_code || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-T${maxNum + 1}`;
}

function sortStudents(list) {
  return [...list].sort((a, b) => {
    const rollA = Number(a.roll_number) || 999999;
    const rollB = Number(b.roll_number) || 999999;
    if (rollA !== rollB) return rollA - rollB;
    return String(a.full_name || '').localeCompare(String(b.full_name || ''));
  });
}

function sortTeachers(list) {
  return [...list].sort((a, b) =>
    String(a.full_name || '').localeCompare(String(b.full_name || '')),
  );
}

export function SchoolDataProvider({ children }) {
  const { user, activeSchool, isLiveMode } = useAuth();
  const schoolId = user?.schoolId || activeSchool?.id || null;

  // Strictly blank-start per school
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [teacherAssignments, setTeacherAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [marksRecords, setMarksRecords] = useState([]);
  const [timetableEntries, setTimetableEntries] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadSchoolData = useCallback(async () => {
    if (!schoolId) {
      setStudents([]);
      setAttendanceRecords([]);
      setTeachers([]);
      setTeacherAssignments([]);
      setExams([]);
      setMarksRecords([]);
      setTimetableEntries([]);
      return;
    }

    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      setStudents(sortStudents(readJsonArray(getStudentsKey(schoolId))));
      setAttendanceRecords(readJsonArray(getAttendanceKey(schoolId)));
      setTeachers(sortTeachers(readJsonArray(getTeachersKey(schoolId))));
      setTeacherAssignments(readJsonArray(getTeacherAssignmentsKey(schoolId)));
      setExams(readJsonArray(getExamsKey(schoolId)));
      setMarksRecords(readJsonArray(getMarksKey(schoolId)));
      setTimetableEntries(readJsonArray(getTimetablesKey(schoolId)));
      return;
    }

    setLoading(true);
    try {
      const [
        studentsRes,
        attendanceRes,
        teachersRes,
        assignmentsRes,
        examsRes,
        marksRes,
        timetablesRes,
      ] = await Promise.all([
        supabase
          .from('students')
          .select('*')
          .eq('school_id', schoolId)
          .order('full_name', { ascending: true }),
        supabase
          .from('attendance')
          .select('*')
          .eq('school_id', schoolId)
          .order('attendance_date', { ascending: false }),
        supabase
          .from('teachers')
          .select('*')
          .eq('school_id', schoolId)
          .order('full_name', { ascending: true }),
        supabase
          .from('teacher_assignments')
          .select('*')
          .eq('school_id', schoolId)
          .order('created_at', { ascending: false }),
        supabase
          .from('exams')
          .select('*')
          .eq('school_id', schoolId)
          .order('created_at', { ascending: false }),
        supabase
          .from('marks')
          .select('*')
          .eq('school_id', schoolId)
          .order('created_at', { ascending: false }),
        supabase
          .from('timetables')
          .select('*')
          .eq('school_id', schoolId)
          .order('day_of_week', { ascending: true })
          .order('start_time', { ascending: true }),
      ]);

      setStudents(sortStudents(studentsRes.data || []));
      setAttendanceRecords(attendanceRes.data || []);
      setTeachers(sortTeachers(teachersRes.data || []));
      setTeacherAssignments(assignmentsRes.data || []);
      setExams(examsRes.data || []);
      setMarksRecords(marksRes.data || []);
      setTimetableEntries(timetablesRes.data || []);
    } finally {
      setLoading(false);
    }
  }, [schoolId, isLiveMode]);

  useEffect(() => {
    loadSchoolData();
  }, [loadSchoolData]);

  // Live Cross-Tab & Realtime Sync (Demo storage events + Production Supabase Realtime + tab focus)
  useEffect(() => {
    if (!schoolId || typeof window === 'undefined') return undefined;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadSchoolData();
    };
    const handleFocus = () => loadSchoolData();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      const watchedKeys = new Set([
        getStudentsKey(schoolId),
        getAttendanceKey(schoolId),
        getTeachersKey(schoolId),
        getTeacherAssignmentsKey(schoolId),
        getExamsKey(schoolId),
        getMarksKey(schoolId),
        getTimetablesKey(schoolId),
      ]);
      const handleStorage = (e) => {
        if (!e.key || watchedKeys.has(e.key)) loadSchoolData();
      };
      window.addEventListener('storage', handleStorage);
      return () => {
        window.removeEventListener('storage', handleStorage);
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('focus', handleFocus);
      };
    }

    const channel = supabase
      .channel(`school-data-sync-${schoolId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teachers', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teacher_assignments', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exams', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'marks', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'timetables', filter: `school_id=eq.${schoolId}` }, () => loadSchoolData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [schoolId, isLiveMode, loadSchoolData]);

  // --- STUDENTS ---
  async function addStudent({
    full_name,
    class_id = null,
    section_id = null,
    roll_number = '',
    date_of_birth = '',
    student_code = '',
  }) {
    const trimmedName = String(full_name || '').trim();
    if (!trimmedName) return { error: 'Student full name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const finalCode =
      String(student_code || '').trim().toUpperCase() ||
      buildNextStudentCode(students, activeSchool?.code);

    const payload = {
      school_id: schoolId,
      student_code: finalCode,
      full_name: trimmedName,
      class_id: class_id || null,
      section_id: section_id || null,
      roll_number: String(roll_number || '').trim() || null,
      date_of_birth: date_of_birth || null,
      status: 'active',
    };

    if (!isLiveMode || !supabase) {
      const dup = students.some(
        (s) => String(s.student_code).toLowerCase() === finalCode.toLowerCase(),
      );
      if (dup) return { error: `Student code "${finalCode}" already exists in this school.` };

      const newStudent = {
        ...payload,
        id: generateLocalId(),
        admission_date: new Date().toISOString().slice(0, 10),
        created_at: new Date().toISOString(),
      };
      const next = sortStudents([...students, newStudent]);
      setStudents(next);
      writeJsonArray(getStudentsKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Enrolled student',
        entityType: 'student',
        entityId: newStudent.id,
        details: { name: trimmedName, student_code: finalCode },
      });
      return { data: newStudent, error: null };
    }

    const { data, error } = await supabase
      .from('students')
      .insert([payload])
      .select()
      .single();

    if (error) return { error: error.message };
    setStudents((prev) => sortStudents([...prev, data]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Enrolled student',
      entityType: 'student',
      entityId: data.id,
      details: { name: trimmedName, student_code: finalCode },
    });
    return { data, error: null };
  }

  async function updateStudent(studentId, updates) {
    if (!schoolId) return { error: 'No active school selected.' };
    const trimmedName = String(updates.full_name || '').trim();
    if (!trimmedName) return { error: 'Student full name is required.' };

    const cleanUpdates = {
      full_name: trimmedName,
      class_id: updates.class_id || null,
      section_id: updates.section_id || null,
      roll_number: String(updates.roll_number || '').trim() || null,
      date_of_birth: updates.date_of_birth || null,
      status: updates.status || 'active',
    };

    if (!isLiveMode || !supabase) {
      const next = sortStudents(
        students.map((s) => (s.id === studentId ? { ...s, ...cleanUpdates } : s)),
      );
      setStudents(next);
      writeJsonArray(getStudentsKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Updated student',
        entityType: 'student',
        entityId: studentId,
        details: { name: trimmedName, status: cleanUpdates.status },
      });
      return { error: null };
    }

    const { data, error } = await supabase
      .from('students')
      .update(cleanUpdates)
      .eq('id', studentId)
      .eq('school_id', schoolId)
      .select()
      .single();

    if (error) return { error: error.message };
    setStudents((prev) => sortStudents(prev.map((s) => (s.id === studentId ? data : s))));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Updated student',
      entityType: 'student',
      entityId: studentId,
      details: { name: trimmedName, status: cleanUpdates.status },
    });
    return { data, error: null };
  }

  async function deleteStudent(studentId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = students.find((s) => s.id === studentId);

    if (!isLiveMode || !supabase) {
      const nextStudents = students.filter((s) => s.id !== studentId);
      const nextAttendance = attendanceRecords.filter((a) => a.student_id !== studentId);
      const nextMarks = marksRecords.filter((m) => m.student_id !== studentId);
      setStudents(nextStudents);
      setAttendanceRecords(nextAttendance);
      setMarksRecords(nextMarks);
      writeJsonArray(getStudentsKey(schoolId), nextStudents);
      writeJsonArray(getAttendanceKey(schoolId), nextAttendance);
      writeJsonArray(getMarksKey(schoolId), nextMarks);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted student',
        entityType: 'student',
        entityId: studentId,
        details: { name: existing?.full_name || studentId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', studentId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setAttendanceRecords((prev) => prev.filter((a) => a.student_id !== studentId));
    setMarksRecords((prev) => prev.filter((m) => m.student_id !== studentId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted student',
      entityType: 'student',
      entityId: studentId,
      details: { name: existing?.full_name || studentId },
    });
    return { error: null };
  }

  async function bulkImportStudents(rows) {
    if (!schoolId) return { error: 'No active school selected.', addedCount: 0, skippedCount: 0 };
    if (!Array.isArray(rows) || rows.length === 0) {
      return { error: 'No valid student rows found to import.', addedCount: 0, skippedCount: 0 };
    }

    const workingList = [...students];
    const toInsert = [];
    let skippedCount = 0;

    for (const row of rows) {
      const name = String(row.full_name || '').trim();
      if (!name) {
        skippedCount += 1;
        continue;
      }

      const code =
        String(row.student_code || '').trim().toUpperCase() ||
        buildNextStudentCode([...workingList, ...toInsert], activeSchool?.code);

      const exists = [...workingList, ...toInsert].some(
        (s) => String(s.student_code).toLowerCase() === code.toLowerCase(),
      );
      if (exists) {
        skippedCount += 1;
        continue;
      }

      toInsert.push({
        school_id: schoolId,
        student_code: code,
        full_name: name,
        class_id: row.class_id || null,
        section_id: row.section_id || null,
        roll_number: String(row.roll_number || '').trim() || null,
        date_of_birth: row.date_of_birth || null,
        status: 'active',
      });
    }

    if (toInsert.length === 0) {
      return {
        error: 'All rows were skipped (missing names or duplicate student codes).',
        addedCount: 0,
        skippedCount,
      };
    }

    if (!isLiveMode || !supabase) {
      const today = new Date().toISOString().slice(0, 10);
      const created = toInsert.map((item) => ({
        ...item,
        id: generateLocalId(),
        admission_date: today,
        created_at: new Date().toISOString(),
      }));
      const next = sortStudents([...students, ...created]);
      setStudents(next);
      writeJsonArray(getStudentsKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Bulk imported students',
        entityType: 'student',
        details: { addedCount: created.length, skippedCount },
      });
      return { addedCount: created.length, skippedCount, error: null };
    }

    const { data, error } = await supabase.from('students').insert(toInsert).select();
    if (error) return { error: error.message, addedCount: 0, skippedCount };
    setStudents((prev) => sortStudents([...prev, ...(data || [])]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Bulk imported students',
      entityType: 'student',
      details: { addedCount: (data || []).length, skippedCount },
    });
    return { addedCount: (data || []).length, skippedCount, error: null };
  }

  // --- DAILY & BULK ATTENDANCE ---
  async function saveDailyAttendance({ attendance_date, class_id, section_id = null, entries }) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!attendance_date) return { error: 'Attendance date is required.' };
    if (!class_id) return { error: 'Please select a class.' };
    if (!Array.isArray(entries) || entries.length === 0) {
      return { error: 'No students to save attendance for.' };
    }

    const payload = entries.map((entry) => ({
      school_id: schoolId,
      student_id: entry.student_id,
      class_id,
      section_id: entry.section_id || section_id || null,
      attendance_date,
      status: entry.status || 'present',
      marked_by: isLiveMode ? user?.id || null : null,
      remarks: String(entry.remarks || '').trim() || null,
    }));

    const presentCount = payload.filter((p) => p.status === 'present' || p.status === 'late').length;

    if (!isLiveMode || !supabase) {
      const keySet = new Set(payload.map((p) => `${p.student_id}::${p.attendance_date}`));
      const remaining = attendanceRecords.filter(
        (r) => !keySet.has(`${r.student_id}::${r.attendance_date}`),
      );
      const stamped = payload.map((p) => ({
        ...p,
        id: generateLocalId(),
        created_at: new Date().toISOString(),
      }));
      const next = [...stamped, ...remaining];
      setAttendanceRecords(next);
      writeJsonArray(getAttendanceKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Saved daily attendance',
        entityType: 'attendance',
        details: { date: attendance_date, students: stamped.length, present: presentCount },
      });
      return { savedCount: stamped.length, error: null };
    }

    const { data, error } = await supabase
      .from('attendance')
      .upsert(payload, { onConflict: 'student_id,attendance_date' })
      .select();

    if (error) return { error: error.message };

    const keySet = new Set(payload.map((p) => `${p.student_id}::${p.attendance_date}`));
    setAttendanceRecords((prev) => [
      ...(data || []),
      ...prev.filter((r) => !keySet.has(`${r.student_id}::${r.attendance_date}`)),
    ]);
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Saved daily attendance',
      entityType: 'attendance',
      details: { date: attendance_date, students: (data || []).length, present: presentCount },
    });
    return { savedCount: (data || []).length, error: null };
  }

  // --- TEACHERS ---
  async function addTeacher({
    full_name,
    employee_code = '',
    email = '',
    phone = '',
    qualification = '',
  }) {
    const trimmedName = String(full_name || '').trim();
    if (!trimmedName) return { error: 'Teacher full name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const finalCode =
      String(employee_code || '').trim().toUpperCase() ||
      buildNextEmployeeCode(teachers, activeSchool?.code);

    const payload = {
      school_id: schoolId,
      employee_code: finalCode,
      full_name: trimmedName,
      email: String(email || '').trim() || null,
      phone: String(phone || '').trim() || null,
      qualification: String(qualification || '').trim() || null,
      status: 'active',
    };

    if (!isLiveMode || !supabase) {
      const dup = teachers.some(
        (t) => String(t.employee_code).toLowerCase() === finalCode.toLowerCase(),
      );
      if (dup) return { error: `Employee code "${finalCode}" already exists in this school.` };

      const newTeacher = {
        ...payload,
        id: generateLocalId(),
        created_at: new Date().toISOString(),
      };
      const next = sortTeachers([...teachers, newTeacher]);
      setTeachers(next);
      writeJsonArray(getTeachersKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Added teacher',
        entityType: 'teacher',
        entityId: newTeacher.id,
        details: { name: trimmedName, employee_code: finalCode },
      });
      return { data: newTeacher, error: null };
    }

    const { data, error } = await supabase
      .from('teachers')
      .insert([payload])
      .select()
      .single();

    if (error) return { error: error.message };
    setTeachers((prev) => sortTeachers([...prev, data]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Added teacher',
      entityType: 'teacher',
      entityId: data.id,
      details: { name: trimmedName, employee_code: finalCode },
    });
    return { data, error: null };
  }

  async function updateTeacher(teacherId, updates) {
    if (!schoolId) return { error: 'No active school selected.' };
    const trimmedName = String(updates.full_name || '').trim();
    if (!trimmedName) return { error: 'Teacher full name is required.' };

    const cleanUpdates = {
      full_name: trimmedName,
      email: String(updates.email || '').trim() || null,
      phone: String(updates.phone || '').trim() || null,
      qualification: String(updates.qualification || '').trim() || null,
      status: updates.status || 'active',
    };

    if (!isLiveMode || !supabase) {
      const next = sortTeachers(
        teachers.map((t) => (t.id === teacherId ? { ...t, ...cleanUpdates } : t)),
      );
      setTeachers(next);
      writeJsonArray(getTeachersKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Updated teacher',
        entityType: 'teacher',
        entityId: teacherId,
        details: { name: trimmedName },
      });
      return { error: null };
    }

    const { data, error } = await supabase
      .from('teachers')
      .update(cleanUpdates)
      .eq('id', teacherId)
      .eq('school_id', schoolId)
      .select()
      .single();

    if (error) return { error: error.message };
    setTeachers((prev) => sortTeachers(prev.map((t) => (t.id === teacherId ? data : t))));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Updated teacher',
      entityType: 'teacher',
      entityId: teacherId,
      details: { name: trimmedName },
    });
    return { data, error: null };
  }

  async function deleteTeacher(teacherId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = teachers.find((t) => t.id === teacherId);

    if (!isLiveMode || !supabase) {
      const nextTeachers = teachers.filter((t) => t.id !== teacherId);
      const nextAssignments = teacherAssignments.filter((a) => a.teacher_id !== teacherId);
      setTeachers(nextTeachers);
      setTeacherAssignments(nextAssignments);
      writeJsonArray(getTeachersKey(schoolId), nextTeachers);
      writeJsonArray(getTeacherAssignmentsKey(schoolId), nextAssignments);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted teacher',
        entityType: 'teacher',
        entityId: teacherId,
        details: { name: existing?.full_name || teacherId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('teachers')
      .delete()
      .eq('id', teacherId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
    setTeacherAssignments((prev) => prev.filter((a) => a.teacher_id !== teacherId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted teacher',
      entityType: 'teacher',
      entityId: teacherId,
      details: { name: existing?.full_name || teacherId },
    });
    return { error: null };
  }

  // --- TEACHER ASSIGNMENTS ---
  async function addTeacherAssignment({
    teacher_id,
    class_id,
    section_id = null,
    subject_id,
    is_class_teacher = false,
  }) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!teacher_id) return { error: 'Please select a teacher.' };
    if (!class_id) return { error: 'Please select a class.' };
    if (!subject_id) return { error: 'Please select a subject.' };

    const cleanSectionId = section_id || null;

    const payload = {
      school_id: schoolId,
      teacher_id,
      class_id,
      section_id: cleanSectionId,
      subject_id,
      is_class_teacher: Boolean(is_class_teacher),
    };

    if (!isLiveMode || !supabase) {
      const dup = teacherAssignments.some(
        (a) =>
          a.teacher_id === teacher_id &&
          a.class_id === class_id &&
          (a.section_id || null) === cleanSectionId &&
          a.subject_id === subject_id,
      );
      if (dup) {
        return { error: 'This teacher is already assigned to this class, section, and subject.' };
      }

      const newAssignment = {
        ...payload,
        id: generateLocalId(),
        created_at: new Date().toISOString(),
      };
      const next = [newAssignment, ...teacherAssignments];
      setTeacherAssignments(next);
      writeJsonArray(getTeacherAssignmentsKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Assigned teacher to class',
        entityType: 'teacher_assignment',
        entityId: newAssignment.id,
        details: { is_class_teacher: Boolean(is_class_teacher) },
      });
      return { data: newAssignment, error: null };
    }

    const { data, error } = await supabase
      .from('teacher_assignments')
      .insert([payload])
      .select()
      .single();

    if (error) return { error: error.message };
    setTeacherAssignments((prev) => [data, ...prev]);
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Assigned teacher to class',
      entityType: 'teacher_assignment',
      entityId: data.id,
      details: { is_class_teacher: Boolean(is_class_teacher) },
    });
    return { data, error: null };
  }

  async function deleteTeacherAssignment(assignmentId) {
    if (!schoolId) return { error: 'No active school selected.' };

    if (!isLiveMode || !supabase) {
      const next = teacherAssignments.filter((a) => a.id !== assignmentId);
      setTeacherAssignments(next);
      writeJsonArray(getTeacherAssignmentsKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Removed teacher assignment',
        entityType: 'teacher_assignment',
        entityId: assignmentId,
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('teacher_assignments')
      .delete()
      .eq('id', assignmentId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setTeacherAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Removed teacher assignment',
      entityType: 'teacher_assignment',
      entityId: assignmentId,
    });
    return { error: null };
  }

  // --- EXAMS ---
  async function addExam({ name, start_date = '', end_date = '' }) {
    const trimmedName = String(name || '').trim();
    if (!trimmedName) return { error: 'Exam name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };
    if (start_date && end_date && end_date < start_date) {
      return { error: 'End date cannot be earlier than start date.' };
    }

    const payload = {
      school_id: schoolId,
      name: trimmedName,
      start_date: start_date || null,
      end_date: end_date || null,
    };

    if (!isLiveMode || !supabase) {
      const dup = exams.some((e) => e.name.toLowerCase() === trimmedName.toLowerCase());
      if (dup) return { error: `Exam "${trimmedName}" already exists.` };

      const newExam = {
        ...payload,
        id: generateLocalId(),
        created_at: new Date().toISOString(),
      };
      const next = [newExam, ...exams];
      setExams(next);
      writeJsonArray(getExamsKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Created exam',
        entityType: 'exam',
        entityId: newExam.id,
        details: { name: trimmedName },
      });
      return { data: newExam, error: null };
    }

    const { data, error } = await supabase.from('exams').insert([payload]).select().single();
    if (error) return { error: error.message };
    setExams((prev) => [data, ...prev]);
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Created exam',
      entityType: 'exam',
      entityId: data.id,
      details: { name: trimmedName },
    });
    return { data, error: null };
  }

  async function deleteExam(examId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = exams.find((e) => e.id === examId);

    if (!isLiveMode || !supabase) {
      const nextExams = exams.filter((e) => e.id !== examId);
      const nextMarks = marksRecords.filter((m) => m.exam_id !== examId);
      setExams(nextExams);
      setMarksRecords(nextMarks);
      writeJsonArray(getExamsKey(schoolId), nextExams);
      writeJsonArray(getMarksKey(schoolId), nextMarks);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted exam',
        entityType: 'exam',
        entityId: examId,
        details: { name: existing?.name || examId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('exams')
      .delete()
      .eq('id', examId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setExams((prev) => prev.filter((e) => e.id !== examId));
    setMarksRecords((prev) => prev.filter((m) => m.exam_id !== examId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted exam',
      entityType: 'exam',
      entityId: examId,
      details: { name: existing?.name || examId },
    });
    return { error: null };
  }

  // --- MARKS ---
  async function saveSubjectMarks({ exam_id, subject_id, max_marks = 100, entries }) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!exam_id) return { error: 'Please select an exam.' };
    if (!subject_id) return { error: 'Please select a subject.' };

    const maxNum = Number(max_marks);
    if (Number.isNaN(maxNum) || maxNum <= 0) {
      return { error: 'Max marks must be greater than 0.' };
    }

    const validEntries = [];
    for (const entry of entries || []) {
      if (entry.marks_obtained === '' || entry.marks_obtained === null || entry.marks_obtained === undefined) {
        continue;
      }
      const num = Number(entry.marks_obtained);
      if (Number.isNaN(num) || num < 0 || num > maxNum) {
        return { error: `Marks must be between 0 and ${maxNum}.` };
      }
      validEntries.push({
        school_id: schoolId,
        exam_id,
        student_id: entry.student_id,
        subject_id,
        marks_obtained: num,
        max_marks: maxNum,
        grade: calculateGrade(num, maxNum),
        remarks: String(entry.remarks || '').trim() || null,
        entered_by: isLiveMode ? user?.id || null : null,
      });
    }

    if (validEntries.length === 0) {
      return { error: 'Enter marks for at least one student before saving.' };
    }

    if (!isLiveMode || !supabase) {
      const keySet = new Set(
        validEntries.map((p) => `${p.exam_id}::${p.student_id}::${p.subject_id}`),
      );
      const remaining = marksRecords.filter(
        (m) => !keySet.has(`${m.exam_id}::${m.student_id}::${m.subject_id}`),
      );
      const stamped = validEntries.map((p) => ({
        ...p,
        id: generateLocalId(),
        created_at: new Date().toISOString(),
      }));
      const next = [...stamped, ...remaining];
      setMarksRecords(next);
      writeJsonArray(getMarksKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Saved exam marks',
        entityType: 'marks',
        details: { students: stamped.length, max_marks: maxNum },
      });
      return { savedCount: stamped.length, error: null };
    }

    const { data, error } = await supabase
      .from('marks')
      .upsert(validEntries, { onConflict: 'exam_id,student_id,subject_id' })
      .select();

    if (error) return { error: error.message };

    const keySet = new Set(
      validEntries.map((p) => `${p.exam_id}::${p.student_id}::${p.subject_id}`),
    );
    setMarksRecords((prev) => [
      ...(data || []),
      ...prev.filter((m) => !keySet.has(`${m.exam_id}::${m.student_id}::${m.subject_id}`)),
    ]);
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Saved exam marks',
      entityType: 'marks',
      details: { students: (data || []).length, max_marks: maxNum },
    });
    return { savedCount: (data || []).length, error: null };
  }

  // --- WEEKLY TIMETABLE ---
  async function addTimetableEntry({
    class_id,
    section_id = null,
    day_of_week,
    period_id = null,
    start_time,
    end_time,
    subject_id,
    teacher_id = null,
    room_number = '',
  }) {
    if (!schoolId) return { error: 'No active school selected.' };
    if (!class_id) return { error: 'Please select a class.' };
    if (!subject_id) return { error: 'Please select a subject.' };
    if (!start_time || !end_time) return { error: 'Please select a bell period slot.' };

    const dayNum = Number(day_of_week);
    if (Number.isNaN(dayNum) || dayNum < 1 || dayNum > 7) {
      return { error: 'Please select a valid day of week.' };
    }

    const cleanSectionId = section_id || null;
    const cleanTeacherId = teacher_id || null;
    const cleanPeriodId = period_id || null;

    const slotBusy = timetableEntries.some(
      (t) =>
        t.class_id === class_id &&
        (t.section_id || null) === cleanSectionId &&
        Number(t.day_of_week) === dayNum &&
        (cleanPeriodId ? t.period_id === cleanPeriodId : t.start_time === start_time),
    );
    if (slotBusy) {
      return { error: 'This period slot is already assigned for this class/section on this day.' };
    }

    if (cleanTeacherId) {
      const teacherBusy = timetableEntries.some(
        (t) =>
          t.teacher_id === cleanTeacherId &&
          Number(t.day_of_week) === dayNum &&
          (cleanPeriodId ? t.period_id === cleanPeriodId : t.start_time === start_time),
      );
      if (teacherBusy) {
        return { error: 'Selected teacher is already scheduled in another class during this slot.' };
      }
    }

    const payload = {
      school_id: schoolId,
      class_id,
      section_id: cleanSectionId,
      subject_id,
      teacher_id: cleanTeacherId,
      period_id: cleanPeriodId,
      day_of_week: dayNum,
      start_time,
      end_time,
      room_number: String(room_number || '').trim() || null,
    };

    if (!isLiveMode || !supabase) {
      const created = { ...payload, id: generateLocalId() };
      const next = [...timetableEntries, created];
      setTimetableEntries(next);
      writeJsonArray(getTimetablesKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Scheduled timetable slot',
        entityType: 'timetable',
        entityId: created.id,
        details: { day_of_week: dayNum, start_time, end_time },
      });
      return { data: created, error: null };
    }

    const { data, error } = await supabase
      .from('timetables')
      .insert([payload])
      .select()
      .single();

    if (error) return { error: error.message };
    setTimetableEntries((prev) => [...prev, data]);
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Scheduled timetable slot',
      entityType: 'timetable',
      entityId: data.id,
      details: { day_of_week: dayNum, start_time, end_time },
    });
    return { data, error: null };
  }

  async function deleteTimetableEntry(entryId) {
    if (!schoolId) return { error: 'No active school selected.' };

    if (!isLiveMode || !supabase) {
      const next = timetableEntries.filter((t) => t.id !== entryId);
      setTimetableEntries(next);
      writeJsonArray(getTimetablesKey(schoolId), next);
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Removed timetable slot',
        entityType: 'timetable',
        entityId: entryId,
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('timetables')
      .delete()
      .eq('id', entryId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setTimetableEntries((prev) => prev.filter((t) => t.id !== entryId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Removed timetable slot',
      entityType: 'timetable',
      entityId: entryId,
    });
    return { error: null };
  }

  return (
    <SchoolDataContext.Provider
      value={{
        schoolId,
        students,
        attendanceRecords,
        teachers,
        teacherAssignments,
        exams,
        marksRecords,
        timetableEntries,
        loading,
        refreshSchoolData: loadSchoolData,
        addStudent,
        updateStudent,
        deleteStudent,
        bulkImportStudents,
        saveDailyAttendance,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addTeacherAssignment,
        deleteTeacherAssignment,
        addExam,
        deleteExam,
        saveSubjectMarks,
        addTimetableEntry,
        deleteTimetableEntry,
      }}
    >
      {children}
    </SchoolDataContext.Provider>
  );
}

export function useSchoolData() {
  const ctx = useContext(SchoolDataContext);
  if (!ctx) throw new Error('useSchoolData must be used inside SchoolDataProvider');
  return ctx;
}
