import { describe, it, expect, vi, beforeEach } from 'vitest';

// Simulasi fungsi logika & validasi internal Frontend AutoCare
const validateLoginInput = (email, password) => {
    if (!email || !password) {
        return { valid: false, message: 'Email dan password wajib diisi' };
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
        return { valid: false, message: 'Format email tidak valid' };
    }
    return { valid: true };
};

const validateVehicleForm = ({ merk, model, platNomor, kilometer }) => {
    if (!merk || !model || !platNomor) {
        return { valid: false, message: 'Merk, model, dan plat nomor wajib diisi' };
    }
    if (Number(kilometer) < 0 || isNaN(Number(kilometer))) {
        return { valid: false, message: 'Kilometer tidak valid' };
    }
    return { valid: true };
};

const calculateBookingSummary = (selectedServices, tanggal, waktu) => {
    if (!Array.isArray(selectedServices) || selectedServices.length === 0) {
        return { valid: false, message: 'Pilih minimal 1 layanan servis' };
    }
    if (!tanggal || !waktu) {
        return { valid: false, message: 'Tanggal dan waktu wajib ditentukan' };
    }
    const totalBiaya = selectedServices.reduce((sum, item) => sum + item.harga, 0);
    return { valid: true, totalBiaya, jumlahLayanan: selectedServices.length };
};

const submitLoginRequest = async (email, password) => {
    const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'Gagal login');
    }
    return data;
};

describe('White Box Testing: Frontend AutoCareApp', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe('1. Logika Validasi Form Login', () => {
        it('Cabang 1: Menolak jika email atau password kosong', () => {
            const res = validateLoginInput('', '123456');
            expect(res.valid).toBe(false);
            expect(res.message).toBe('Email dan password wajib diisi');
        });

        it('Cabang 2: Menolak jika format email tidak sesuai regex', () => {
            const res = validateLoginInput('raza-salah-format', '123456');
            expect(res.valid).toBe(false);
            expect(res.message).toBe('Format email tidak valid');
        });

        it('Cabang 3: Meloloskan jika email dan password valid', () => {
            const res = validateLoginInput('raza@mail.com', '123456');
            expect(res.valid).toBe(true);
        });
    });

    describe('2. Logika Validasi Form Tambah Kendaraan', () => {
        it('Cabang 1: Menolak jika merk, model, atau plat nomor kosong', () => {
            const res = validateVehicleForm({ merk: 'Honda', model: '', platNomor: 'B 1234 XYZ', kilometer: 15000 });
            expect(res.valid).toBe(false);
        });

        it('Cabang 2: Menolak jika nilai kilometer negatif atau bukan angka', () => {
            const res = validateVehicleForm({ merk: 'Honda', model: 'HRV', platNomor: 'B 1234 XYZ', kilometer: -50 });
            expect(res.valid).toBe(false);
            expect(res.message).toBe('Kilometer tidak valid');
        });

        it('Cabang 3: Meloloskan data kendaraan yang lengkap dan valid', () => {
            const res = validateVehicleForm({ merk: 'Honda', model: 'HRV', platNomor: 'B 1234 XYZ', kilometer: 15000 });
            expect(res.valid).toBe(true);
        });
    });

    describe('3. Logika Alur Booking & Kalkulasi Biaya', () => {
        it('Cabang 1: Menolak jika belum ada layanan servis yang dipilih', () => {
            const res = calculateBookingSummary([], '2026-12-05', '10:00');
            expect(res.valid).toBe(false);
        });

        it('Cabang 2: Menolak jika tanggal atau jam kedatangan belum dipilih', () => {
            const res = calculateBookingSummary([{ nama: 'Ganti Oli', harga: 150000 }], '', '10:00');
            expect(res.valid).toBe(false);
        });

        it('Cabang 3: Menghitung total estimasi biaya multi-layanan dengan benar', () => {
            const services = [
                { nama: 'Ganti Oli & Filter', harga: 150000 },
                { nama: 'Tune Up', harga: 250000 },
            ];
            const res = calculateBookingSummary(services, '2026-12-05', '10:00');
            expect(res.valid).toBe(true);
            expect(res.totalBiaya).toBe(400000);
            expect(res.jumlahLayanan).toBe(2);
        });
    });

    describe('4. Integrasi API Request Frontend (Mock Fetch)', () => {
        it('Cabang 1: Mengembalikan data user saat respons backend 200 OK', async () => {
            global.fetch = vi.fn().mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true, user: { id: 1, nama: 'Raza' } }),
            });

            const result = await submitLoginRequest('raza@mail.com', 'password123');
            expect(result.success).toBe(true);
            expect(result.user.nama).toBe('Raza');
        });

        it('Cabang 2: Melempar pesan error saat backend mengembalikan status 401', async () => {
            global.fetch = vi.fn().mockResolvedValueOnce({
                ok: false,
                json: async () => ({ success: false, message: 'Email atau password salah' }),
            });

            await expect(submitLoginRequest('raza@mail.com', 'salah')).rejects.toThrow('Email atau password salah');
        });
    });
});