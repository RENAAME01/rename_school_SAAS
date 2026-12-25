// Zero-dependency standard ZIP archive builder (STORE method, IEEE CRC-32)
// + IndexedDB daily backup vault for rename_school_SAAS

const TEXT_ENCODER = new TextEncoder();

// Precompute CRC-32 lookup table (IEEE 802.3 polynomial)
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let j = 0; j < 8; j += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dateToDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  return { dosDate, dosTime };
}

/**
 * Create a standard, universally extractable .zip Blob from an array of { path, content }.
 * Works in all browsers, Windows Explorer, macOS Archive Utility, and Linux unzip.
 */
export function buildZipBlob(files, timestamp = new Date()) {
  const { dosDate, dosTime } = dateToDosDateTime(timestamp);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = TEXT_ENCODER.encode(String(file.path).replace(/^\/+/, ''));
    const dataBytes =
      file.content instanceof Uint8Array
        ? file.content
        : TEXT_ENCODER.encode(String(file.content ?? ''));
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // General purpose flag (UTF-8 filenames)
    lv.setUint16(8, 0, true); // Compression method (0 = STORE)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true); // Compressed size
    lv.setUint32(22, size, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed to extract
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal file attributes
    cv.setUint32(38, 0, true); // External file attributes
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralDirSize = centralParts.reduce((sum, part) => sum + part.length, 0);

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true); // Disk number
  ev.setUint16(6, 0, true); // Disk with central dir
  ev.setUint16(8, files.length, true); // Entries on this disk
  ev.setUint16(10, files.length, true); // Total entries
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true); // Offset of central directory
  ev.setUint16(20, 0, true); // Comment length

  return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
}

export function sanitizeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[\s]*[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCsv(headers, rows) {
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  return lines.join('\n');
}

export function formatBytes(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createSchoolBackupZip({ school, tables, trigger = 'manual', createdAt = new Date() }) {
  const safeCode = String(school?.code || school?.id || 'school')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toUpperCase();
  const stamp = createdAt
    .toISOString()
    .replace(/[:]/g, '-')
    .replace(/\.\d+Z$/, 'Z');
  const filename = `${safeCode}_backup_${stamp}.zip`;

  const counts = {};
  let totalRecords = 0;
  const files = [];

  for (const [key, list] of Object.entries(tables)) {
    const arr = Array.isArray(list) ? list : [];
    counts[key] = arr.length;
    totalRecords += arr.length;
    files.push({
      path: `json/${key}.json`,
      content: JSON.stringify(arr, null, 2),
    });
  }

  // Convenience lookup maps for readable CSV exports
  const classMap = Object.fromEntries((tables.classes || []).map((c) => [c.id, c.name]));
  const subjectMap = Object.fromEntries((tables.subjects || []).map((s) => [s.id, s.name]));
  const studentMap = Object.fromEntries((tables.students || []).map((s) => [s.id, s]));
  const examMap = Object.fromEntries((tables.exams || []).map((e) => [e.id, e.name]));

  // Formula-safe CSV snapshots inside csv/
  files.push({
    path: 'csv/students.csv',
    content: toCsv(
      ['student_code', 'full_name', 'class', 'roll_number', 'status', 'admission_date'],
      (tables.students || []).map((s) => [
        s.student_code,
        s.full_name,
        classMap[s.class_id] || '',
        s.roll_number || '',
        s.status || 'active',
        s.admission_date || '',
      ]),
    ),
  });

  files.push({
    path: 'csv/attendance.csv',
    content: toCsv(
      ['attendance_date', 'student_code', 'student_name', 'class', 'status', 'remarks'],
      (tables.attendance || []).map((r) => [
        r.attendance_date,
        studentMap[r.student_id]?.student_code || '',
        studentMap[r.student_id]?.full_name || '',
        classMap[r.class_id] || '',
        r.status,
        r.remarks || '',
      ]),
    ),
  });

  files.push({
    path: 'csv/marks.csv',
    content: toCsv(
      ['exam', 'student_code', 'student_name', 'subject', 'marks_obtained', 'max_marks', 'grade'],
      (tables.marks || []).map((m) => [
        examMap[m.exam_id] || '',
        studentMap[m.student_id]?.student_code || '',
        studentMap[m.student_id]?.full_name || '',
        subjectMap[m.subject_id] || '',
        m.marks_obtained,
        m.max_marks,
        m.grade || '',
      ]),
    ),
  });

  files.push({
    path: 'csv/fees.csv',
    content: toCsv(
      ['student_code', 'student_name', 'title', 'amount', 'due_date', 'status'],
      (tables.fees || []).map((f) => [
        studentMap[f.student_id]?.student_code || '',
        studentMap[f.student_id]?.full_name || '',
        f.title,
        f.amount,
        f.due_date,
        f.status,
      ]),
    ),
  });

  files.push({
    path: 'csv/payments.csv',
    content: toCsv(
      ['student_code', 'student_name', 'amount_paid', 'payment_method', 'transaction_ref', 'paid_at'],
      (tables.payments || []).map((p) => [
        studentMap[p.student_id]?.student_code || '',
        studentMap[p.student_id]?.full_name || '',
        p.amount_paid,
        p.payment_method,
        p.transaction_ref || '',
        p.paid_at || '',
      ]),
    ),
  });

  const manifest = {
    app: 'rename_school_SAAS',
    formatVersion: '1.2.0',
    backupTrigger: trigger,
    createdAt: createdAt.toISOString(),
    school: {
      id: school?.id || null,
      code: school?.code || null,
      name: school?.name || 'School',
    },
    totalRecords,
    tableCounts: counts,
    contents: {
      json: Object.keys(tables).map((k) => `json/${k}.json`),
      csv: ['csv/students.csv', 'csv/attendance.csv', 'csv/marks.csv', 'csv/fees.csv', 'csv/payments.csv'],
    },
  };

  files.unshift({
    path: 'manifest.json',
    content: JSON.stringify(manifest, null, 2),
  });

  const blob = buildZipBlob(files, createdAt);
  return {
    filename,
    blob,
    sizeBytes: blob.size,
    totalRecords,
    tableCounts: counts,
    createdAt: createdAt.toISOString(),
  };
}

// --- IndexedDB Vault (stores up to 7 latest daily ZIP backups per school) ---
const DB_NAME = 'rename_school_saas_backups';
const DB_VERSION = 1;
const STORE_NAME = 'archives';
export const MAX_LOCAL_BACKUPS = 7;

function openBackupDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('school_id', 'school_id', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listLocalBackups(schoolId) {
  if (!schoolId) return [];
  try {
    const db = await openBackupDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const idx = tx.objectStore(STORE_NAME).index('school_id');
      const req = idx.getAll(schoolId);
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        rows.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveLocalBackup(record) {
  try {
    const db = await openBackupDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Enforce retention cap (keep latest MAX_LOCAL_BACKUPS per school)
    const all = await listLocalBackups(record.school_id);
    if (all.length > MAX_LOCAL_BACKUPS) {
      const stale = all.slice(MAX_LOCAL_BACKUPS);
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const item of stale) store.delete(item.id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function getLocalBackupById(id) {
  try {
    const db = await openBackupDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteLocalBackupById(id) {
  try {
    const db = await openBackupDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}
