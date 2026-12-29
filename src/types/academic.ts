export type GradeLetter = 'A' | 'AB' | 'B' | 'BC' | 'C' | 'D' | 'E';

export type CourseStatus = 'Final' | 'Proses';

export interface Profile {
  user_id: string;
  nama: string;
  nim: string;
  prodi: string;
  universitas: string;
  target_ipk: number;
  updated_at?: string;
}

export type ProfileUpdateInput = Omit<Profile, 'user_id' | 'updated_at'>;

export interface Course {
  id: string;
  user_id?: string;
  semester: number; // 1..8
  kode: string;
  mata_kuliah: string;
  sks: number; // 1..12
  nilai_huruf: GradeLetter | null;
  status: CourseStatus;
  created_at?: string;
  updated_at?: string;
}

export type CourseCreateInput = Omit<Course, 'id' | 'user_id' | 'created_at' | 'updated_at'>;

export type CourseUpdateInput = Partial<CourseCreateInput>;

export interface CalculationOptions {
  /**
   * Mode SIAP UNDIP (Default: true).
   * - true: SKS Kumulatif hanya menghitung mata kuliah dengan nilai_huruf !== null DAN nilai_huruf !== 'E'.
   * - false: Semua mata kuliah yang sudah bernilai (termasuk 'E') masuk ke pembagi SKS Kumulatif.
   */
  siapUndipMode: boolean;
  /**
   * Hanya Hitung Status Final (Default: false).
   * - true: Mengecualikan semua mata kuliah berstatus 'Proses' dari perhitungan IPS & IPK.
   * - false: Menghitung semua mata kuliah ('Final' dan 'Proses').
   */
  onlyFinal: boolean;
}

export interface SemesterSummary {
  semester: number;
  courseCount: number;
  sksDiambil: number;
  sksMasukIpk: number;
  poinSemester: number;
  ips: number | null;
  sksKumulatif: number;
  poinKumulatif: number;
  ipkKumulatif: number | null;
}

export interface GradeDistributionItem {
  grade: GradeLetter;
  bobot: number;
  count: number;
  sks: number;
}

export interface AcademicSummary {
  ipkKumulatif: number;
  totalSksMasukIpk: number;
  totalSksDiambil: number;
  totalPoinKumulatif: number;
  ipsTertinggi: number | null;
  semesterIpsTertinggi: number | null;
  selisihTarget: number;
  semesters: SemesterSummary[];
  gradeDistribution: GradeDistributionItem[];
}

export interface BackupPayload {
  version: string;
  exportedAt: string;
  profile?: Partial<ProfileUpdateInput>;
  courses: CourseCreateInput[];
}
