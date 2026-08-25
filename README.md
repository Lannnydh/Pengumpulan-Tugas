# 📦 Super Task Manager — TKJ (Ultimate Edition V5)

> **Aplikasi Manajemen Tugas, Berkas Sekolah, dan Catatan Siswa (Fokus Teknik Komputer & Jaringan)**  
> *Mobile-First • Offline Capable (PWA) • Standalone Zero-Dependency JSON Engine • Shared/Private Workspaces*

---

## 🌟 Fitur Utama (Features)

### 1. 📱 Mobile-First UX & Bottom Navigation Bar
- Bilah navigasi khusus seluler di bagian bawah layar HP.
- **📷 Scan Dokumen Kamera**: Jepret tugas/dokumen fisik langsung dari kamera HP dan otomatis tersimpan di folder mata pelajaran.

### 2. 📦 Task Package Engine (Jantung Utama Web)
- Satu tugas = Satu Wadah Terpadu (*Task Package*).
- **📊 Progress Bar (%)**: Otomatis terhitung dari persentase checklist yang dicentang.
- **✅ Checklist Interaktif**: Tambah, centang, dan kelola sub-tugas.
- **👥 Anggota Kelompok**: Kelola tugas kelompok dengan mencatat nama anggota tim.
- **📝 Catatan Khusus Guru**: Instruksi guru terintegrasi di kartu tugas.
- **🔗 Koleksi Tautan & Berkas**: Drive, Docs, YouTube, Classroom, dan berkas tugas.

### 3. ⭐ PWA & Offline Mode (Bisa Tanpa Internet)
- **Installable PWA**: Dapat di-install di Android, iOS, Windows, atau Mac.
- **Cache Storage (Service Worker)**: Tandai file dengan tombol **`⭐ Offline`** agar tetap dapat dibuka & dibaca meskipun WiFi sekolah / koneksi internet mati.

### 4. 🧠 Memory & Continue Reading
- Mengingat posisi/halaman terakhir saat membuka berkas PDF/dokumen.
- Widget **"Terakhir Dibuka (Continue Reading)"** di dashboard utama untuk melanjutkan membaca materi dengan 1 klik.

### 5. 🔍 Universal Search ("Otak Kedua Web")
- Satu kotak pencarian pintar yang mengelompokkan hasil ke:
  - 📦 **Tugas**
  - 📄 **File / Berkas**
  - 📚 **Mata Pelajaran & Guru**
  - 📝 **Catatan**
  - 🔗 **Link Referensi**

### 6. ☑️ Bulk File Actions & ↺ Undo Toast
- Pilih 10-20 file sekaligus (Checkbox masal).
- Aksi Masal: Hapus Masal, Pindahkan Folder Masal, Tag Masal, Download ZIP Masal.
- **↺ Undo Toast**: Tombol *Batal (Undo)* mengambang jika tidak sengaja menghapus file.

### 7. 🔗 Link Sharing Berdurasi & Read-Only
- Buat link berbagi publik yang bisa diakses teman/guru tanpa login.
- Pengaturan **Masa Berlaku (Expiry Date)** & mode **Read-Only** (hanya lihat & download).

### 8. 🔒 Perangkat Login & Log Aktivitas
- Melihat daftar perangkat yang sedang login (IP address, nama perangkat, waktu aktif).
- Tombol **"Logout dari Semua Perangkat Lain"**.
- Riwayat aktivitas sistem (*Activity Log*).

---

## 🛠️ Teknologi yang Digunakan

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Vanilla CSS3 + Dynamic Dark Glassmorphic Design System
- **Database Engine**: Standalone Zero-Dependency JSON DB Manager (`data/db.json`) — Instant local startup tanpa ketergantungan native compiler
- **Offline Storage**: Service Worker PWA (`public/sw.js` + Cache API)
- **Authentication**: JWT Cookie Session (`jose` + `bcrypt`)

---

## 🚀 Cara Menjalankan Secara Lokal

1. **Clone repository ini:**
   ```bash
   git clone https://github.com/USERNAME/task-manager.git
   cd task-manager
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Jalankan Development Server:**
   ```bash
   npm run dev
   ```

4. **Buka di browser:**  
   [http://localhost:3000](http://localhost:3000)

---

## 🌐 Deploy ke Vercel

1. Push repository ini ke akun GitHub kamu.
2. Buka **[Vercel Dashboard](https://vercel.com/new)**.
3. Import repository GitHub ini dan klik **Deploy**.

---

## 📄 Lisensi

Distribusi Bebas untuk Penggunaan Siswa & Sekolah (Open-Source Education).
