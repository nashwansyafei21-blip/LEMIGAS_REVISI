# REST API PHP + MySQL (PDO) — Portal LEMIGAS

Paket ini siap dipasang di **XAMPP**, **Laragon**, atau **hosting cPanel / VPS** dan terhubung langsung ke skema database `../lemigas_portal_mysql.sql`.

## 1. Langkah Pemasangan di XAMPP / Laragon

1. **Aktifkan Apache & MySQL** di XAMPP / Laragon Control Panel.
2. **Import Database di phpMyAdmin**:
   - Buka `http://localhost/phpmyadmin`
   - Pilih menu **Import** → pilih file `lemigas_portal_mysql.sql` → klik **Go / Kirim**
   - Pastikan database `lemigas_portal` beserta 20 tabel dan 3 view berhasil dibuat.
3. **Salin Folder `php-api`**:
   - Salin seluruh isi folder `php-api/` ke `htdocs/lemigas-api/` (XAMPP) atau `www/lemigas-api/` (Laragon).
4. **Buat File `.env`**:
   - Salin `.env.example` menjadi `.env` di dalam folder `lemigas-api/`.
   - Sesuaikan `DB_USER`, `DB_PASS`, `ALLOWED_ORIGINS`, dan isi `API_ADMIN_KEY` dengan teks acak panjang (minimal 16 karakter, contohnya 32+ karakter).
5. **Tes Koneksi**:
   - Buka di browser: `http://localhost/lemigas-api/health.php`
   - Jika berhasil, akan tampil JSON `{ "ok": true, "database": "lemigas_portal", "tables": 23 }`.

## 2. Daftar Endpoint API

| Method | Endpoint | Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health.php` | Publik | Cek status koneksi MySQL |
| `GET` | `/tariffs.php?category=bbm&q=RON` | Publik | Katalog tarif BLU dari view `v_lab_tariff_catalog` |
| `GET` | `/samples.php?code=LMG-2026-BBM-0492` | Publik (tanpa email/HP) | Lacak status sampel PILT & parameter uji |
| `GET` | `/samples.php` | Header `X-Admin-Key` | Lihat daftar seluruh sampel |
| `POST` | `/samples.php` | Publik | Daftar permohonan uji sampel (FPPU) baru |
| `PATCH` | `/samples.php` | Header `X-Admin-Key` | Perbarui status/progres sampel |
| `POST` | `/messages.php` | Publik | Kirim pesan konsultasi PPID |
| `GET` | `/messages.php` | Header `X-Admin-Key` | Lihat daftar pesan masuk PPID |
| `PATCH` | `/messages.php` | Header `X-Admin-Key` | Ubah status pesan (`Baru`/`Diproses`/`Selesai`) |
| `GET` | `/quotations.php?number=QUO-BLU/LMG/2026/0001` | Publik | Lihat detail penawaran tarif BLU |
| `GET` | `/quotations.php` | Header `X-Admin-Key` | Lihat daftar semua penawaran |
| `POST` | `/quotations.php` | Publik | Simpan simulasi tarif (total dihitung ulang oleh server) |

## 3. Contoh Koneksi dari Website React (`fetch`)

```ts
const API_BASE = 'http://localhost/lemigas-api';

// Lacak sampel PILT
export async function trackSample(sampleCode: string) {
  const res = await fetch(`${API_BASE}/samples.php?code=${encodeURIComponent(sampleCode)}`);
  return res.json();
}

// Kirim permohonan uji baru (FPPU)
export async function submitSample(payload: {
  company_name: string;
  sample_type: string;
  commodity_category: 'bbm' | 'pelumas' | 'gas' | 'reservoir' | 'korosi' | 'lingkungan' | 'kalibrasi';
  contact_email: string;
  phone_number?: string;
}) {
  const res = await fetch(`${API_BASE}/samples.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

// Kirim pesan konsultasi PPID
export async function sendConsultationMessage(payload: {
  sender_name: string;
  sender_email: string;
  message_body: string;
}) {
  const res = await fetch(`${API_BASE}/messages.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}
```
