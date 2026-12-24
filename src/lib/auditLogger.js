import { isSupabaseConfigured } from './supabase';

export const AUDIT_LOGS_STORAGE_KEY = 'rename_school_saas_audit_logs';
export const AUDIT_UPDATED_EVENT = 'rename_school_saas_audit_updated';

function generateLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `audit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function readDemoAuditLogs() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(AUDIT_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function logAuditEvent({
  schoolId = null,
  user = null,
  isLiveMode = false,
  action,
  entityType,
  entityId = null,
  details = {},
}) {
  if (!action || !entityType) return null;

  // In Production / Live Mode, audit_logs has NO client INSERT policy (prevents log spoofing).
  // PostgreSQL SECURITY DEFINER triggers (004_audit_logs_rls.sql) write audit rows automatically
  // on every table mutation; we only emit a local refresh signal here.
  if (isLiveMode && isSupabaseConfigured) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUDIT_UPDATED_EVENT));
    }
    return null;
  }

  const actorName = user?.fullName || user?.email || 'System';
  const enrichedDetails = {
    ...details,
    actor_name: actorName,
    ...(user?.role ? { actor_role: user.role } : {}),
  };

  const entry = {
    id: generateLocalId(),
    school_id: schoolId || null,
    actor_id: user?.id || null,
    actor_name: actorName,
    action,
    entity_type: entityType,
    entity_id: entityId || null,
    details: enrichedDetails,
    created_at: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      const existing = readDemoAuditLogs();
      const next = [entry, ...existing].slice(0, 150);
      window.localStorage.setItem(AUDIT_LOGS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(AUDIT_UPDATED_EVENT, { detail: entry }));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }
  return entry;
}
