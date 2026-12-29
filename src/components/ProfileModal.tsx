import { useState, type FormEvent } from 'react';
import { Loader2, Save, UserCircle2, X } from 'lucide-react';
import type { Profile, ProfileUpdateInput } from '../types/academic';

interface ProfileModalProps {
  profile: Profile;
  onClose: () => void;
  onSave: (input: ProfileUpdateInput) => Promise<void>;
}

export function ProfileModal({ profile, onClose, onSave }: ProfileModalProps) {
  const [nama, setNama] = useState(profile.nama);
  const [nim, setNim] = useState(profile.nim);
  const [prodi, setProdi] = useState(profile.prodi);
  const [universitas, setUniversitas] = useState(
    profile.universitas || 'Universitas Diponegoro'
  );
  const [targetIpk, setTargetIpk] = useState(String(profile.target_ipk ?? 3.51));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericTarget = Number(targetIpk);
    if (Number.isNaN(numericTarget) || numericTarget < 0 || numericTarget > 4) {
      setError('Target IPK harus di antara 0.00 sampai 4.00.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        nama,
        nim,
        prodi,
        universitas,
        target_ipk: Number(numericTarget.toFixed(2)),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-4 bg-[#1E3A8A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserCircle2 className="w-5 h-5" />
            <h2 className="font-bold text-base">Edit Profil Mahasiswa</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama lengkap mahasiswa"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIM
              </label>
              <input
                type="text"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="Contoh: 24060123120001"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target IPK (0.00 – 4.00)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                required
                value={targetIpk}
                onChange={(e) => setTargetIpk(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Program Studi
            </label>
            <input
              type="text"
              value={prodi}
              onChange={(e) => setProdi(e.target.value)}
              placeholder="Contoh: Informatika / Teknik Elektro"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Universitas
            </label>
            <input
              type="text"
              value={universitas}
              onChange={(e) => setUniversitas(e.target.value)}
              placeholder="Universitas Diponegoro"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Simpan Profil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
