import { isValidGradeLetter } from '../core/gradeScale';
import type {
  BackupPayload,
  Course,
  CourseCreateInput,
  CourseStatus,
  GradeLetter,
  Profile,
} from '../types/academic';

const BACKUP_VERSION = '1.0.0';

export function buildBackupPayload(
  courses: Course[],
  profile?: Profile | null
): BackupPayload {
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: profile
      ? {
          nama: profile.nama,
          nim: profile.nim,
          prodi: profile.prodi,
          universitas: profile.universitas,
          target_ipk: profile.target_ipk,
        }
      : undefined,
    courses: courses.map((c) => ({
      semester: c.semester,
      kode: c.kode,
      mata_kuliah: c.mata_kuliah,
      sks: c.sks,
      nilai_huruf: c.nilai_huruf,
      status: c.status,
    })),
  };
}

export function downloadJsonBackup(courses: Course[], profile?: Profile | null): void {
  const payload = buildBackupPayload(courses, profile);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const dateTag = new Date().toISOString().slice(0, 10);
  const safeNim = profile?.nim ? `_${profile.nim.replace(/[^a-zA-Z0-9_-]/g, '')}` : '';
  const filename = `backup_ipk_siap_undip${safeNim}_${dateTag}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export interface ParsedBackupResult {
  courses: CourseCreateInput[];
  profile?: BackupPayload['profile'];
  warnings: string[];
}

export function parseAndValidateBackupJson(rawText: string): ParsedBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File JSON tidak valid atau rusak.');
  }

  let rawCourses: unknown[];
  let profileData: BackupPayload['profile'] | undefined;

  if (Array.isArray(parsed)) {
    rawCourses = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.courses)) {
      throw new Error(
        'Struktur JSON tidak dikenali. Harus berupa array mata kuliah atau objek dengan properti "courses".'
      );
    }
    rawCourses = obj.courses;
    if (obj.profile && typeof obj.profile === 'object') {
      const p = obj.profile as Record<string, unknown>;
      profileData = {
        nama: typeof p.nama === 'string' ? p.nama : undefined,
        nim: typeof p.nim === 'string' ? p.nim : undefined,
        prodi: typeof p.prodi === 'string' ? p.prodi : undefined,
        universitas: typeof p.universitas === 'string' ? p.universitas : undefined,
        target_ipk:
          typeof p.target_ipk === 'number' && p.target_ipk >= 0 && p.target_ipk <= 4
            ? p.target_ipk
            : undefined,
      };
    }
  } else {
    throw new Error('Format JSON tidak valid.');
  }

  const courses: CourseCreateInput[] = [];
  const warnings: string[] = [];

  rawCourses.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      warnings.push(`Baris #${index + 1} dilewati karena bukan objek.`);
      return;
    }

    const row = item as Record<string, unknown>;
    const semester = Number(row.semester);
    const sks = Number(row.sks);

    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      warnings.push(`Baris #${index + 1} dilewati: semester harus angka 1–8.`);
      return;
    }
    if (!Number.isInteger(sks) || sks < 1 || sks > 12) {
      warnings.push(`Baris #${index + 1} dilewati: SKS harus angka 1–12.`);
      return;
    }

    let nilaiHuruf: GradeLetter | null = null;
    if (row.nilai_huruf !== null && row.nilai_huruf !== undefined && row.nilai_huruf !== '') {
      const upper = String(row.nilai_huruf).trim().toUpperCase();
      if (isValidGradeLetter(upper)) {
        nilaiHuruf = upper;
      } else {
        warnings.push(
          `Baris #${index + 1}: nilai "${String(row.nilai_huruf)}" tidak valid, diubah menjadi kosong.`
        );
      }
    }

    const rawStatus = typeof row.status === 'string' ? row.status.trim() : 'Final';
    const status: CourseStatus = rawStatus === 'Proses' ? 'Proses' : 'Final';

    courses.push({
      semester,
      kode: typeof row.kode === 'string' ? row.kode.trim() : '',
      mata_kuliah:
        typeof row.mata_kuliah === 'string' && row.mata_kuliah.trim()
          ? row.mata_kuliah.trim()
          : `Mata Kuliah ${index + 1}`,
      sks,
      nilai_huruf: nilaiHuruf,
      status,
    });
  });

  if (courses.length === 0) {
    throw new Error('Tidak ada data mata kuliah valid yang ditemukan di dalam file JSON.');
  }

  return { courses, profile: profileData, warnings };
}
