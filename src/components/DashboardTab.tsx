import {
  Award,
  BarChart3,
  BookOpenCheck,
  Info,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AcademicSummary, CalculationOptions } from '../types/academic';

interface DashboardTabProps {
  summary: AcademicSummary;
  targetIpk: number;
  options: CalculationOptions;
  onChangeOptions: (next: CalculationOptions) => void;
  hasActiveSimulation: boolean;
}

const GRADE_BAR_COLORS: Record<string, string> = {
  A: '#1E3A8A',
  AB: '#2563EB',
  B: '#3B82F6',
  BC: '#0EA5E9',
  C: '#F59E0B',
  D: '#F97316',
  E: '#EF4444',
};

export function DashboardTab({
  summary,
  targetIpk,
  options,
  onChangeOptions,
  hasActiveSimulation,
}: DashboardTabProps) {
  const trendData = summary.semesters.map((s) => ({
    name: `Sem ${s.semester}`,
    IPS: s.ips !== null ? Number(s.ips.toFixed(2)) : null,
    IPK: s.ipkKumulatif !== null ? Number(s.ipkKumulatif.toFixed(2)) : null,
  }));

  const isTargetMet = summary.selisihTarget >= 0;

  return (
    <div className="space-y-6">
      {/* Simulation Banner */}
      {hasActiveSimulation && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-900 flex items-center gap-2.5">
          <Info className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>Mode Simulasi Aktif:</strong> Grafik dan angka KPI di bawah ini menampilkan
            pratinjau hasil simulasi sementara (belum disimpan ke database).
          </span>
        </div>
      )}

      {/* Calculation Setting Toggles */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Pengaturan Metode Perhitungan</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sesuaikan aturan pembagi SKS kumulatif dan filter status mata kuliah secara real-time.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-5">
            {/* Toggle 1: Mode SIAP UNDIP */}
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={options.siapUndipMode}
                onClick={() =>
                  onChangeOptions({ ...options, siapUndipMode: !options.siapUndipMode })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  options.siapUndipMode ? 'bg-[#1E3A8A]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    options.siapUndipMode ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <div>
                <span className="block text-xs font-semibold text-slate-800">
                  Mode SIAP UNDIP
                </span>
                <span className="block text-[11px] text-slate-500">
                  {options.siapUndipMode
                    ? 'Nilai E & kosong dikecualikan dari SKS IPK'
                    : 'Nilai E ikut masuk pembagi SKS IPK'}
                </span>
              </div>
            </label>

            {/* Toggle 2: Hanya Hitung Status Final */}
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={options.onlyFinal}
                onClick={() =>
                  onChangeOptions({ ...options, onlyFinal: !options.onlyFinal })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  options.onlyFinal ? 'bg-[#1E3A8A]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    options.onlyFinal ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <div>
                <span className="block text-xs font-semibold text-slate-800">
                  Hanya Hitung Status Final
                </span>
                <span className="block text-[11px] text-slate-500">
                  {options.onlyFinal
                    ? 'Matkul berstatus Proses disembunyikan'
                    : 'Semua status (Final & Proses) dihitung'}
                </span>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* 4 Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: IPK Kumulatif */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              IPK Kumulatif
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-[#1E3A8A]">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-[#1E3A8A] mt-3 tracking-tight">
            {summary.ipkKumulatif.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            Total Poin: <strong className="text-slate-700">{summary.totalPoinKumulatif.toFixed(2)}</strong>
          </p>
        </div>

        {/* KPI 2: Total SKS Kumulatif */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total SKS Kumulatif
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
              <BookOpenCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            {summary.totalSksMasukIpk}{' '}
            <span className="text-lg font-semibold text-slate-400">
              / {summary.totalSksDiambil} SKS
            </span>
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            SKS masuk IPK vs total SKS diambil
          </p>
        </div>

        {/* KPI 3: IPS Tertinggi */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              IPS Tertinggi
            </span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            {summary.ipsTertinggi !== null ? summary.ipsTertinggi.toFixed(2) : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {summary.semesterIpsTertinggi
              ? `Dicapai pada Semester ${summary.semesterIpsTertinggi}`
              : 'Belum ada data semester'}
          </p>
        </div>

        {/* KPI 4: Selisih Target IPK */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Selisih Target IPK
            </span>
            <div
              className={`p-2 rounded-xl ${
                isTargetMet
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-orange-50 text-orange-600'
              }`}
            >
              <Target className="w-5 h-5" />
            </div>
          </div>
          <p
            className={`text-3xl font-extrabold mt-3 tracking-tight ${
              isTargetMet ? 'text-emerald-600' : 'text-orange-600'
            }`}
          >
            {summary.selisihTarget >= 0 ? '+' : ''}
            {summary.selisihTarget.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            Target IPK: <strong className="text-slate-700">{targetIpk.toFixed(2)}</strong>
          </p>
        </div>
      </div>

      {/* 2 Interactive Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Line Chart: Tren IPS vs IPK Kumulatif */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Tren IPS vs IPK Kumulatif (Semester 1–8)
              </h3>
              <p className="text-xs text-slate-500">
                Semester tanpa mata kuliah dilewati otomatis agar tren tetap akurat
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-[#1E3A8A]" />
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) =>
                    typeof value === 'number' ? value.toFixed(2) : '—'
                  }
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="IPS"
                  name="IPS Semester"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0EA5E9' }}
                  activeDot={{ r: 6 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="IPK"
                  name="IPK Kumulatif"
                  stroke="#1E3A8A"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#1E3A8A' }}
                  activeDot={{ r: 6 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Distribusi Nilai Huruf */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Distribusi Nilai Huruf</h3>
              <p className="text-xs text-slate-500">Jumlah mata kuliah berdasarkan nilai huruf</p>
            </div>
            <BarChart3 className="w-4 h-4 text-[#1E3A8A]" />
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.gradeDistribution}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="grade" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, _name: unknown, item: { payload?: { sks?: number } }) => [
                    `${String(value)} MK (${item?.payload?.sks ?? 0} SKS)`,
                    'Jumlah',
                  ]}
                />
                <Bar dataKey="count" name="Jumlah Matkul" radius={[8, 8, 0, 0]}>
                  {summary.gradeDistribution.map((entry) => (
                    <Cell
                      key={entry.grade}
                      fill={GRADE_BAR_COLORS[entry.grade] ?? '#1E3A8A'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabel Rekap Semester 1–8 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Tabel Rekap Semester 1–8</h3>
            <p className="text-xs text-slate-500">
              Ringkasan SKS, Poin, IPS, dan IPK Kumulatif per semester
            </p>
          </div>
          <span className="text-xs font-medium text-[#1E3A8A] bg-blue-50 px-2.5 py-1 rounded-full w-fit">
            {options.siapUndipMode ? 'Standar SIAP UNDIP' : 'Mode Pembagi Umum'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Semester</th>
                <th className="px-4 py-3 font-semibold text-right">SKS Diambil</th>
                <th className="px-4 py-3 font-semibold text-right">SKS Masuk IPK</th>
                <th className="px-4 py-3 font-semibold text-right">Poin Semester</th>
                <th className="px-4 py-3 font-semibold text-right">IPS</th>
                <th className="px-4 py-3 font-semibold text-right">SKS Kumulatif</th>
                <th className="px-4 py-3 font-semibold text-right">Poin Kumulatif</th>
                <th className="px-4 py-3 font-semibold text-right">IPK Kumulatif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.semesters.map((sem) => {
                const isEmpty = sem.courseCount === 0;
                return (
                  <tr
                    key={sem.semester}
                    className={isEmpty ? 'text-slate-400 bg-slate-50/40' : 'hover:bg-slate-50'}
                  >
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      Semester {sem.semester}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{sem.sksDiambil}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{sem.sksMasukIpk}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {sem.poinSemester.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {sem.ips !== null ? sem.ips.toFixed(2) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {isEmpty ? '—' : sem.sksKumulatif}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {isEmpty ? '—' : sem.poinKumulatif.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#1E3A8A] tabular-nums">
                      {sem.ipkKumulatif !== null ? sem.ipkKumulatif.toFixed(2) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
