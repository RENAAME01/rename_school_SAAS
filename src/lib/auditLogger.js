import { isSupabaseConfigured, supabase } from './supabase';

export const AUDIT_LOGS_STORAGE_KEY = 'rename_school_saas_audit_logs';
export const AUDIT_UPDATED_EVENT = 'rename_school_saas_audit_updated';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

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

  const actorName = user?.fullName || user?.email || 'System';
  const enrichedDetails = {
    ...details,
    actor_name: actorName,
    ...(user?.role ? { actor_role: user.role } : {}),
  };

  if (!isLiveMode || !isSupabaseConfigured || !supabase) {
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

  try {
    const { data, error } = await supabase
      .from('audit_logs')
      .insert([
        {
          school_id: isUuid(schoolId) ? schoolId : null,
          actor_id: isUuid(user?.id) ? user.id : null,
          action,
          entity_type: entityType,
          entity_id: isUuid(entityId) ? entityId : null,
          details: enrichedDetails,
        },
      ])
      .select()
      .single();

    if (error) {
      console.warn('[auditLogger] Failed to write audit log:', error.message);
      return null;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUDIT_UPDATED_EVENT, { detail: data }));
    }
    return data;
  } catch (err) {
    console.warn('[auditLogger] Unexpected error writing audit log:', err);
    return null;
  }
}
