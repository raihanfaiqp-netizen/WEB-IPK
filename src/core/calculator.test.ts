import { describe, expect, it } from 'vitest';
import {
  applySimulationOverrides,
  calculateAcademicSummary,
  round2,
} from './calculator';
import type { Course } from '../types/academic';

/**
 * Fixture sesuai 3 skenario verifikasi wajib SIAP UNDIP:
 * - Sem 1: 20 SKS, 72 poin -> IPS 3.60
 *   (e.g., 12 SKS A [48] + 8 SKS B [24] = 20 SKS, 72 poin)
 * - Sem 2: 20 SKS, 75 poin -> IPS 3.75
 *   (e.g., 10 SKS A [40] + 10 SKS AB [35] = 20 SKS, 75 poin)
 * - Sem 3: 24 SKS diambil, total 66 poin:
 *   - 17 SKS Final bernilai total 64 poin (13 SKS A [52] + 4 SKS B [12] = 64 poin)
 *   - 1 matkul 3 SKS nilai kosong (status Proses, 0 poin)
 *   - 1 matkul 2 SKS nilai E (status Proses, 0 poin)
 *   - 1 matkul 2 SKS nilai D (status Proses, 2 poin)
 */
function buildVerificationCourses(): Course[] {
  return [
    // Semester 1: 20 SKS, 72 poin
    {
      id: 's1-1',
      semester: 1,
      kode: 'MK101',
      mata_kuliah: 'Kalkulus I',
      sks: 4,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's1-2',
      semester: 1,
      kode: 'MK102',
      mata_kuliah: 'Dasar Pemrograman',
      sks: 4,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's1-3',
      semester: 1,
      kode: 'MK103',
      mata_kuliah: 'Logika Informatika',
      sks: 4,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's1-4',
      semester: 1,
      kode: 'MK104',
      mata_kuliah: 'Struktur Diskrit',
      sks: 4,
      nilai_huruf: 'B',
      status: 'Final',
    },
    {
      id: 's1-5',
      semester: 1,
      kode: 'MK105',
      mata_kuliah: 'Bahasa Inggris',
      sks: 4,
      nilai_huruf: 'B',
      status: 'Final',
    },

    // Semester 2: 20 SKS, 75 poin
    {
      id: 's2-1',
      semester: 2,
      kode: 'MK201',
      mata_kuliah: 'Algoritma & Struktur Data',
      sks: 4,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's2-2',
      semester: 2,
      kode: 'MK202',
      mata_kuliah: 'Aljabar Linear',
      sks: 3,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's2-3',
      semester: 2,
      kode: 'MK203',
      mata_kuliah: 'Organisasi Komputer',
      sks: 3,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's2-4',
      semester: 2,
      kode: 'MK204',
      mata_kuliah: 'Basis Data',
      sks: 4,
      nilai_huruf: 'AB',
      status: 'Final',
    },
    {
      id: 's2-5',
      semester: 2,
      kode: 'MK205',
      mata_kuliah: 'Statistika',
      sks: 3,
      nilai_huruf: 'AB',
      status: 'Final',
    },
    {
      id: 's2-6',
      semester: 2,
      kode: 'MK206',
      mata_kuliah: 'Kewarganegaraan',
      sks: 3,
      nilai_huruf: 'AB',
      status: 'Final',
    },

    // Semester 3: 17 SKS Final (64 poin) + 3 matkul Proses (3 SKS null, 2 SKS E, 2 SKS D -> 2 poin)
    {
      id: 's3-1',
      semester: 3,
      kode: 'MK301',
      mata_kuliah: 'Sistem Operasi',
      sks: 4,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's3-2',
      semester: 3,
      kode: 'MK302',
      mata_kuliah: 'Jaringan Komputer',
      sks: 3,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's3-3',
      semester: 3,
      kode: 'MK303',
      mata_kuliah: 'Rekayasa Perangkat Lunak',
      sks: 3,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's3-4',
      semester: 3,
      kode: 'MK304',
      mata_kuliah: 'Pemrograman Berorientasi Objek',
      sks: 3,
      nilai_huruf: 'A',
      status: 'Final',
    },
    {
      id: 's3-5',
      semester: 3,
      kode: 'MK305',
      mata_kuliah: 'Interaksi Manusia & Komputer',
      sks: 4,
      nilai_huruf: 'B',
      status: 'Final',
    },
    // 3 matkul berstatus Proses:
    {
      id: 's3-proses-null',
      semester: 3,
      kode: 'MK306',
      mata_kuliah: 'Metode Numerik',
      sks: 3,
      nilai_huruf: null,
      status: 'Proses',
    },
    {
      id: 's3-proses-e',
      semester: 3,
      kode: 'MK307',
      mata_kuliah: 'Teori Bahasa & Otomata',
      sks: 2,
      nilai_huruf: 'E',
      status: 'Proses',
    },
    {
      id: 's3-proses-d',
      semester: 3,
      kode: 'MK308',
      mata_kuliah: 'Kewirausahaan',
      sks: 2,
      nilai_huruf: 'D',
      status: 'Proses',
    },
  ];
}

