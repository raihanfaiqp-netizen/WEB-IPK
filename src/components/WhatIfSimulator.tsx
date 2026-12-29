import { FlaskConical, Loader2, RotateCcw, Save, Sparkles } from 'lucide-react';
import { GRADE_LETTERS, getGradeWeight } from '../core/gradeScale';
import type { AcademicSummary, Course, GradeLetter } from '../types/academic';

interface WhatIfSimulatorProps {
  courses: Course[];
  overrides: Record<string, GradeLetter | null>;
  onChangeOverride: (courseId: string, grade: GradeLetter | null) => void;
  onReset: () => void;
  onCommit: () => Promise<void>;
  committing: boolean;
  baseSummary: AcademicSummary;
  simulatedSummary: AcademicSummary;
}

export function WhatIfSimulator({
  courses,
  overrides,
  onChangeOverride,
  onReset,
  onCommit,
  committing,
  baseSummary,
  simulatedSummary,
}: WhatIfSimulatorProps) {
  const targetCourses = courses.filter(
    (c) => c.status === 'Proses' || c.nilai_huruf === null
  );

  const overrideCount = Object.keys(overrides).length;
  const ipkDelta = simulatedSummary.ipkKumulatif - baseSummary.ipkKumulatif;

  if (targetCourses.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-[#1E3A8A] shrink-0">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Panel Simulasi Cepat (What-If Simulator)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Semua mata kuliah Anda saat ini sudah berstatus <strong>Final</strong> dan
              memiliki nilai. Ubah status matkul menjadi <strong>Proses</strong> atau tambahkan
              matkul baru tanpa nilai untuk mencoba simulasi What-If.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Semesters that contain target courses
  const affectedSemesters = Array.from(
    new Set(targetCourses.map((c) => c.semester))
  ).sort((a, b) => a - b);

  return (
    <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm overflow-hidden">
      <div className="px-5 py-4 bg-amber-50/80 border-b border-amber-200/70 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Panel Simulasi Cepat (What-If Simulator)
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900">
                {targetCourses.length} Matkul Proses / Kosong
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Ubah proyeksi nilai di bawah untuk melihat pratinjau IPS &amp; IPK secara real-time
              tanpa langsung menimpa database.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={overrideCount === 0 || committing}
            onClick={onReset}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-45 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Simulasi
          </button>
          <button
            type="button"
            disabled={overrideCount === 0 || committing}
            onClick={onCommit}
            className="px-3.5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-45 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm transition-colors"
          >
            {committing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Simpan Perubahan ke Database
            {overrideCount > 0 && ` (${overrideCount})`}
          </button>
        </div>
      </div>

      {/* Live Preview Strip */}
      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200/80 flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
        <div>
          <span className="text-slate-500">IPK Saat Ini:</span>{' '}
          <strong className="text-slate-800">{baseSummary.ipkKumulatif.toFixed(2)}</strong>
        </div>
        <div>
          <span className="text-slate-500">Proyeksi IPK:</span>{' '}
          <strong className="text-[#1E3A8A] text-sm">
            {simulatedSummary.ipkKumulatif.toFixed(2)}
          </strong>{' '}
          {overrideCount > 0 && (
            <span
              className={`font-semibold ${
                ipkDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              ({ipkDelta >= 0 ? '+' : ''}
              {ipkDelta.toFixed(2)})
            </span>
          )}
        </div>
        <div>
          <span className="text-slate-500">SKS Masuk IPK:</span>{' '}
          <strong className="text-slate-800">
            {baseSummary.totalSksMasukIpk} &rarr; {simulatedSummary.totalSksMasukIpk} SKS
          </strong>
        </div>
        {affectedSemesters.map((semNum) => {
          const baseSem = baseSummary.semesters.find((s) => s.semester === semNum);
          const simSem = simulatedSummary.semesters.find((s) => s.semester === semNum);
          return (
            <div key={semNum}>
              <span className="text-slate-500">IPS Sem {semNum}:</span>{' '}
              <strong className="text-slate-700">
                {baseSem?.ips !== null && baseSem?.ips !== undefined
                  ? baseSem.ips.toFixed(2)
                  : '—'}
              </strong>{' '}
              &rarr;{' '}
              <strong className="text-sky-700">
                {simSem?.ips !== null && simSem?.ips !== undefined
                  ? simSem.ips.toFixed(2)
                  : '—'}
              </strong>
            </div>
          );
        })}
      </div>

      {/* Course Simulation Cards */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {targetCourses.map((course) => {
          const hasOverride = Object.prototype.hasOwnProperty.call(overrides, course.id);
          const effectiveGrade = hasOverride ? overrides[course.id] : course.nilai_huruf;
          const weight = getGradeWeight(effectiveGrade);

          return (
            <div
              key={course.id}
              className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                hasOverride
                  ? 'bg-blue-50/70 border-blue-300'
                  : 'bg-amber-50/40 border-amber-200/80'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <span>Sem {course.semester}</span>
                  <span>•</span>
                  <span>{course.sks} SKS</span>
                  {course.kode && (
                    <>
                      <span>•</span>
                      <span className="truncate">{course.kode}</span>
                    </>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                  {course.mata_kuliah || '(Tanpa Nama)'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Asli: <strong>{course.nilai_huruf ?? 'Kosong'}</strong> • Poin simulasi:{' '}
                  <strong>{(course.sks * weight).toFixed(1)}</strong>
                </p>
              </div>

              <select
                value={effectiveGrade ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeOverride(course.id, val === '' ? null : (val as GradeLetter));
                }}
                aria-label={`Simulasi nilai ${course.mata_kuliah}`}
                className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              >
                <option value="">Kosong</option>
                {GRADE_LETTERS.map((g) => (
                  <option key={g} value={g}>
                    {g} ({getGradeWeight(g).toFixed(1)})
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
