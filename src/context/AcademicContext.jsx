import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { logAuditEvent } from '../lib/auditLogger';
import { useAuth } from './AuthContext';

const AcademicContext = createContext(null);

const EMPTY_ACADEMIC_STATE = {
  classes: [],
  sections: [],
  subjects: [],
  periods: [],
};

function getStorageKey(schoolId) {
  return `rename_school_saas_academic_${schoolId}`;
}

function generateLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `loc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sortClasses(list) {
  return [...list].sort(
    (a, b) => (Number(a.grade_order) || 0) - (Number(b.grade_order) || 0) || a.name.localeCompare(b.name),
  );
}

function sortSections(list) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

function sortSubjects(list) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

function sortPeriods(list) {
  return [...list].sort(
    (a, b) =>
      (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) ||
      String(a.start_time).localeCompare(String(b.start_time)),
  );
}

function readDemoStore(schoolId) {
  if (!schoolId || typeof window === 'undefined') return EMPTY_ACADEMIC_STATE;
  try {
    const raw = window.localStorage.getItem(getStorageKey(schoolId));
    if (!raw) return EMPTY_ACADEMIC_STATE;
    const parsed = JSON.parse(raw);
    return {
      classes: sortClasses(Array.isArray(parsed.classes) ? parsed.classes : []),
      sections: sortSections(Array.isArray(parsed.sections) ? parsed.sections : []),
      subjects: sortSubjects(Array.isArray(parsed.subjects) ? parsed.subjects : []),
      periods: sortPeriods(Array.isArray(parsed.periods) ? parsed.periods : []),
    };
  } catch {
    return EMPTY_ACADEMIC_STATE;
  }
}

function writeDemoStore(schoolId, data) {
  if (!schoolId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(schoolId), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function AcademicProvider({ children }) {
  const { user, activeSchool, isLiveMode } = useAuth();
  const schoolId = user?.schoolId || activeSchool?.id || null;

  // Every school starts strictly blank ([]) until the Principal configures it
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadAcademicData = useCallback(async () => {
    if (!schoolId) {
      setClasses([]);
      setSections([]);
      setSubjects([]);
      setPeriods([]);
      return;
    }

    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      const stored = readDemoStore(schoolId);
      setClasses(stored.classes);
      setSections(stored.sections);
      setSubjects(stored.subjects);
      setPeriods(stored.periods);
      return;
    }

    setLoading(true);
    try {
      const [classesRes, sectionsRes, subjectsRes, periodsRes] = await Promise.all([
        supabase
          .from('classes')
          .select('*')
          .eq('school_id', schoolId)
          .order('grade_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('sections')
          .select('*')
          .eq('school_id', schoolId)
          .order('name', { ascending: true }),
        supabase
          .from('subjects')
          .select('*')
          .eq('school_id', schoolId)
          .order('name', { ascending: true }),
        supabase
          .from('school_periods')
          .select('*')
          .eq('school_id', schoolId)
          .order('sort_order', { ascending: true })
          .order('start_time', { ascending: true }),
      ]);

      setClasses(classesRes.data || []);
      setSections(sectionsRes.data || []);
      setSubjects(subjectsRes.data || []);
      setPeriods(periodsRes.data || []);
    } finally {
      setLoading(false);
    }
  }, [schoolId, isLiveMode]);

  useEffect(() => {
    loadAcademicData();
  }, [loadAcademicData]);

  // Live Cross-Tab & Realtime Sync (Demo storage events + Production Supabase Realtime + tab focus)
  useEffect(() => {
    if (!schoolId || typeof window === 'undefined') return undefined;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadAcademicData();
    };
    const handleFocus = () => loadAcademicData();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    if (!isLiveMode || !isSupabaseConfigured || !supabase) {
      const targetKey = getStorageKey(schoolId);
      const handleStorage = (e) => {
        if (!e.key || e.key === targetKey) loadAcademicData();
      };
      window.addEventListener('storage', handleStorage);
      return () => {
        window.removeEventListener('storage', handleStorage);
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('focus', handleFocus);
      };
    }

    const channel = supabase
      .channel(`academic-sync-${schoolId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'classes', filter: `school_id=eq.${schoolId}` }, () => loadAcademicData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sections', filter: `school_id=eq.${schoolId}` }, () => loadAcademicData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subjects', filter: `school_id=eq.${schoolId}` }, () => loadAcademicData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'school_periods', filter: `school_id=eq.${schoolId}` }, () => loadAcademicData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [schoolId, isLiveMode, loadAcademicData]);

  function persistDemo(nextState) {
    if (!schoolId) return;
    writeDemoStore(schoolId, nextState);
  }

  // --- CLASSES ---
  async function addClass({ name, grade_order }) {
    const trimmedName = name.trim();
    if (!trimmedName) return { error: 'Class name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const orderNum = Number(grade_order) > 0 ? Number(grade_order) : classes.length + 1;

    if (!isLiveMode || !supabase) {
      const duplicate = classes.some(
        (c) => c.name.toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) return { error: `Class "${trimmedName}" already exists.` };

      const newItem = {
        id: generateLocalId(),
        school_id: schoolId,
        name: trimmedName,
        grade_order: orderNum,
        created_at: new Date().toISOString(),
      };
      const nextClasses = sortClasses([...classes, newItem]);
      setClasses(nextClasses);
      persistDemo({ classes: nextClasses, sections, subjects, periods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Created class',
        entityType: 'class',
        entityId: newItem.id,
        details: { name: trimmedName, grade_order: orderNum },
      });
      return { data: newItem, error: null };
    }

    const { data, error } = await supabase
      .from('classes')
      .insert([{ school_id: schoolId, name: trimmedName, grade_order: orderNum }])
      .select()
      .single();

    if (error) return { error: error.message };
    setClasses((prev) => sortClasses([...prev, data]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Created class',
      entityType: 'class',
      entityId: data.id,
      details: { name: trimmedName, grade_order: orderNum },
    });
    return { data, error: null };
  }

  async function deleteClass(classId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = classes.find((c) => c.id === classId);

    if (!isLiveMode || !supabase) {
      const nextClasses = classes.filter((c) => c.id !== classId);
      const nextSections = sections.filter((s) => s.class_id !== classId);
      setClasses(nextClasses);
      setSections(nextSections);
      persistDemo({ classes: nextClasses, sections: nextSections, subjects, periods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted class',
        entityType: 'class',
        entityId: classId,
        details: { name: existing?.name || classId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', classId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setClasses((prev) => prev.filter((c) => c.id !== classId));
    setSections((prev) => prev.filter((s) => s.class_id !== classId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted class',
      entityType: 'class',
      entityId: classId,
      details: { name: existing?.name || classId },
    });
    return { error: null };
  }

  // --- SECTIONS ---
  async function addSection({ class_id, name }) {
    const trimmedName = name.trim();
    if (!class_id) return { error: 'Please select a class first.' };
    if (!trimmedName) return { error: 'Section name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const cls = classes.find((c) => c.id === class_id);

    if (!isLiveMode || !supabase) {
      const duplicate = sections.some(
        (s) => s.class_id === class_id && s.name.toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) return { error: `Section "${trimmedName}" already exists in this class.` };

      const newItem = {
        id: generateLocalId(),
        school_id: schoolId,
        class_id,
        name: trimmedName,
        created_at: new Date().toISOString(),
      };
      const nextSections = sortSections([...sections, newItem]);
      setSections(nextSections);
      persistDemo({ classes, sections: nextSections, subjects, periods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Created section',
        entityType: 'section',
        entityId: newItem.id,
        details: { class: cls?.name || class_id, name: trimmedName },
      });
      return { data: newItem, error: null };
    }

    const { data, error } = await supabase
      .from('sections')
      .insert([{ school_id: schoolId, class_id, name: trimmedName }])
      .select()
      .single();

    if (error) return { error: error.message };
    setSections((prev) => sortSections([...prev, data]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Created section',
      entityType: 'section',
      entityId: data.id,
      details: { class: cls?.name || class_id, name: trimmedName },
    });
    return { data, error: null };
  }

  async function deleteSection(sectionId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = sections.find((s) => s.id === sectionId);

    if (!isLiveMode || !supabase) {
      const nextSections = sections.filter((s) => s.id !== sectionId);
      setSections(nextSections);
      persistDemo({ classes, sections: nextSections, subjects, periods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted section',
        entityType: 'section',
        entityId: sectionId,
        details: { name: existing?.name || sectionId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('sections')
      .delete()
      .eq('id', sectionId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setSections((prev) => prev.filter((s) => s.id !== sectionId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted section',
      entityType: 'section',
      entityId: sectionId,
      details: { name: existing?.name || sectionId },
    });
    return { error: null };
  }

  // --- SUBJECTS ---
  async function addSubject({ name, code }) {
    const trimmedName = name.trim();
    const trimmedCode = (code || '').trim().toUpperCase();
    if (!trimmedName) return { error: 'Subject name is required.' };
    if (!schoolId) return { error: 'No active school selected.' };

    if (!isLiveMode || !supabase) {
      const duplicate = subjects.some(
        (s) => s.name.toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) return { error: `Subject "${trimmedName}" already exists.` };

      const newItem = {
        id: generateLocalId(),
        school_id: schoolId,
        name: trimmedName,
        code: trimmedCode || null,
        created_at: new Date().toISOString(),
      };
      const nextSubjects = sortSubjects([...subjects, newItem]);
      setSubjects(nextSubjects);
      persistDemo({ classes, sections, subjects: nextSubjects, periods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Added subject',
        entityType: 'subject',
        entityId: newItem.id,
        details: { name: trimmedName, code: trimmedCode || null },
      });
      return { data: newItem, error: null };
    }

    const { data, error } = await supabase
      .from('subjects')
      .insert([{ school_id: schoolId, name: trimmedName, code: trimmedCode || null }])
      .select()
      .single();

    if (error) return { error: error.message };
    setSubjects((prev) => sortSubjects([...prev, data]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Added subject',
      entityType: 'subject',
      entityId: data.id,
      details: { name: trimmedName, code: trimmedCode || null },
    });
    return { data, error: null };
  }

  async function deleteSubject(subjectId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = subjects.find((s) => s.id === subjectId);

    if (!isLiveMode || !supabase) {
      const nextSubjects = subjects.filter((s) => s.id !== subjectId);
      setSubjects(nextSubjects);
      persistDemo({ classes, sections, subjects: nextSubjects, periods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted subject',
        entityType: 'subject',
        entityId: subjectId,
        details: { name: existing?.name || subjectId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('subjects')
      .delete()
      .eq('id', subjectId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted subject',
      entityType: 'subject',
      entityId: subjectId,
      details: { name: existing?.name || subjectId },
    });
    return { error: null };
  }

  // --- SCHOOL PERIODS / BELL SCHEDULE ---
  async function addPeriod({ name, start_time, end_time, is_break = false, sort_order }) {
    const trimmedName = name.trim();
    if (!trimmedName) return { error: 'Period / slot name is required.' };
    if (!start_time || !end_time) return { error: 'Start time and end time are required.' };
    if (end_time <= start_time) return { error: 'End time must be later than start time.' };
    if (!schoolId) return { error: 'No active school selected.' };

    const orderNum = Number(sort_order) > 0 ? Number(sort_order) : periods.length + 1;

    if (!isLiveMode || !supabase) {
      const duplicate = periods.some(
        (p) => p.name.toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) return { error: `Period "${trimmedName}" already exists.` };

      const newItem = {
        id: generateLocalId(),
        school_id: schoolId,
        name: trimmedName,
        start_time,
        end_time,
        is_break: Boolean(is_break),
        sort_order: orderNum,
        created_at: new Date().toISOString(),
      };
      const nextPeriods = sortPeriods([...periods, newItem]);
      setPeriods(nextPeriods);
      persistDemo({ classes, sections, subjects, periods: nextPeriods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Added bell period',
        entityType: 'school_period',
        entityId: newItem.id,
        details: { name: trimmedName, start_time, end_time, is_break: Boolean(is_break) },
      });
      return { data: newItem, error: null };
    }

    const { data, error } = await supabase
      .from('school_periods')
      .insert([
        {
          school_id: schoolId,
          name: trimmedName,
          start_time,
          end_time,
          is_break: Boolean(is_break),
          sort_order: orderNum,
        },
      ])
      .select()
      .single();

    if (error) return { error: error.message };
    setPeriods((prev) => sortPeriods([...prev, data]));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Added bell period',
      entityType: 'school_period',
      entityId: data.id,
      details: { name: trimmedName, start_time, end_time, is_break: Boolean(is_break) },
    });
    return { data, error: null };
  }

  async function deletePeriod(periodId) {
    if (!schoolId) return { error: 'No active school selected.' };
    const existing = periods.find((p) => p.id === periodId);

    if (!isLiveMode || !supabase) {
      const nextPeriods = periods.filter((p) => p.id !== periodId);
      setPeriods(nextPeriods);
      persistDemo({ classes, sections, subjects, periods: nextPeriods });
      logAuditEvent({
        schoolId,
        user,
        isLiveMode: false,
        action: 'Deleted bell period',
        entityType: 'school_period',
        entityId: periodId,
        details: { name: existing?.name || periodId },
      });
      return { error: null };
    }

    const { error } = await supabase
      .from('school_periods')
      .delete()
      .eq('id', periodId)
      .eq('school_id', schoolId);

    if (error) return { error: error.message };
    setPeriods((prev) => prev.filter((p) => p.id !== periodId));
    logAuditEvent({
      schoolId,
      user,
      isLiveMode: true,
      action: 'Deleted bell period',
      entityType: 'school_period',
      entityId: periodId,
      details: { name: existing?.name || periodId },
    });
    return { error: null };
  }

  return (
    <AcademicContext.Provider
      value={{
        schoolId,
        classes,
        sections,
        subjects,
        periods,
        loading,
        refreshAcademicData: loadAcademicData,
        addClass,
        deleteClass,
        addSection,
        deleteSection,
        addSubject,
        deleteSubject,
        addPeriod,
        deletePeriod,
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
}

export function useAcademic() {
  const ctx = useContext(AcademicContext);
  if (!ctx) throw new Error('useAcademic must be used inside AcademicProvider');
  return ctx;
}