describe('SIAP UNDIP Academic Calculator', () => {
  it('Kasus 1 (Mode SIAP UNDIP): menghitung IPS Sem 1-3, SKS Kumulatif 59, dan IPK 3.61 dengan akurat', () => {
    const courses = buildVerificationCourses();
    const summary = calculateAcademicSummary(courses, 3.51, {
      siapUndipMode: true,
      onlyFinal: false,
    });

    const sem1 = summary.semesters[0];
    const sem2 = summary.semesters[1];
    const sem3 = summary.semesters[2];

    expect(sem1.sksDiambil).toBe(20);
    expect(sem1.poinSemester).toBe(72);
    expect(round2(sem1.ips!)).toBe(3.6);

    expect(sem2.sksDiambil).toBe(20);
    expect(sem2.poinSemester).toBe(75);
    expect(round2(sem2.ips!)).toBe(3.75);

    expect(sem3.sksDiambil).toBe(24);
    expect(sem3.poinSemester).toBe(66);
    expect(round2(sem3.ips!)).toBe(2.75);

    expect(summary.totalSksDiambil).toBe(64);
    expect(summary.totalSksMasukIpk).toBe(59);
    expect(summary.totalPoinKumulatif).toBe(213);
    expect(round2(summary.ipkKumulatif)).toBe(3.61);

    // Semester tanpa matkul tidak boleh menarik garis turun ke 0 (harus null)
    expect(summary.semesters[3].ips).toBeNull();
    expect(summary.semesters[3].ipkKumulatif).toBeNull();
  });

  it('Kasus 2 (Toggle Hanya Status Final = ON): mengecualikan 3 matkul Proses -> 57 SKS, 211 poin, IPK 3.70', () => {
    const courses = buildVerificationCourses();
    const summary = calculateAcademicSummary(courses, 3.51, {
      siapUndipMode: true,
      onlyFinal: true,
    });

    expect(summary.totalSksMasukIpk).toBe(57);
    expect(summary.totalPoinKumulatif).toBe(211);
    expect(round2(summary.ipkKumulatif)).toBe(3.7);
  });

  it('Kasus 3 (Simulasi): mengubah 3 matkul Proses menjadi B (2 SKS), A (2 SKS), dan A (3 SKS) -> IPS Sem 3 = 3.75 dan IPK = 3.70 (64 SKS)', () => {
    const courses = buildVerificationCourses();
    const simulated = applySimulationOverrides(courses, {
      's3-proses-d': 'B',
      's3-proses-e': 'A',
      's3-proses-null': 'A',
    });

    const summary = calculateAcademicSummary(simulated, 3.51, {
      siapUndipMode: true,
      onlyFinal: false,
    });

    const sem3 = summary.semesters[2];
    expect(sem3.sksDiambil).toBe(24);
    expect(sem3.poinSemester).toBe(90);
    expect(round2(sem3.ips!)).toBe(3.75);

    expect(summary.totalSksMasukIpk).toBe(64);
    expect(summary.totalPoinKumulatif).toBe(237);
    expect(round2(summary.ipkKumulatif)).toBe(3.7);
  });

  it('Mode SIAP UNDIP = OFF: nilai E ikut masuk ke pembagi SKS Kumulatif', () => {
    const courses = buildVerificationCourses();
    const summary = calculateAcademicSummary(courses, 3.51, {
      siapUndipMode: false,
      onlyFinal: false,
    });

    // 59 + 2 SKS dari nilai E = 61 SKS (3 SKS kosong tetap tidak masuk karena belum bernilai)
    expect(summary.totalSksMasukIpk).toBe(61);
    expect(round2(summary.ipkKumulatif)).toBe(round2(213 / 61));
  });
});
