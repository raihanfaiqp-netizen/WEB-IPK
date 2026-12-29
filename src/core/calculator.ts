import type {
  AcademicSummary,
  CalculationOptions,
  Course,
  GradeDistributionItem,
  GradeLetter,
  SemesterSummary,
} from '../types/academic';
import { GRADE_LETTERS, getGradeWeight } from './gradeScale';

export const DEFAULT_CALCULATION_OPTIONS: CalculationOptions = {
  siapUndipMode: true,
  onlyFinal: false,
};

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

/**
 * Menghitung poin satu mata kuliah: sks * bobot (0 jika nilai_huruf null/kosong).
 */
export function calculateCoursePoints(course: Pick<Course, 'sks' | 'nilai_huruf'>): number {
  if (!course.nilai_huruf) return 0;
  return course.sks * getGradeWeight(course.nilai_huruf);
}

/**
 * Menentukan apakah SKS mata kuliah ini masuk ke pembagi SKS Kumulatif (IPK).
 * - Mode SIAP UNDIP (ON): nilai_huruf !== null DAN nilai_huruf !== 'E'.
 * - Mode SIAP UNDIP (OFF): nilai_huruf !== null (termasuk 'E').
 */
export function isIncludedInCumulativeSks(
  course: Pick<Course, 'nilai_huruf'>,
  siapUndipMode: boolean
): boolean {
  if (course.nilai_huruf === null) return false;
  if (siapUndipMode) {
    return course.nilai_huruf !== 'E';
  }
  return true;
}

/**
 * Pembulatan angka ke 2 desimal untuk tampilan/evaluasi standar IPK/IPS.
 */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Menerapkan override nilai sementara (simulasi What-If) tanpa memutasi array asli.
 */
export function applySimulationOverrides(
  courses: Course[],
  overrides: Record<string, GradeLetter | null>
): Course[] {
  if (Object.keys(overrides).length === 0) return courses;
  return courses.map((course) => {
    if (Object.prototype.hasOwnProperty.call(overrides, course.id)) {
      return {
        ...course,
        nilai_huruf: overrides[course.id],
      };
    }
    return course;
  });
}

/**
 * Menghitung rekap IPS per semester (1-8), IPK kumulatif, KPI, dan distribusi nilai
 * sesuai standar resmi SIAP UNDIP.
 */
export function calculateAcademicSummary(
  courses: Course[],
  targetIpk = 3.51,
  options: CalculationOptions = DEFAULT_CALCULATION_OPTIONS
): AcademicSummary {
  const activeCourses = options.onlyFinal
    ? courses.filter((c) => c.status === 'Final')
    : courses;

  let runningSksKumulatif = 0;
  let runningPoinKumulatif = 0;
  let totalSksDiambil = 0;
  let ipsTertinggi: number | null = null;
  let semesterIpsTertinggi: number | null = null;

  const semesters: SemesterSummary[] = SEMESTERS.map((semester) => {
    const semCourses = activeCourses.filter((c) => c.semester === semester);
    const courseCount = semCourses.length;

    let sksDiambil = 0;
    let sksMasukIpk = 0;
    let poinSemester = 0;

    for (const course of semCourses) {
      sksDiambil += course.sks;
      poinSemester += calculateCoursePoints(course);
      if (isIncludedInCumulativeSks(course, options.siapUndipMode)) {
        sksMasukIpk += course.sks;
      }
    }

    totalSksDiambil += sksDiambil;
    runningSksKumulatif += sksMasukIpk;
    runningPoinKumulatif += poinSemester;

    const ips = sksDiambil > 0 ? poinSemester / sksDiambil : null;
    const ipkKumulatif =
      courseCount > 0 && runningSksKumulatif > 0
        ? runningPoinKumulatif / runningSksKumulatif
        : null;

    if (ips !== null && (ipsTertinggi === null || ips > ipsTertinggi)) {
      ipsTertinggi = ips;
      semesterIpsTertinggi = semester;
    }

    return {
      semester,
      courseCount,
      sksDiambil,
      sksMasukIpk,
      poinSemester,
      ips,
      sksKumulatif: runningSksKumulatif,
      poinKumulatif: runningPoinKumulatif,
      ipkKumulatif,
    };
  });

  const ipkKumulatif =
    runningSksKumulatif > 0 ? runningPoinKumulatif / runningSksKumulatif : 0;

  const gradeDistribution: GradeDistributionItem[] = GRADE_LETTERS.map((grade) => {
    const matching = activeCourses.filter((c) => c.nilai_huruf === grade);
    return {
      grade,
      bobot: getGradeWeight(grade),
      count: matching.length,
      sks: matching.reduce((sum, c) => sum + c.sks, 0),
    };
  });

  return {
    ipkKumulatif,
    totalSksMasukIpk: runningSksKumulatif,
    totalSksDiambil,
    totalPoinKumulatif: runningPoinKumulatif,
    ipsTertinggi,
    semesterIpsTertinggi,
    selisihTarget: ipkKumulatif - targetIpk,
    semesters,
    gradeDistribution,
  };
}
