import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Download,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Table2,
  Upload,
  UserPen,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CoursesTab, type SyncState } from './components/CoursesTab';
import { DashboardTab } from './components/DashboardTab';
import { EnvSetupScreen } from './components/EnvSetupScreen';
import { ProfileModal } from './components/ProfileModal';
import {
  DEFAULT_CALCULATION_OPTIONS,
  applySimulationOverrides,
  calculateAcademicSummary,
} from './core/calculator';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { SupabaseRepository } from './repositories/SupabaseRepository';
import { exportAcademicWorkbook } from './services/excelExporter';
import { downloadJsonBackup, parseAndValidateBackupJson } from './services/jsonBackup';
import type {
  CalculationOptions,
  Course,
  CourseUpdateInput,
  GradeLetter,
  Profile,
  ProfileUpdateInput,
} from './types/academic';

type ActiveTab = 'dashboard' | 'courses';

export default function App() {
  if (!isSupabaseConfigured || !supabase) {
    return <EnvSetupScreen />;
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const repo = useMemo(() => new SupabaseRepository(supabase!), []);

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [options, setOptions] = useState<CalculationOptions>(DEFAULT_CALCULATION_OPTIONS);

  // What-If Simulation state (temporary overrides not yet persisted)
  const [simulationOverrides, setSimulationOverrides] = useState<
    Record<string, GradeLetter | null>
  >({});
  const [committingSimulation, setCommittingSimulation] = useState(false);

  // UI & Sync feedback
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [exportingExcel, setExportingExcel] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const updateTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingPatchesRef = useRef<Record<string, CourseUpdateInput>>({});

  function showToast(type: 'success' | 'error', text: string) {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }

  // Listen to Supabase Auth session
  useEffect(() => {
    let mounted = true;

    supabase!.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase!.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setCourses([]);
        setSimulationOverrides({});
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load user's profile and courses whenever session user changes
  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;

    async function loadUserData() {
      setDataLoading(true);
      try {
        const defaultName =
          (session!.user.user_metadata?.nama as string | undefined) ?? '';
        const [loadedProfile, loadedCourses] = await Promise.all([
          repo.getOrCreateProfile(session!.user.id, defaultName),
          repo.listCourses(session!.user.id),
        ]);
        if (cancelled) return;
        setProfile(loadedProfile);
        setCourses(loadedCourses);
      } catch (err) {
        if (!cancelled) {
          showToast(
            'error',
            err instanceof Error ? err.message : 'Gagal memuat data dari Supabase.'
          );
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    loadUserData();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, repo]);

  // Derived summaries (base & simulated)
  const targetIpk = profile?.target_ipk ?? 3.51;

  const baseSummary = useMemo(
    () => calculateAcademicSummary(courses, targetIpk, options),
    [courses, targetIpk, options]
  );

  const simulatedCourses = useMemo(
    () => applySimulationOverrides(courses, simulationOverrides),
    [courses, simulationOverrides]
  );

  const simulatedSummary = useMemo(
    () => calculateAcademicSummary(simulatedCourses, targetIpk, options),
    [simulatedCourses, targetIpk, options]
  );

  const hasActiveSimulation = Object.keys(simulationOverrides).length > 0;
  const prosesCount = useMemo(
    () => courses.filter((c) => c.status === 'Proses' || c.nilai_huruf === null).length,
    [courses]
  );

  // Handlers
  async function handleLogout() {
    await supabase!.auth.signOut();
  }

  async function handleSaveProfile(input: ProfileUpdateInput) {
    if (!session?.user) return;
    const updated = await repo.updateProfile(session.user.id, input);
    setProfile(updated);
    showToast('success', 'Profil mahasiswa berhasil diperbarui.');
  }

  async function handleAddCourse(defaultSemester = 1) {
    if (!session?.user) return;
    setSyncState('saving');
    setSyncError(null);
    try {
      const created = await repo.createCourse(session.user.id, {
        semester: defaultSemester,
        kode: '',
        mata_kuliah: 'Mata Kuliah Baru',
        sks: 3,
        nilai_huruf: null,
        status: 'Proses',
      });
      setCourses((prev) => [...prev, created]);
      setSyncState('saved');
    } catch (err) {
      setSyncState('error');
      const msg = err instanceof Error ? err.message : 'Gagal menambah mata kuliah.';
      setSyncError(msg);
      showToast('error', msg);
    }
  }

  // Optimistic update with debounce per course row for text typing smoothness
  function handleUpdateCourse(courseId: string, patch: CourseUpdateInput) {
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, ...patch } : c))
    );

    pendingPatchesRef.current[courseId] = {
      ...(pendingPatchesRef.current[courseId] ?? {}),
      ...patch,
    };

    if (updateTimersRef.current[courseId]) {
      clearTimeout(updateTimersRef.current[courseId]);
    }

    setSyncState('saving');
    setSyncError(null);

    updateTimersRef.current[courseId] = setTimeout(async () => {
      const patchToSend = pendingPatchesRef.current[courseId];
      delete pendingPatchesRef.current[courseId];
      delete updateTimersRef.current[courseId];
      if (!patchToSend) return;

      try {
        const updated = await repo.updateCourse(courseId, patchToSend);
        setCourses((prev) =>
          prev.map((c) => (c.id === courseId ? { ...c, ...updated } : c))
        );
        setSyncState('saved');
      } catch (err) {
        setSyncState('error');
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan perubahan.';
        setSyncError(msg);
      }
    }, 450);
  }

  async function handleDeleteCourse(courseId: string) {
    const previous = courses;
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
    setSimulationOverrides((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, courseId)) return prev;
      const next = { ...prev };
      delete next[courseId];
      return next;
    });

    setSyncState('saving');
    setSyncError(null);
    try {
      await repo.deleteCourse(courseId);
      setSyncState('saved');
    } catch (err) {
      // Rollback on failure
      setCourses(previous);
      setSyncState('error');
      const msg = err instanceof Error ? err.message : 'Gagal menghapus mata kuliah.';
      setSyncError(msg);
      showToast('error', msg);
    }
  }

  function handleChangeOverride(courseId: string, grade: GradeLetter | null) {
    const original = courses.find((c) => c.id === courseId);
    setSimulationOverrides((prev) => {
      if (original && original.nilai_huruf === grade) {
        const next = { ...prev };
        delete next[courseId];
        return next;
      }
      return { ...prev, [courseId]: grade };
    });
  }

  async function handleCommitSimulation() {
    const entries = Object.entries(simulationOverrides);
    if (entries.length === 0) return;

    setCommittingSimulation(true);
    setSyncState('saving');
    try {
      const updatedRows = await repo.updateCoursesBulk(
        entries.map(([id, nilai_huruf]) => ({
          id,
          input: { nilai_huruf },
        }))
      );
      const mapById = new Map(updatedRows.map((row) => [row.id, row]));
      setCourses((prev) => prev.map((c) => mapById.get(c.id) ?? c));
      setSimulationOverrides({});
      setSyncState('saved');
      showToast(
        'success',
        `${updatedRows.length} perubahan nilai simulasi berhasil disimpan ke database.`
      );
    } catch (err) {
      setSyncState('error');
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan hasil simulasi.'
      );
    } finally {
      setCommittingSimulation(false);
    }
  }

  async function handleExportExcel() {
    setExportingExcel(true);
    try {
      await exportAcademicWorkbook(simulatedCourses, profile, options);
      showToast('success', 'File Excel (.xlsx) dengan formula aktif berhasil diunduh.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal mengekspor file Excel.'
      );
    } finally {
      setExportingExcel(false);
    }
  }

  function handleExportJson() {
    downloadJsonBackup(courses, profile);
    showToast('success', 'Backup JSON berhasil diunduh.');
  }

  async function handleImportJsonFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !session?.user) return;

    try {
      const rawText = await file.text();
      const parsed = parseAndValidateBackupJson(rawText);

      setSyncState('saving');
      const inserted = await repo.createCoursesBulk(session.user.id, parsed.courses);
      setCourses((prev) => [...prev, ...inserted]);
      setSyncState('saved');

      const warnSuffix =
        parsed.warnings.length > 0
          ? ` (${parsed.warnings.length} baris dilewati/disesuaikan)`
          : '';
      showToast(
        'success',
        `Berhasil mengimpor ${inserted.length} mata kuliah dari JSON${warnSuffix}.`
      );
    } catch (err) {
      setSyncState('error');
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal mengimpor file JSON.'
      );
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-8 h-8 animate-spin text-[#1E3A8A]" />
          <p className="text-sm font-medium">Memeriksa sesi akun...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Hidden JSON File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportJsonFile}
        className="hidden"
      />

      {/* Top Academic Header */}
      <header className="bg-[#1E3A8A] text-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            {/* Brand + Student Info */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-white/15 rounded-xl shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                  Tracker &amp; Simulator IPK — SIAP UNDIP
                </h1>
                <p className="text-xs text-blue-100 truncate">
                  {profile?.nama ? profile.nama : session.user.email}
                  {profile?.nim ? ` • ${profile.nim}` : ''}
                  {profile?.prodi ? ` • ${profile.prodi}` : ''}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={exportingExcel}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                {exportingExcel ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                )}
                Export Excel
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON
              </button>

              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <UserPen className="w-3.5 h-3.5" />
                Edit Profil
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl bg-red-500/85 hover:bg-red-500 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-3.5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'dashboard'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard &amp; Grafik
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('courses')}
            className={`px-4 py-3.5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'courses'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Table2 className="w-4 h-4" />
            Input &amp; Simulasi Nilai Matkul
            {prosesCount > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {prosesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            className={`px-4 py-3 rounded-xl text-sm font-medium border ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {dataLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#1E3A8A]" />
            <p className="text-sm font-medium">Memuat data akademik Anda...</p>
          </div>
        ) : activeTab === 'dashboard' ? (
          <DashboardTab
            summary={simulatedSummary}
            targetIpk={targetIpk}
            options={options}
            onChangeOptions={setOptions}
            hasActiveSimulation={hasActiveSimulation}
          />
        ) : (
          <CoursesTab
            courses={courses}
            syncState={syncState}
            syncError={syncError}
            onAddCourse={handleAddCourse}
            onUpdateCourse={handleUpdateCourse}
            onDeleteCourse={handleDeleteCourse}
            onTriggerImportJson={() => fileInputRef.current?.click()}
            overrides={simulationOverrides}
            onChangeOverride={handleChangeOverride}
            onResetSimulation={() => setSimulationOverrides({})}
            onCommitSimulation={handleCommitSimulation}
            committingSimulation={committingSimulation}
            baseSummary={baseSummary}
            simulatedSummary={simulatedSummary}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Tracker &amp; Simulator IPK — SIAP UNDIP • {profile?.universitas || 'Universitas Diponegoro'}
      </footer>

      {/* Profile Modal */}
      {profileModalOpen && profile && (
        <ProfileModal
          profile={profile}
          onClose={() => setProfileModalOpen(false)}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
