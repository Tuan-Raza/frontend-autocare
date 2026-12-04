import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

vi.setConfig({ testTimeout: 30000 });
import http from "http";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const dotenv = require("../../backend/node_modules/dotenv");
dotenv.config({ path: path.resolve(__dirname, "../../backend/.env") });
const bcrypt = require("../../backend/node_modules/bcryptjs");
const { db, testConnection } = require("../../backend/config/database");
const backendApp = require("../../backend/server");

const distDir = path.resolve(__dirname, "../dist");

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".ttf": "font/ttf",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
};

function startStaticServer(rootDir) {
    return new Promise((resolve) => {
        const srv = http.createServer((req, res) => {
            const reqPath = (req.url || "/").split("?")[0];
            let filePath = path.join(rootDir, reqPath === "/" ? "index.html" : reqPath);

            if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
                const htmlCandidate = `${filePath}.html`;
                if (fs.existsSync(htmlCandidate)) {
                    filePath = htmlCandidate;
                } else {
                    filePath = path.join(rootDir, "index.html");
                }
            }

            const ext = path.extname(filePath).toLowerCase();
            res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
            fs.createReadStream(filePath).pipe(res);
        });
        srv.listen(0, "127.0.0.1", () => resolve(srv));
    });
}

function findBrowserExecutable() {
    const candidates = [
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    ];
    for (const p of candidates) {
        if (fs.existsSync(p)) return p;
    }
    return undefined;
}

const ts = Date.now();
const customerEmail = `fe_user_${ts}@example.com`;
const customerPassword = "Password123!";
const customerName = "FE Blackbox User";

const adminEmail = `fe_admin_${ts}@example.com`;
const adminPassword = "AdminPassword123!";

let customerId = null;
let adminId = null;
let backendServer = null;
let frontendServer = null;
let frontendUrl = "";
let browser = null;
let context = null;
let page = null;

