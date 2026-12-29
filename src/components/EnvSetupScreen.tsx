import { Database, FileCode2, GraduationCap, KeyRound, Terminal } from 'lucide-react';

export function EnvSetupScreen() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#1E3A8A] px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Tracker &amp; Simulator IPK — SIAP UNDIP
              </h1>
              <p className="text-sm text-blue-100 mt-0.5">
                Konfigurasi koneksi Supabase diperlukan sebelum aplikasi digunakan
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            <strong>File <code>.env</code> belum dikonfigurasi.</strong> Pastikan variabel{' '}
            <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> sudah
            diisi agar fitur autentikasi multi-user dan database Supabase aktif.
          </div>

          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0 font-bold text-sm">
                1
              </div>
              <div className="flex-1 text-sm text-slate-700">
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-[#1E3A8A]" />
                  Siapkan Database di Supabase
                </p>
                <p className="mt-1">
                  Buka Supabase Dashboard &rarr; <strong>SQL Editor</strong>, lalu jalankan seluruh
                  isi file <code className="px-1.5 py-0.5 bg-slate-100 rounded">supabase/schema.sql</code>{' '}
                  untuk membuat tabel <code>public.profiles</code>, <code>public.courses</code>,
                  serta kebijakan RLS.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0 font-bold text-sm">
                2
              </div>
              <div className="flex-1 text-sm text-slate-700">
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#1E3A8A]" />
                  Salin kredensial ke file <code>.env</code>
                </p>
                <p className="mt-1">
                  Duplikasi <code className="px-1.5 py-0.5 bg-slate-100 rounded">.env.example</code>{' '}
                  menjadi <code className="px-1.5 py-0.5 bg-slate-100 rounded">.env</code> di root
                  proyek, lalu isi kredensial dari <strong>Project Settings &rarr; API</strong>:
                </p>
                <pre className="mt-2.5 p-3.5 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto leading-relaxed">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOi...`}
                </pre>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0 font-bold text-sm">
                3
              </div>
              <div className="flex-1 text-sm text-slate-700">
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-[#1E3A8A]" />
                  Restart server pengembangan (atau redeploy di Vercel)
                </p>
                <p className="mt-1">
                  Jalankan ulang <code className="px-1.5 py-0.5 bg-slate-100 rounded">npm run dev</code>{' '}
                  atau tambahkan kedua environment variable tersebut di Vercel Project Settings.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4" />
              Multi-User Ready • Row Level Security Enabled
            </span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3.5 py-1.5 rounded-lg bg-[#1E3A8A] text-white font-medium hover:bg-blue-900 transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
