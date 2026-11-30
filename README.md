# AutoCare Mobile App (Expo / React Native)

Aplikasi mobile AutoCare menggunakan React Native, Expo, dan Expo Router.

Repository GitHub: `https://github.com/Tuan-Raza/frontend-autocare.git`

---

## 1. Cara Pasang dari GitHub ke VS Code

1. Buka **VS Code**.
2. Tekan `Ctrl + Shift + P`, ketik **`Git: Clone`**, lalu tekan `Enter`.
3. Masukkan URL repository:
   ```text
   https://github.com/Tuan-Raza/frontend-autocare.git
   ```
4. Pilih folder tujuan di komputer (misalnya `C:\laragon\www\AutoCare_Lengkap\AutoCareApp`), lalu klik **Open** saat VS Code menawarkan membuka foldernya.
   *(Atau lewat terminal: `git clone https://github.com/Tuan-Raza/frontend-autocare.git AutoCareApp`)*
5. Buka terminal di VS Code (`Ctrl + ` `), lalu install dependensi:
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
- **Node.js** sudah terinstall.
- Aplikasi **Expo Go** di HP Android/iOS (atau **Android Emulator**).
- Server **backend** AutoCare sudah berjalan.

### Langkah-langkah
1. Pastikan terminal berada di dalam folder `AutoCareApp`, lalu jalankan:
   ```bash
   npx expo start
   ```
   *(atau `npm start`)*
2. Pilih cara membuka aplikasi dari menu terminal Expo:
   - **HP fisik (Expo Go):** Pastikan HP dan laptop berada di **Wi-Fi yang sama**, lalu scan QR code yang muncul di terminal menggunakan aplikasi Expo Go.
   - **Android Emulator:** Tekan tombol `a` di terminal (atau jalankan `npm run android`).
   - **Web Browser:** Tekan tombol `w` di terminal (atau jalankan `npm run web`).

> **Tips Koneksi ke Backend:** Jika dijalankan dari HP fisik lewat Expo Go, pastikan base URL API di aplikasi menggunakan **IP Wi-Fi laptop** (misalnya `http://192.168.x.x:5000`), bukan `localhost`.

### Perintah Tambahan
- Cek linting kode:
  ```bash
  npm run lint
  ```

---

## 3. Cara Upload / Push Perubahan ke GitHub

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

> **Catatan:** Folder `node_modules/` dan file `.env` lokal tidak perlu di-push ke GitHub.