describe("AutoCare Frontend (Expo Web) - Black Box UI Testing", () => {
    beforeAll(async () => {
        await testConnection();

        // Start backend on port 5000 if not already running
        const port5000InUse = await fetch("http://localhost:5000/")
            .then(() => true)
            .catch(() => false);

        if (!port5000InUse) {
            backendServer = http.createServer(backendApp);
            await new Promise((resolve) => backendServer.listen(5000, "0.0.0.0", resolve));
        }

        // Seed isolated test customer & admin
        const hashedCustomerPw = await bcrypt.hash(customerPassword, 10);
        const [custRes] = await db.query(
            `INSERT INTO users (nama, email, no_hp, password, nama_lengkap, kontak, role, status)
             VALUES (?, ?, ?, ?, ?, ?, 'user', 'aktif')`,
            [customerName, customerEmail, "081234560001", hashedCustomerPw, customerName, "081234560001"]
        );
        customerId = custRes.insertId;

        const hashedAdminPw = await bcrypt.hash(adminPassword, 10);
        const [admRes] = await db.query(
            `INSERT INTO users (nama, email, no_hp, password, nama_lengkap, kontak, role, status)
             VALUES (?, ?, ?, ?, ?, ?, 'super_admin', 'aktif')`,
            ["FE Blackbox Admin", adminEmail, "081234560002", hashedAdminPw, "FE Blackbox Admin", "081234560002"]
        );
        adminId = admRes.insertId;

        // Start static frontend server serving dist/
        frontendServer = await startStaticServer(distDir);
        const addr = frontendServer.address();
        frontendUrl = `http://localhost:${addr.port}`;

        browser = await chromium.launch({
            executablePath: findBrowserExecutable(),
            headless: true,
        });
        context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        page = await context.newPage();

        // Forward production API_URL (https://backend.apk-autocare.online or https://apk-autocare.online) from dist/ to local Express backend
        await page.route(/^https:\/\/(backend\.)?apk-autocare\.online\/.*/, async (route) => {
            try {
                const req = route.request();
                if (req.url().includes("/api/notifications/stream")) {
                    await route.abort();
                    return;
                }
                const targetUrl = req.url().replace(/^https:\/\/(backend\.)?apk-autocare\.online/, "http://localhost:5000");
                const response = await route.fetch({ url: targetUrl });
                await route.fulfill({ response });
            } catch {
                // Ignore disposed route errors on page navigation/teardown
            }
        });
    }, 30000);

    afterAll(async () => {
        if (page) await page.unrouteAll({ behavior: "ignoreErrors" }).catch(() => {});
        if (browser) await browser.close();
        if (frontendServer) await new Promise((r) => frontendServer.close(r));
        if (backendServer) await new Promise((r) => backendServer.close(r));

        try {
            if (customerId) {
                await db.query("DELETE FROM kendaraan WHERE user_id = ?", [customerId]);
                await db.query("DELETE FROM notifications WHERE user_id = ?", [customerId]);
                await db.query("DELETE FROM users WHERE id = ?", [customerId]);
            }
            if (adminId) {
                await db.query("DELETE FROM users WHERE id = ?", [adminId]);
            }
        } catch (err) {
            console.error("Frontend test cleanup error:", err);
        }
    });

    // =========================================================
    // 1. HALAMAN DAFTAR (/daftar) - VALIDASI INPUT
    // =========================================================
    describe("1. Halaman Daftar (/daftar) - Validasi Form", () => {
        it("menampilkan pesan error saat submit form daftar dalam keadaan kosong", async () => {
            await page.goto(`${frontendUrl}/daftar`, { waitUntil: "networkidle" });
            await page.getByText("Lanjut", { exact: true }).first().click();
            await page.getByText("Semua field wajib diisi.").waitFor({ timeout: 5000 });
        });

        it("menampilkan pesan error saat format email tidak valid", async () => {
            await page.getByPlaceholder("Nama Lengkap").fill("Budi Santoso");
            await page.getByPlaceholder("Nomor Handphone").fill("081234567890");
            await page.getByText("Provinsi Domisili", { exact: true }).first().click();
            await page.getByText("JAWA BARAT", { exact: true }).first().click();
            await page.getByText("Kota Domisili", { exact: true }).first().click();
            await page.getByText("Kota Bekasi", { exact: true }).first().click();
            await page.getByPlaceholder("Email").fill("email-tidak-valid");
            await page.getByPlaceholder("Password", { exact: true }).fill("Password123");
            await page.getByPlaceholder("Konfirmasi Password").fill("Password123");
            await page.getByText("Lanjut", { exact: true }).first().click();
            await page.getByText("Format email tidak valid.").waitFor({ timeout: 5000 });
        });

        it("menampilkan pesan error saat password kurang dari 8 karakter", async () => {
            await page.getByPlaceholder("Email").fill("budi@example.com");
            await page.getByPlaceholder("Password", { exact: true }).fill("abc12");
            await page.getByPlaceholder("Konfirmasi Password").fill("abc12");
            await page.getByText("Lanjut", { exact: true }).first().click();
            await page.getByText("Password minimal 8 karakter.").waitFor({ timeout: 5000 });
        });

        it("menampilkan pesan error saat konfirmasi password tidak sama", async () => {
            await page.getByPlaceholder("Password", { exact: true }).fill("Password123");
            await page.getByPlaceholder("Konfirmasi Password").fill("Password999");
            await page.getByText("Lanjut", { exact: true }).first().click();
            await page.getByText("Konfirmasi password tidak sama.").waitFor({ timeout: 5000 });
        });
    });

    // =========================================================
    // 2. HALAMAN LOGIN (/login) - VALIDASI & AUTENTIKASI
    // =========================================================
    describe("2. Halaman Login (/login) - Validasi & Login Customer", () => {
        it("menampilkan pesan error saat submit login kosong", async () => {
            await page.goto(`${frontendUrl}/login`, { waitUntil: "networkidle" });
            await page.getByText("Masuk", { exact: true }).last().click();
            await page.getByText("Email/no HP dan password wajib diisi.").waitFor({ timeout: 5000 });
        });

        it("menampilkan pesan error saat kredensial salah", async () => {
            await page.getByPlaceholder("Email/No. Handphone").fill(customerEmail);
            await page.getByPlaceholder("Password").fill("PasswordSalah999");
            await page.getByText("Masuk", { exact: true }).last().click();
            await page.getByText(/salah|gagal|tidak valid/i).waitFor({ timeout: 8000 });
            expect(page.url()).toContain("/login");
        });

        it("berhasil login sebagai customer dan redirect ke /home", async () => {
            await page.getByPlaceholder("Email/No. Handphone").fill(customerEmail);
            await page.getByPlaceholder("Password").fill(customerPassword);
            await page.getByText("Masuk", { exact: true }).last().click();
            await page.waitForFunction(() => window.location.pathname.includes("/home"), null, { timeout: 15000 });
            expect(page.url()).toContain("/home");
        });
    });

    // =========================================================
    // 3. HALAMAN HOME & NAVIGASI CUSTOMER
    // =========================================================
    describe("3. Halaman Home & Modul Customer", () => {
        it("menampilkan halaman Home dengan identitas user", async () => {
            await page.getByText(customerName).first().waitFor({ timeout: 10000 });
        });

        it("halaman Tambah Kendaraan (/tambah-kendaraan) memvalidasi input kosong", async () => {
            await page.goto(`${frontendUrl}/tambah-kendaraan`, { waitUntil: "networkidle" });
            await page.getByText("Simpan Kendaraan").click();
            await page.getByText("Merek kendaraan wajib dipilih.").waitFor({ timeout: 5000 });
        });

        it("halaman Daftar Kendaraan (/kendaraan) dapat diakses dan tampil", async () => {
            await page.goto(`${frontendUrl}/kendaraan`, { waitUntil: "networkidle" });
            await page.getByText("Tambah Kendaraan").first().waitFor({ timeout: 10000 });
        });

        it("halaman Booking (/booking) dapat diakses dan memuat UI booking", async () => {
            await page.goto(`${frontendUrl}/booking`, { waitUntil: "networkidle" });
            await page.waitForTimeout(1000);
            const bodyText = await page.locator("body").innerText();
            expect(bodyText.length).toBeGreaterThan(20);
        });

        it("halaman Lokasi Bengkel (/lokasi-bengkel) menampilkan daftar bengkel", async () => {
            await page.goto(`${frontendUrl}/lokasi-bengkel`, { waitUntil: "networkidle" });
            await page.getByText(/AutoCare|Bengkel/i).first().waitFor({ timeout: 10000 });
        });

        it("halaman Riwayat Servis (/riwayat-servis) dan Notifikasi (/notifikasi) dapat diakses", async () => {
            await page.goto(`${frontendUrl}/riwayat-servis`, { waitUntil: "networkidle" });
            await page.waitForTimeout(800);
            expect(await page.locator("body").innerText()).not.toBe("");

            await page.goto(`${frontendUrl}/notifikasi`, { waitUntil: "networkidle" });
            await page.waitForTimeout(800);
            expect(await page.locator("body").innerText()).not.toBe("");
        });
    });

    // =========================================================
    // 4. PROFIL & LOGOUT
    // =========================================================
    describe("4. Halaman Profil & Logout (/profil)", () => {
        it("menampilkan data profil customer dan melakukan logout via modal konfirmasi", async () => {
            await page.goto(`${frontendUrl}/profil`, { waitUntil: "networkidle" });
            await page.getByText(customerEmail).first().waitFor({ timeout: 10000 });

            await page.getByText("Logout", { exact: true }).first().click();
            await page.getByText("Yakin ingin keluar?").waitFor({ timeout: 5000 });
            await page.getByText("Ya, Logout").click();

            await page.waitForFunction(
                () => window.location.pathname.includes("/logout-animation") || window.location.pathname.includes("/login"),
                null,
                { timeout: 15000 }
            );
        });
    });

    // =========================================================
    // 5. ADMIN PORTAL (UNIFIED LOGIN -> DASHBOARD & MODUL ADMIN)
    // =========================================================
    describe("5. Admin Portal (/admin/login -> /admin/dashboard)", () => {
        it("mengakses /admin/login mengarahkan ke /login dan login admin masuk ke /admin/dashboard", async () => {
            await page.goto(`${frontendUrl}/admin/login`, { waitUntil: "networkidle" });
            await page.waitForFunction(() => window.location.pathname.includes("/login"), null, { timeout: 10000 });

            await page.getByPlaceholder("Email/No. Handphone").fill(adminEmail);
            await page.getByPlaceholder("Password").fill(adminPassword);
            await page.getByText("Masuk", { exact: true }).last().click();

            await page.waitForFunction(() => window.location.pathname.includes("/admin/dashboard"), null, { timeout: 15000 });
            await page.getByText("Dashboard Overview").waitFor({ timeout: 10000 });
            await page.getByText("Total Pelanggan").waitFor({ timeout: 5000 });
            await page.getByText("Total Booking").waitFor({ timeout: 5000 });
        });

        it("halaman admin lainnya (/admin/users, /bookings, /services, /payments) dapat diakses", async () => {
            for (const route of ["/admin/users", "/admin/bookings", "/admin/services", "/admin/payments"]) {
                await page.goto(`${frontendUrl}${route}`, { waitUntil: "networkidle" });
                await page.waitForTimeout(800);
                const bodyText = await page.locator("body").innerText();
                expect(bodyText.length).toBeGreaterThan(20);
            }
        });
    });
});
