import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { logAuditEvent } from '../lib/auditLogger';
import {
  createSchoolBackupZip,
  deleteLocalBackupById,
  getLocalBackupById,
  listLocalBackups,
  saveLocalBackup,
  triggerBlobDownload,
} from '../lib/zipBackup';
import { useAuth } from './AuthContext';
import { useAcademic } from './AcademicContext';
import { useSchoolData } from './SchoolDataContext';
import { useOperations } from './OperationsContext';

const BackupContext = createContext(null);

export const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CHECK_EVERY_MS = 5 * 60 * 1000; // Re-check every 5 minutes
const BACKUP_BUCKET = 'school-backups';

function getSettingsKey(schoolId) {
  return `rename_school_saas_backup_settings_${schoolId}`;
}

function readSettings(schoolId) {
  const defaults = {
    autoBackupEnabled: true,
    autoDownloadZip: false,
    lastBackupAt: null,
  };
  if (!schoolId || typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(getSettingsKey(schoolId));
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function writeSettings(schoolId, settings) {
  if (!schoolId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getSettingsKey(schoolId), JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

function makeBackupId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bkp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function BackupProvider({ children }) {
  const { user, activeSchool, isLiveMode } = useAuth();
  const { classes, sections, subjects, periods } = useAcademic();
  const {
    students,
    attendanceRecords,
    teachers,
    teacherAssignments,
    exams,
    marksRecords,
    timetableEntries,
  } = useSchoolData();
  const {
    assignments,
    submissions,
    parents,
    parentLinks,
    notices,
    fees,
    payments,
  } = useOperations();

  const schoolId = user?.schoolId || activeSchool?.id || null;
  const isAdmin = user?.role === 'school_admin' || user?.role === 'super_admin';

  const [settings, setSettings] = useState(() => readSettings(schoolId));
  const [backups, setBackups] = useState([]);
  const [running, setRunning] = useState(false);
  const [lastStatus, setLastStatus] = useState(null);
  const runningRef = useRef(false);

  // Reload settings when active school switches
  useEffect(() => {
    setSettings(readSettings(schoolId));
  }, [schoolId]);

  const loadBackups = useCallback(async () => {
    if (!schoolId || !isAdmin) {
      setBackups([]);
      return;
    }

    if (isLiveMode && isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('school_backups')
        .select('*')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false })
        .limit(14);
      if (!error && Array.isArray(data)) {
        setBackups(data.map((row) => ({ ...row, source: 'cloud' })));
        return;
      }
      // Fallback to local vault if table not yet migrated in Supabase
    }

    const localRows = await listLocalBackups(schoolId);
    setBackups(
      localRows.map(({ blob, ...meta }) => ({
        ...meta,
        source: 'local',
        hasLocalBlob: Boolean(blob),
      })),
    );
  }, [schoolId, isAdmin, isLiveMode]);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const updateSettings = useCallback(
    (patch) => {
      if (!schoolId) return;
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        writeSettings(schoolId, next);
        return next;
      });
    },
    [schoolId],
  );

  const runBackup = useCallback(
    async ({ trigger = 'manual', forceDownload = false } = {}) => {
      if (!schoolId || runningRef.current) return { error: 'Backup already running or no active school.' };
      runningRef.current = true;
      setRunning(true);
      setLastStatus(null);

      try {
        const tables = {
          classes,
          sections,
          subjects,
          periods,
          students,
          attendance: attendanceRecords,
          teachers,
          teacher_assignments: teacherAssignments,
          exams,
          marks: marksRecords,
          timetable_entries: timetableEntries,
          assignments,
          submissions,
          parents,
          parent_links: parentLinks,
          notices,
          fees,
          payments,
        };

        const archive = createSchoolBackupZip({
          school: activeSchool || { id: schoolId, code: 'SCHOOL', name: 'School' },
          tables,
          trigger,
          createdAt: new Date(),
        });

        const backupId = makeBackupId();
        let savedToCloud = false;

        if (isLiveMode && isSupabaseConfigured && supabase) {
          const storagePath = `${schoolId}/${archive.filename}`;
          const { error: uploadErr } = await supabase.storage
            .from(BACKUP_BUCKET)
            .upload(storagePath, archive.blob, {
              contentType: 'application/zip',
              upsert: false,
            });

          if (!uploadErr) {
            const { error: metaErr } = await supabase.from('school_backups').insert([
              {
                id: backupId,
                school_id: schoolId,
                file_name: archive.filename,
                storage_path: storagePath,
                size_bytes: archive.sizeBytes,
                record_count: archive.totalRecords,
                trigger_type: trigger,
                created_by: user?.id || null,
              },
            ]);
            savedToCloud = !metaErr;
          }
        }

        if (!savedToCloud) {
          await saveLocalBackup({
            id: backupId,
            school_id: schoolId,
            file_name: archive.filename,
            size_bytes: archive.sizeBytes,
            record_count: archive.totalRecords,
            trigger_type: trigger,
            created_at: archive.createdAt,
            table_counts: archive.tableCounts,
            blob: archive.blob,
          });
        }

        updateSettings({ lastBackupAt: archive.createdAt });

        if (forceDownload || (trigger === 'auto_24h' && settings.autoDownloadZip)) {
          triggerBlobDownload(archive.blob, archive.filename);
        }

        logAuditEvent({
          schoolId,
          user,
          isLiveMode: Boolean(isLiveMode && isSupabaseConfigured),
          action: trigger === 'auto_24h' ? 'Auto 24h school ZIP backup' : 'Manual school ZIP backup',
          entityType: 'backup',
          entityId: backupId,
          details: {
            file_name: archive.filename,
            size_bytes: archive.sizeBytes,
            records: archive.totalRecords,
            destination: savedToCloud ? 'supabase_storage' : 'local_vault',
          },
        });

        await loadBackups();
        const result = {
          error: null,
          filename: archive.filename,
          sizeBytes: archive.sizeBytes,
          recordCount: archive.totalRecords,
          destination: savedToCloud ? 'cloud' : 'local',
        };
        setLastStatus({
          ok: true,
          message:
            trigger === 'auto_24h'
              ? `Auto 24h backup saved: ${archive.filename}`
              : `Backup ready: ${archive.filename}`,
        });
        return result;
      } catch (err) {
        const msg = err?.message || 'Backup failed unexpectedly.';
        setLastStatus({ ok: false, message: msg });
        return { error: msg };
      } finally {
        runningRef.current = false;
        setRunning(false);
      }
    },
    [
      schoolId,
      activeSchool,
      user,
      isLiveMode,
      classes,
      sections,
      subjects,
      periods,
      students,
      attendanceRecords,
      teachers,
      teacherAssignments,
      exams,
      marksRecords,
      timetableEntries,
      assignments,
      submissions,
      parents,
      parentLinks,
      notices,
      fees,
      payments,
      settings.autoDownloadZip,
      updateSettings,
      loadBackups,
    ],
  );

  // Automatic 24-hour scheduler (School Admin only)
  useEffect(() => {
    if (!schoolId || user?.role !== 'school_admin' || !settings.autoBackupEnabled) return undefined;

    const checkAndRun = () => {
      if (runningRef.current) return;
      const current = readSettings(schoolId);
      const lastTs = current.lastBackupAt ? new Date(current.lastBackupAt).getTime() : 0;
      const now = Date.now();
      if (!lastTs || now - lastTs >= BACKUP_INTERVAL_MS) {
        runBackup({ trigger: 'auto_24h', forceDownload: false });
      }
    };

    // Slight initial delay so academic/school/operations contexts finish loading first
    const initTimer = window.setTimeout(checkAndRun, 2500);
    const interval = window.setInterval(checkAndRun, CHECK_EVERY_MS);
    const onFocus = () => checkAndRun();
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [schoolId, user?.role, settings.autoBackupEnabled, runBackup]);

  const downloadBackup = useCallback(
    async (record) => {
      if (!record) return { error: 'Backup not found.' };

      if (record.source === 'cloud' && isSupabaseConfigured && supabase && record.storage_path) {
        const { data, error } = await supabase.storage
          .from(BACKUP_BUCKET)
          .download(record.storage_path);
        if (error) return { error: error.message };
        triggerBlobDownload(data, record.file_name);
        return { error: null };
      }

      const stored = await getLocalBackupById(record.id);
      if (!stored?.blob) return { error: 'Local backup file no longer available.' };
      triggerBlobDownload(stored.blob, stored.file_name);
      return { error: null };
    },
    [],
  );

  const deleteBackup = useCallback(
    async (record) => {
      if (!record) return { error: 'Backup not found.' };
      if (record.source === 'cloud' && isSupabaseConfigured && supabase) {
        if (record.storage_path) {
          await supabase.storage.from(BACKUP_BUCKET).remove([record.storage_path]);
        }
        await supabase.from('school_backups').delete().eq('id', record.id).eq('school_id', schoolId);
      } else {
        await deleteLocalBackupById(record.id);
      }
      await loadBackups();
      return { error: null };
    },
    [schoolId, loadBackups],
  );

  const nextBackupAt = settings.lastBackupAt
    ? new Date(new Date(settings.lastBackupAt).getTime() + BACKUP_INTERVAL_MS).toISOString()
    : null;

  return (
    <BackupContext.Provider
      value={{
        backups,
        running,
        lastStatus,
        autoBackupEnabled: settings.autoBackupEnabled,
        autoDownloadZip: settings.autoDownloadZip,
        lastBackupAt: settings.lastBackupAt,
        nextBackupAt,
        setAutoBackupEnabled: (val) => updateSettings({ autoBackupEnabled: Boolean(val) }),
        setAutoDownloadZip: (val) => updateSettings({ autoDownloadZip: Boolean(val) }),
        runBackup,
        downloadBackup,
        deleteBackup,
        refreshBackups: loadBackups,
      }}
    >
      {children}
    </BackupContext.Provider>
  );
}

export function useBackup() {
  const ctx = useContext(BackupContext);
  if (!ctx) throw new Error('useBackup must be used inside BackupProvider');
  return ctx;
}
