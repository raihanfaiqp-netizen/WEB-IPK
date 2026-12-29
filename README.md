# Tracker & Simulator IPK — SIAP UNDIP

Aplikasi web full-stack multi-user untuk memantau dan mensimulasikan IPS & IPK mahasiswa sesuai standar perhitungan resmi **SIAP UNDIP**. Dibangun dengan **React + Vite + TypeScript + Tailwind CSS**, terhubung ke **Supabase (Auth + PostgreSQL RLS)**, dan siap di-deploy ke **Vercel**.

## Fitur Utama
- **Autentikasi Multi-User (Supabase Auth):** Login, Daftar akun, Edit Profil (`nama`, `nim`, `prodi`, `universitas`, `target_ipk`), dan Logout dengan isolasi data Row Level Security (RLS).
- **Perhitungan Resmi SIAP UNDIP:** Mendukung toggle **Mode SIAP UNDIP** (nilai `E` & kosong tidak masuk pembagi SKS kumulatif IPK) dan **Hanya Hitung Status Final**.
- **Dashboard & Grafik Interaktif:** 4 KPI dinamis, grafik tren IPS vs IPK Kumulatif (Semester 1–8), distribusi nilai huruf, dan tabel rekap semester.
- **Input Spreadsheet & What-If Simulator:** CRUD mata kuliah dengan *optimistic UI update*, simulasi nilai sementara (*Simpan Perubahan ke Database* / *Reset Simulasi*), filter semester, dan pencarian.
- **Export & Backup:** Export Excel (`.xlsx`) 2 sheet berformula aktif (`SUMIFS`, `COUNTIF`, `VLOOKUP`) serta Export/Import JSON.

## Setup Database Supabase
1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor** di Supabase Dashboard, lalu jalankan seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) untuk membuat tabel `public.profiles`, `public.courses`, trigger, dan kebijakan RLS.

## Setup Environment (`.env`)
1. Salin file `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
2. Isi variabel berikut dari **Supabase Dashboard → Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

### Pengujian & Build Produksi
```bash
npm run test
npm run build
```

## Deploy ke Vercel
1. Hubungkan repositori GitHub ini ke [Vercel](https://vercel.com/).
2. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` di **Project Settings → Environment Variables**.
3. File `vercel.json` sudah dikonfigurasi untuk SPA routing (`/*` → `/index.html`).
