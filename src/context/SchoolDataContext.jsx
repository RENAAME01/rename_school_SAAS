import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const SchoolDataContext = createContext(null);

function getStudentsKey(schoolId) {
  return `rename_school_saas_students_${schoolId}`;
}

function getAttendanceKey(schoolId) {
  return `rename_school_saas_attendance_${schoolId}`;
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

function buildNextStudentCode(existingStudents, schoolCode) {
  const prefix = (schoolCode || 'STU').split('-')[0].replace(/[^A-Z0-9]/gi, '').toUpperCase() || 'STU';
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

function sortStudents(list) {
  return [...list].sort((a, b) => {
    const rollA = Number(a.roll_number) || 999999;
    const rollB = Number(b.roll_number) || 999999;
    if (rollA !== rollB) return rollA - rollB;
    return String(a.full_name || '').localeCompare(String(b.full_name || ''));
  });
}

export function SchoolDataProvider({ children }) {
  const { user, activeSchool, isLiveMode } = useAuth();
  const schoolId = user?.schoolId || activeSchool?.id || null;

  // Strictly blank-start per school
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadSchoolData = useCallback(async () => {
    if (!schoolId) {
      setStudents([]);
      setAttendanceRecords([]);
      return;
    }

    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      setStudents(sortStudents(readJsonArray(getStudentsKey(schoolId))));
      setAttendanceRecords(readJsonArray(getAttendanceKey(schoolId)));
      return;
    }

    setLoading(true);
    try {
      const [studentsRes, attendanceRes] = await Promise.all([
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
      ]);

      setStudents(sortStudents(studentsRes.data || []));
      setAttendanceRecords(attendanceRes.data || []);
    } finally {
      setLoading(false);
    }
  }, [schoolId, isLiveMode]);

  useEffect(() => {
    loadSchoolData();
  }, [loadSchoolData]);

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
      return { data: newStudent, error: null };
    }

    const { data, error } = await supabase
      .from('students')
      .insert([payload])
      .select()
      .single();

    if (error) return { error: error.message };
    setStudents((prev) => sortStudents([...prev, data]));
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
    return { data, error: null };
  }

  async function deleteStudent(studentId) {
    if (!schoolId) return { error: 'No active school selected.' };

    if (!isLiveMode || !supabase) {
      const nextStudents = students.filter((s) => s.id !== studentId);
      const nextAttendance = attendanceRecords.filter((a) => a.student_id !== studentId);
      setStudents(nextStudents);
      setAttendanceRecords(nextAttendance);
      writeJsonArray(getStudentsKey(schoolId), nextStudents);
      writeJsonArray(getAttendanceKey(schoolId), nextAttendance);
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
      return { addedCount: created.length, skippedCount, error: null };
    }

    const { data, error } = await supabase.from('students').insert(toInsert).select();
    if (error) return { error: error.message, addedCount: 0, skippedCount };
    setStudents((prev) => sortStudents([...prev, ...(data || [])]));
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
    return { savedCount: (data || []).length, error: null };
  }

  return (
    <SchoolDataContext.Provider
      value={{
        schoolId,
        students,
        attendanceRecords,
        loading,
        refreshSchoolData: loadSchoolData,
        addStudent,
        updateStudent,
        deleteStudent,
        bulkImportStudents,
        saveDailyAttendance,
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
