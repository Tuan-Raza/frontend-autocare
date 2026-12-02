import { describe, it, expect, vi, beforeEach } from "vitest";

const storageMap = vi.hoisted(() => {
    globalThis.__DEV__ = true;
    return new Map();
});

vi.mock("@react-native-async-storage/async-storage", () => ({
    default: {
        getItem: vi.fn(async (key) => (storageMap.has(key) ? storageMap.get(key) : null)),
        setItem: vi.fn(async (key, val) => {
            storageMap.set(key, String(val));
        }),
        removeItem: vi.fn(async (key) => {
            storageMap.delete(key);
        }),
        multiRemove: vi.fn(async (keys) => {
            keys.forEach((k) => storageMap.delete(k));
        }),
    },
}));

vi.mock("react-native", () => ({
    Platform: { OS: "web" },
}));

vi.mock("expo-constants", () => ({
    default: {
        expoConfig: { hostUri: "192.168.1.50:8081" },
    },
}));

import { API_URL } from "./src/config";
import { getPhotoUrl } from "./src/utils/photo";
import { adminApi } from "./src/services/adminApi";

describe("White Box Testing: Modul Asli Frontend AutoCareApp", () => {
    beforeEach(() => {
        storageMap.clear();
        vi.restoreAllMocks();
    });

    describe("1. src/config.js (API_URL)", () => {
        it("membentuk API_URL mengarah ke port 5000 pada mode __DEV__", () => {
            expect(API_URL).toBe("http://localhost:5000");
        });
    });

    describe("2. src/utils/photo.js (getPhotoUrl)", () => {
        it("mengembalikan null jika uri kosong atau bukan string", () => {
            expect(getPhotoUrl(null)).toBeNull();
            expect(getPhotoUrl("")).toBeNull();
            expect(getPhotoUrl(123)).toBeNull();
        });

        it("mengembalikan URI apa adanya untuk http/https/data/blob", () => {
            expect(getPhotoUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
            expect(getPhotoUrl("http://localhost:5000/uploads/a.jpg")).toBe("http://localhost:5000/uploads/a.jpg");
            expect(getPhotoUrl("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");
            expect(getPhotoUrl("blob:http://localhost:8081/123")).toBe("blob:http://localhost:8081/123");
        });

        it("menggabungkan path relatif dengan API_URL tanpa double slash", () => {
            expect(getPhotoUrl("/uploads/profiles/a.jpg")).toBe(`${API_URL}/uploads/profiles/a.jpg`);
            expect(getPhotoUrl("uploads/profiles/b.jpg")).toBe(`${API_URL}/uploads/profiles/b.jpg`);
        });
    });

    describe("3. src/services/adminApi.js", () => {
        it("login() menyimpan token & admin user ke AsyncStorage saat sukses", async () => {
            global.fetch = vi.fn().mockResolvedValueOnce({
                ok: true,
                text: async () =>
                    JSON.stringify({
                        success: true,
                        token: "jwt_admin_123",
                        admin: { id: 1, nama: "Super Admin", role: "super_admin" },
                    }),
            });

            const res = await adminApi.login("admin@autocare.id", "rahasia123");
            expect(res.success).toBe(true);
            expect(storageMap.get("autocare_admin_token")).toBe("jwt_admin_123");
            expect(JSON.parse(storageMap.get("autocare_admin_user")).role).toBe("super_admin");
        });

        it("login() melempar error jika server mengembalikan non-JSON atau status error", async () => {
            global.fetch = vi.fn().mockResolvedValueOnce({
                ok: false,
                status: 401,
                text: async () => JSON.stringify({ success: false, message: "Kredensial tidak valid" }),
            });

            await expect(adminApi.login("salah@mail.com", "123")).rejects.toThrow("Kredensial tidak valid");

            global.fetch = vi.fn().mockResolvedValueOnce({
                ok: false,
                status: 502,
                text: async () => "Bad Gateway",
            });

            await expect(adminApi.login("a@mail.com", "123")).rejects.toThrow("Bad Gateway");
        });

        it("getStoredAdmin() memvalidasi role admin/super_admin dan fallback ke autocare_user", async () => {
            storageMap.set("autocare_user", JSON.stringify({ id: 2, role: "ADMIN" }));
            const admin = await adminApi.getStoredAdmin();
            expect(admin).toEqual({ id: 2, role: "admin" });

            storageMap.set("autocare_user", JSON.stringify({ id: 3, role: "user" }));
            expect(await adminApi.getStoredAdmin()).toBeNull();
        });

        it("getDashboard() mengirim header Authorization Bearer dari autocare_admin_token atau fallback autocare_token", async () => {
            storageMap.set("autocare_token", "fallback_token_xyz");
            global.fetch = vi.fn().mockResolvedValueOnce({
                ok: true,
                text: async () => JSON.stringify({ success: true, totalBookings: 10 }),
            });

            const data = await adminApi.getDashboard();
            expect(data.totalBookings).toBe(10);
            expect(global.fetch).toHaveBeenCalledWith(
                `${API_URL}/api/admin/dashboard`,
                expect.objectContaining({
                    method: "GET",
                    headers: expect.objectContaining({
                        Authorization: "Bearer fallback_token_xyz",
                    }),
                })
            );
        });

        it("logout() menghapus seluruh key sesi user dan admin", async () => {
            storageMap.set("autocare_token", "t1");
            storageMap.set("autocare_admin_token", "t2");
            storageMap.set("autocare_admin_user", "{}");

            await adminApi.logout();
            expect(storageMap.has("autocare_token")).toBe(false);
            expect(storageMap.has("autocare_admin_token")).toBe(false);
            expect(storageMap.has("autocare_admin_user")).toBe(false);
        });
    });
});
