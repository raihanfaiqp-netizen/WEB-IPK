import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  AlertCircle,
  BookPlus,
} from 'lucide-react';
import { SEMESTERS, calculateCoursePoints } from '../core/calculator';
import { GRADE_LETTERS, getGradeWeight } from '../core/gradeScale';
import type {
  AcademicSummary,
  Course,
  CourseStatus,
  CourseUpdateInput,
  GradeLetter,
} from '../types/academic';
import { WhatIfSimulator } from './WhatIfSimulator';

export type SyncState = 'idle' | 'saving' | 'saved' | 'error';

interface CoursesTabProps {
  courses: Course[];
  syncState: SyncState;
  syncError: string | null;
  onAddCourse: (defaultSemester?: number) => Promise<void>;
  onUpdateCourse: (courseId: string, patch: CourseUpdateInput) => void;
  onDeleteCourse: (courseId: string) => void;
  onTriggerImportJson: () => void;
  overrides: Record<string, GradeLetter | null>;
  onChangeOverride: (courseId: string, grade: GradeLetter | null) => void;
  onResetSimulation: () => void;
  onCommitSimulation: () => Promise<void>;
  committingSimulation: boolean;
  baseSummary: AcademicSummary;
  simulatedSummary: AcademicSummary;
}

export function CoursesTab({
  courses,
  syncState,
  syncError,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onTriggerImportJson,
  overrides,
  onChangeOverride,
  onResetSimulation,
  onCommitSimulation,
  committingSimulation,
  baseSummary,
  simulatedSummary,
}: CoursesTabProps) {
  const [semesterFilter, setSemesterFilter] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [adding, setAdding] = useState(false);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (semesterFilter !== 'ALL' && c.semester !== semesterFilter) return false;
      if (!q) return true;
      return (
        c.mata_kuliah.toLowerCase().includes(q) ||
        c.kode.toLowerCase().includes(q) ||
        `semester ${c.semester}`.includes(q)
      );
    });
  }, [courses, semesterFilter, searchQuery]);

  async function handleAddClick() {
    setAdding(true);
    try {
      await onAddCourse(semesterFilter === 'ALL' ? 1 : semesterFilter);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* What-If Simulator */}
      <WhatIfSimulator
        courses={courses}
        overrides={overrides}
        onChangeOverride={onChangeOverride}
        onReset={onResetSimulation}
        onCommit={onCommitSimulation}
        committing={committingSimulation}
        baseSummary={baseSummary}
        simulatedSummary={simulatedSummary}
      />

      {/* Empty State */}
      {courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-[#1E3A8A] mb-4">
            <BookPlus className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Belum Ada Mata Kuliah</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1.5">
            Mulai pantau IPS &amp; IPK Anda sesuai standar SIAP UNDIP dengan menambahkan mata
            kuliah pertama atau mengimpor cadangan JSON.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={adding}
              onClick={handleAddClick}
              className="px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition-colors"
            >
              {adding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Tambah Matkul Pertama
            </button>
            <button
              type="button"
              onClick={onTriggerImportJson}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Import dari JSON
            </button>
          </div>
        </div>
      ) : (
        /* Spreadsheet CRUD Table */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={adding}
                onClick={handleAddClick}
                className="px-3.5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Tambah Mata Kuliah
              </button>

              {/* Filter Semester */}
              <div className="relative flex items-center">
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  value={semesterFilter}
                  onChange={(e) =>
                    setSemesterFilter(
                      e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                    )
                  }
                  aria-label="Filter Semester"
                  className="pl-8 pr-7 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                >
                  <option value="ALL">Semua Semester ({courses.length})</option>
                  {SEMESTERS.map((s) => {
                    const count = courses.filter((c) => c.semester === s).length;
                    return (
                      <option key={s} value={s}>
                        Semester {s} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Search */}
              <div className="relative flex-1 min-w-[200px] sm:flex-initial sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode / nama matkul..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            {/* Sync Indicator */}
            <div className="flex items-center gap-2 text-xs font-medium">
              {syncState === 'saving' && (
                <span className="inline-flex items-center gap-1.5 text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menyimpan ke cloud...
                </span>
              )}
              {syncState === 'saved' && (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tersimpan
                </span>
              )}
              {syncState === 'error' && (
                <span
                  title={syncError ?? 'Gagal sinkronisasi'}
                  className="inline-flex items-center gap-1.5 text-red-700 bg-red-50 px-2.5 py-1 rounded-full"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  {syncError ?? 'Gagal menyimpan'}
                </span>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 font-semibold w-24">Semester</th>
                  <th className="px-3 py-3 font-semibold w-32">Kode</th>
                  <th className="px-3 py-3 font-semibold min-w-[220px]">Mata Kuliah</th>
                  <th className="px-3 py-3 font-semibold w-20 text-center">SKS</th>
                  <th className="px-3 py-3 font-semibold w-28 text-center">Nilai Huruf</th>
                  <th className="px-3 py-3 font-semibold w-20 text-right">Bobot</th>
                  <th className="px-3 py-3 font-semibold w-28 text-right">SKS × Bobot</th>
                  <th className="px-3 py-3 font-semibold w-28 text-center">Status</th>
                  <th className="px-3 py-3 font-semibold w-14 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-sm text-slate-500">
                      Tidak ada mata kuliah yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((course) => {
                    const isProses = course.status === 'Proses';
                    const bobot = getGradeWeight(course.nilai_huruf);
                    const poin = calculateCoursePoints(course);

                    return (
                      <tr
                        key={course.id}
                        className={
                          isProses
                            ? 'bg-amber-50/90 hover:bg-amber-100/70 transition-colors'
                            : 'bg-white hover:bg-slate-50/80 transition-colors'
                        }
                      >
                        {/* Semester */}
                        <td className="px-2.5 py-2">
                          <select
                            value={course.semester}
                            onChange={(e) =>
                              onUpdateCourse(course.id, {
                                semester: Number(e.target.value),
                              })
                            }
                            aria-label="Semester"
                            className="w-full rounded-lg border border-slate-200 bg-white/90 px-2 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1E3A8A]"
                          >
                            {SEMESTERS.map((s) => (
                              <option key={s} value={s}>
                                Sem {s}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Kode */}
                        <td className="px-2.5 py-2">
                          <input
                            type="text"
                            value={course.kode}
                            onChange={(e) =>
                              onUpdateCourse(course.id, { kode: e.target.value })
                            }
                            placeholder="IF101"
                            className="w-full rounded-lg border border-transparent hover:border-slate-200 focus:border-[#1E3A8A] bg-transparent focus:bg-white px-2 py-1.5 text-xs font-mono text-slate-800 focus:outline-none"
                          />
                        </td>

                        {/* Mata Kuliah */}
                        <td className="px-2.5 py-2">
                          <input
                            type="text"
                            value={course.mata_kuliah}
                            onChange={(e) =>
                              onUpdateCourse(course.id, { mata_kuliah: e.target.value })
                            }
                            placeholder="Nama mata kuliah"
                            className="w-full rounded-lg border border-transparent hover:border-slate-200 focus:border-[#1E3A8A] bg-transparent focus:bg-white px-2 py-1.5 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none"
                          />
                        </td>

                        {/* SKS */}
                        <td className="px-2.5 py-2">
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={course.sks}
                            onChange={(e) => {
                              const val = Math.max(1, Math.min(12, Number(e.target.value) || 1));
                              onUpdateCourse(course.id, { sks: val });
                            }}
                            aria-label="SKS"
                            className="w-full text-center rounded-lg border border-slate-200 bg-white/90 px-1.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#1E3A8A] tabular-nums"
                          />
                        </td>

                        {/* Nilai Huruf */}
                        <td className="px-2.5 py-2">
                          <select
                            value={course.nilai_huruf ?? ''}
                            onChange={(e) => {
                              const v = e.target.value;
                              onUpdateCourse(course.id, {
                                nilai_huruf: v === '' ? null : (v as GradeLetter),
                              });
                            }}
                            aria-label="Nilai Huruf"
                            className="w-full rounded-lg border border-slate-200 bg-white/90 px-2 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
                          >
                            <option value="">Kosong</option>
                            {GRADE_LETTERS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Bobot (otomatis) */}
                        <td className="px-3 py-2 text-right text-xs font-medium text-slate-600 tabular-nums">
                          {course.nilai_huruf ? bobot.toFixed(1) : '0.0'}
                        </td>

                        {/* SKS x Bobot (otomatis) */}
                        <td className="px-3 py-2 text-right text-xs font-bold text-slate-900 tabular-nums">
                          {poin.toFixed(2)}
                        </td>

                        {/* Status */}
                        <td className="px-2.5 py-2">
                          <select
                            value={course.status}
                            onChange={(e) =>
                              onUpdateCourse(course.id, {
                                status: e.target.value as CourseStatus,
                              })
                            }
                            aria-label="Status"
                            className={`w-full rounded-lg border px-2 py-1.5 text-xs font-semibold focus:outline-none ${
                              isProses
                                ? 'border-amber-300 bg-amber-100/80 text-amber-900'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            <option value="Final">Final</option>
                            <option value="Proses">Proses</option>
                          </select>
                        </td>

                        {/* Delete */}
                        <td className="px-2.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => onDeleteCourse(course.id)}
                            title="Hapus mata kuliah"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
