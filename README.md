# AutoCare Mobile & Web App (Expo / React Native)

Aplikasi frontend **AutoCare** berbasis **React Native**, **Expo**, **Expo Router**, dan **React Native Web** yang mendukung tampilan responsif untuk perangkat mobile (Android/iOS) maupun browser desktop/mobile web, termasuk **Portal Admin & Super Admin**.

Repository GitHub: `https://github.com/Tuan-Raza/frontend-autocare.git`

---

## 📁 Struktur Direktori Frontend

```text
AutoCareApp/
├── src/
│   ├── app/                  # Halaman berbasis file-routing (Expo Router)
│   │   ├── admin/            # Portal Admin (dashboard, bookings, services, users, settings, dll)
│   │   ├── login.js          # Halaman login pelanggan & admin
│   │   ├── home.js           # Beranda pelanggan
│   │   ├── booking*.js       # Alur booking servis 4 langkah
│   │   └── ...               # Halaman kendaraan, riwayat, pembayaran, profil, notifikasi
│   ├── components/           # Komponen UI reusable & komponen khusus AdminLayout/Header/Sidebar
│   ├── context/              # React Context (mis. NotificationContext untuk SSE)
│   ├── services/             # Layer pemanggilan API (adminApi.js, dll)
│   ├── utils/                # Utilitas (navigasi, helper URL foto, export admin)
│   └── config.js             # Konfigurasi API_URL otomatis (Dev vs Production)
├── blackbox/                 # Pengujian UI end-to-end dengan Playwright Chromium
├── frontend.test.js          # Unit test UI/logic (White Box)
├── frontend.modules.test.js  # Unit test modul asli src/ (White Box)
└── package.json
```

---

## 🌐 Konfigurasi Koneksi Backend (`src/config.js`)

Aplikasi secara otomatis memilih alamat backend berdasarkan mode eksekusi:
- **Mode Development (`__DEV__ === true`)**:
  Menggunakan `http://<devHost>:5000`.
  - Di **Web Browser** (`localhost:8081`): otomatis terhubung ke `http://localhost:5000`.
  - Di **Expo Go (HP fisik)**: otomatis membaca IP LAN laptop dari `hostUri` Expo (fallback ke IP LAN yang dikonfigurasi di `src/config.js`).
- **Mode Production / Build (`__DEV__ === false`)**:
  Menggunakan `https://backend.apk-autocare.online`.

---

## 1. Cara Pasang dari GitHub ke VS Code

1. Buka **VS Code**.
2. Tekan `Ctrl + Shift + P`, ketik **`Git: Clone`**, lalu tekan `Enter`.
3. Masukkan URL repository:
   ```text
   https://github.com/Tuan-Raza/frontend-autocare.git
   ```
4. Pilih folder tujuan di komputer (misalnya `C:\laragon\www\AutoCare_Lengkap\AutoCareApp`), lalu klik **Open**.
   *(Atau lewat terminal: `git clone https://github.com/Tuan-Raza/frontend-autocare.git AutoCareApp`)*
5. Buka terminal di VS Code (`Ctrl + \``), lalu install dependensi:
   ```bash
   npm install
   ```

> **Mengambil update terbaru dari GitHub:**
> ```bash
> git pull origin main
> ```

---

## 2. Cara Menjalankan

### Prasyarat
- **Node.js** v18.x atau lebih baru
- Server **backend** AutoCare sudah berjalan (`http://localhost:5000`)
- Aplikasi **Expo Go** di HP Android/iOS (jika ingin tes di HP fisik) atau **Android Emulator** / **Web Browser**

### Langkah-langkah
1. Pastikan terminal berada di dalam folder `AutoCareApp`, lalu jalankan:
   ```bash
   npx expo start
   ```
2. Pilih target platform:
   - **Web Browser:** Tekan `w` di terminal atau jalankan langsung:
     ```bash
     npm run web
     ```
   - **Android Emulator:** Tekan `a` di terminal atau jalankan:
     ```bash
     npm run android
     ```
   - **HP Fisik (Expo Go):** Pastikan HP dan laptop berada di **Wi-Fi yang sama**, lalu scan QR code yang muncul di terminal menggunakan aplikasi Expo Go.

> **Tips Koneksi dari HP Fisik:** Pastikan Windows Firewall tidak memblokir port `5000` (backend) dan `8081` (Metro bundler), serta laptop dan HP berada pada subnet Wi-Fi yang sama.

### Build & Linting
```bash
# Export static bundle web ke folder dist/
npm run build

# Cek linting Expo
npm run lint
```

---

## 3. Pengujian (White Box & Black Box)

Pastikan database MySQL aktif (dan folder `dist/` sudah di-build dengan `npm run build` sebelum menjalankan blackbox test):

```bash
# Jalankan White Box unit test saja (Vitest)
npm test

# Jalankan Black Box UI test saja (Playwright Chromium terhadap dist/)
npm run test:blackbox

# Jalankan seluruh test (White Box + Black Box)
npm run test:all
```

> **Catatan Black Box Test:** `blackbox/frontend.blackbox.test.js` akan men-serve folder `dist/`, meneruskan request API produksi (`https://backend.apk-autocare.online`) ke backend lokal `http://localhost:5000`, membuat user & admin uji terisolasi di MySQL, lalu membersihkannya kembali setelah selesai.

---

## 4. Cara Upload / Push Perubahan ke GitHub

Pastikan terminal berada di dalam folder `AutoCareApp`:

```bash
# 1. Cek file yang berubah
git status

# 2. Masukkan semua perubahan ke staging
git add .

# 3. Simpan commit dengan pesan yang jelas
git commit -m "deskripsi perubahan"

# 4. (Opsional) Tarik update terbaru jika ada perubahan di GitHub
git pull origin main

# 5. Upload ke GitHub
git push origin main
```

> **Catatan:** Folder `node_modules/`, `.expo/`, `dist/`, `coverage/`, dan file `.env` lokal tidak perlu di-push ke GitHub.
