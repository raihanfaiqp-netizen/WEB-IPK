import type { GradeLetter } from '../types/academic';

export const GRADE_LETTERS: readonly GradeLetter[] = [
  'A',
  'AB',
  'B',
  'BC',
  'C',
  'D',
  'E',
] as const;

export const GRADE_WEIGHTS: Record<GradeLetter, number> = {
  A: 4.0,
  AB: 3.5,
  B: 3.0,
  BC: 2.5,
  C: 2.0,
  D: 1.0,
  E: 0.0,
};

export const GRADE_SCALE_TABLE: ReadonlyArray<{
  grade: GradeLetter;
  bobot: number;
  keterangan: string;
}> = [
  { grade: 'A', bobot: 4.0, keterangan: 'Sangat Baik' },
  { grade: 'AB', bobot: 3.5, keterangan: 'Lebih dari Baik' },
  { grade: 'B', bobot: 3.0, keterangan: 'Baik' },
  { grade: 'BC', bobot: 2.5, keterangan: 'Lebih dari Cukup' },
  { grade: 'C', bobot: 2.0, keterangan: 'Cukup' },
  { grade: 'D', bobot: 1.0, keterangan: 'Kurang' },
  { grade: 'E', bobot: 0.0, keterangan: 'Tidak Lulus' },
];

export function isValidGradeLetter(value: unknown): value is GradeLetter {
  return typeof value === 'string' && value in GRADE_WEIGHTS;
}

export function getGradeWeight(grade: GradeLetter | null | undefined): number {
  if (!grade) return 0;
  return GRADE_WEIGHTS[grade] ?? 0;
}
