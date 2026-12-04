import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from "react-native";
import AdminConfirmModal from "../../components/admin/AdminConfirmModal";
import AdminLayout from "../../components/admin/AdminLayout";
import BookingFloatingToast from "../../components/admin/BookingFloatingToast";
import { adminApi } from "../../services/adminApi";

export default function AdminSettingsScreen() {
    const { width } = useWindowDimensions();
    const isMobile = width < 768;

    // Current logged-in admin
    const [currentAdmin, setCurrentAdmin] = useState(null);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);

    // Tab state: "admins" (default) or "system"
    const [activeTab, setActiveTab] = useState("admins");

    // Loading states
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Multi-Admin state
    const [admins, setAdmins] = useState([]);
    const [adminModalVisible, setAdminModalVisible] = useState(false);
    const [editingAdmin, setEditingAdmin] = useState(null); // null = create, object = edit
    const [modalSessionKey, setModalSessionKey] = useState(0);

    // Form inputs for Admin (Create / Edit)
    const [formNama, setFormNama] = useState("");
    const [formEmail, setFormEmail] = useState("");
    const [formPhone, setFormPhone] = useState("");
    const [formStatus, setFormStatus] = useState("aktif");
    const [formPassword, setFormPassword] = useState("");
    const [formRole, setFormRole] = useState("admin");
    const [formCabang, setFormCabang] = useState("AutoCare Cikarang");
    const [showPassword, setShowPassword] = useState(false);
    const [formSubmitting, setFormSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    // Toggle / Delete Confirmation Modal state
    const [confirmModalVisible, setConfirmModalVisible] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null); // 'toggle' | 'delete'
    const [targetAdmin, setTargetAdmin] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    // System Settings state
    const [workshopName, setWorkshopName] = useState("");
    const [workshopAddress, setWorkshopAddress] = useState("");
    const [adminName, setAdminName] = useState("");
    const [adminPhone, setAdminPhone] = useState("");
    const [savingSettings, setSavingSettings] = useState(false);

    // Floating Toast Notification
    const [toast, setToast] = useState({ visible: false, type: "success", message: "", key: 0 });

    const showFeedback = (type, message) => {
        setToast((prev) => ({
            visible: true,
            type,
            message,
            key: prev.key + 1,
        }));
    };

    // Load both Admins and Settings
    const loadData = useCallback(async () => {
        try {
            const stored = await adminApi.getStoredAdmin();
            if (stored) {
                setCurrentAdmin(stored);
                setIsSuperAdmin(stored.role === "super_admin");
            }

            // Verify with /me
            try {
                const meRes = await adminApi.getMe();
                if (meRes.success && meRes.admin) {
                    const freshRole = String(meRes.admin.role || "").trim().toLowerCase();
                    const normalized = { ...meRes.admin, role: freshRole };
                    setCurrentAdmin(normalized);
                    setIsSuperAdmin(freshRole === "super_admin");
                    if (freshRole !== "super_admin") {
                        // Admin biasa tidak boleh mengakses halaman settings
                        setLoading(false);
                        return;
                    }
                }
            } catch (_) { }

            // Load admins list
            const adminsRes = await adminApi.getAdmins();
            if (adminsRes.success) {
                setAdmins(adminsRes.data || []);
            }

            // Load system settings
            const settingsRes = await adminApi.getSettings();
            if (settingsRes.success && settingsRes.data) {
                setWorkshopName(settingsRes.data.nama_autocare || "AutoCare Service Center");
                setWorkshopAddress(settingsRes.data.alamat_autocare || "");
                setAdminName(settingsRes.data.nama_admin || "");
                setAdminPhone(settingsRes.data.kontak_admin || "");
            }
        } catch (err) {
            console.error("Load settings error:", err);
            showFeedback("error", err.message || "Gagal memuat data pengaturan");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    // Close Modal cleanly
    const handleCloseAdminModal = () => {
        if (formSubmitting) return;
        setAdminModalVisible(false);
        setFormError("");
        setShowPassword(false);
    };

    // Open Modal for Create
    const handleOpenCreateModal = () => {
        setEditingAdmin(null);
        setFormNama("");
        setFormEmail("");
        setFormPhone("");
        setFormPassword("");
        setFormRole("admin");
        setFormCabang("AutoCare Cikarang");
        setFormStatus("aktif");
        setShowPassword(false);
        setFormError("");
        setFormSubmitting(false);
        setModalSessionKey((k) => k + 1);
        setAdminModalVisible(true);
    };

    // Open Modal for Edit
    const handleOpenEditModal = (admin) => {
        setEditingAdmin(admin);
        setFormNama(admin.nama || "");
        setFormEmail(admin.email || "");
        setFormPhone(admin.no_hp || admin.kontak || "");
        setFormPassword(""); // Kosongkan password saat edit kecuali ingin diganti
        setFormRole(admin.role || "admin");
        setFormCabang(admin.cabang_bengkel || "AutoCare Cikarang");
        setFormStatus(admin.status || (admin.is_active === 0 ? "nonaktif" : "aktif"));
        setShowPassword(false);
        setFormError("");
        setFormSubmitting(false);
        setModalSessionKey((k) => k + 1);
        setAdminModalVisible(true);
    };

    // Submit Create or Edit Admin
    const handleSaveAdmin = async () => {
        const cleanNama = formNama.trim();
        const cleanEmail = formEmail.trim().toLowerCase();
        const cleanPhone = formPhone.trim();
        const cleanPassword = formPassword.trim();
        const cleanCabang = formCabang.trim() || "AutoCare Cikarang";

        if (!cleanNama || cleanNama.length < 2) {
            setFormError("Nama lengkap wajib diisi (minimal 2 karakter).");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!cleanEmail || !emailRegex.test(cleanEmail)) {
            setFormError("Format email administrator tidak valid.");
            return;
        }

        if (cleanPhone) {
            const digitsOnly = cleanPhone.replace(/[\s\-+()]/g, "");
            if (!/^\d{8,15}$/.test(digitsOnly)) {
                setFormError("Nomor Handphone / WhatsApp harus berupa angka valid (8–15 digit).");
                return;
            }
        }

        if (!editingAdmin) {
            if (!cleanPassword) {
                setFormError("Password sementara wajib diisi untuk administrator baru.");
                return;
            }
            if (cleanPassword.length < 6) {
                setFormError("Password sementara minimal 6 karakter.");
                return;
            }
        } else if (cleanPassword && cleanPassword.length < 6) {
            setFormError("Password baru minimal 6 karakter.");
            return;
        }

        if (formRole !== "super_admin" && formRole !== "admin") {
            setFormError("Hak akses (role) tidak valid.");
            return;
        }

        try {
            setFormSubmitting(true);
            setFormError("");

            if (editingAdmin) {
                // Update
                const payload = {
                    nama: cleanNama,
                    email: cleanEmail,
                    no_hp: cleanPhone,
                    role: formRole,
                    cabang_bengkel: cleanCabang,
                    status: formStatus,
                    is_active: formStatus === "aktif" ? 1 : 0,
                };
                if (cleanPassword) {
                    payload.password = cleanPassword;
                }

                const res = await adminApi.updateAdmin(editingAdmin.id, payload);
                if (res.success) {
                    setFormSubmitting(false);
                    setAdminModalVisible(false);
                    setFormPassword("");
                    showFeedback("success", res.message || "Akun admin berhasil diperbarui");
                    loadData();
                } else {
                    setFormError(res.message || "Gagal memperbarui admin");
                }
            } else {
                // Create
                const payload = {
                    nama: cleanNama,
                    email: cleanEmail,
                    no_hp: cleanPhone,
                    password: cleanPassword,
                    role: formRole,
                    cabang_bengkel: cleanCabang,
                    status: formStatus,
                };

                const res = await adminApi.createAdmin(payload);
                if (res.success) {
                    setFormSubmitting(false);
                    setAdminModalVisible(false);
                    setFormNama("");
                    setFormEmail("");
                    setFormPhone("");
                    setFormPassword("");
                    showFeedback("success", res.message || "Admin baru berhasil ditambahkan");
                    if (res.data) {
                        setAdmins((prev) => [...prev, res.data]);
                    }
                    loadData();
                } else {
                    setFormError(res.message || "Gagal membuat admin baru");
                }
            }
        } catch (err) {
            setFormError(err.message || "Terjadi kesalahan saat memproses data");
        } finally {
            setFormSubmitting(false);
        }
    };

    // Confirm Toggle Active/Inactive
    const handlePromptToggleStatus = (admin) => {
        if (Number(admin.id) === Number(currentAdmin?.id)) {
            showFeedback("error", "Anda tidak dapat menonaktifkan akun Super Admin Anda sendiri.");
            return;
        }
        setTargetAdmin(admin);
        setConfirmAction("toggle");
        setConfirmModalVisible(true);
    };

    // Confirm Delete
    const handlePromptDelete = (admin) => {
        if (Number(admin.id) === Number(currentAdmin?.id)) {
            showFeedback("error", "Anda tidak dapat menghapus akun Super Admin Anda sendiri.");
            return;
        }
        setTargetAdmin(admin);
        setConfirmAction("delete");
        setConfirmModalVisible(true);
    };

    const handleExecuteConfirm = async () => {
        if (!targetAdmin) return;
        try {
            setActionLoading(true);
            if (confirmAction === "toggle") {
                const res = await adminApi.toggleAdminStatus(targetAdmin.id);
                if (res.success) {
                    setConfirmModalVisible(false);
                    showFeedback("success", res.message);
                    loadData();
                } else {
                    showFeedback("error", res.message || "Gagal mengubah status admin");
                }
            } else if (confirmAction === "delete") {
                const res = await adminApi.deleteAdmin(targetAdmin.id);
                if (res.success) {
                    setConfirmModalVisible(false);
                    showFeedback("success", res.message || "Akun admin berhasil dihapus");
                    setAdmins((prev) => prev.filter((a) => Number(a.id) !== Number(targetAdmin.id)));
                    loadData();
                } else {
                    showFeedback("error", res.message || "Gagal menghapus admin");
                }
            }
        } catch (err) {
            showFeedback("error", err.message || "Terjadi kesalahan aksi");
        } finally {
            setActionLoading(false);
        }
    };

    // Save System Settings
    const handleSaveSystemSettings = async () => {
        try {
            setSavingSettings(true);
            const res = await adminApi.updateSettings({
                nama_admin: adminName.trim(),
                kontak_admin: adminPhone.trim(),
                nama_autocare: workshopName.trim(),
                alamat_autocare: workshopAddress.trim(),
            });

            if (res.success) {
                showFeedback("success", "Pengaturan profil bengkel berhasil disimpan!");
            } else {
                showFeedback("error", res.message || "Gagal menyimpan pengaturan");
            }
        } catch (err) {
            showFeedback("error", err.message || "Terjadi kesalahan saat menyimpan");
        } finally {
            setSavingSettings(false);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    // Restricted Access View for Non-Super Admin
    if (!loading && !isSuperAdmin) {
        return (
            <AdminLayout
                title="Akses Dibatasi"
                subtitle="Halaman ini hanya dapat diakses oleh Super Admin"
            >
                <View style={styles.accessDeniedCard}>
                    <View style={styles.accessDeniedIconWrapper}>
                        <Ionicons name="shield-outline" size={48} color="#C8102E" />
                    </View>
                    <Text style={styles.accessDeniedTitle}>Khusus Super Administrator</Text>
                    <Text style={styles.accessDeniedDesc}>
                        Akun Anda memiliki hak akses Administrator Operasional. Menu Pengaturan Sistem dan Manajemen Akun Admin dilindungi khusus untuk Super Admin guna menjaga integritas dan keamanan sistem AutoCare.
                    </Text>
                    <TouchableOpacity
                        style={styles.backDashboardBtn}
                        onPress={() => router.push("/admin/dashboard")}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="grid-outline" size={18} color="#FFFFFF" />
                        <Text style={styles.backDashboardBtnText}>Kembali ke Dashboard</Text>
                    </TouchableOpacity>
                </View>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout
            title="Pengaturan & Manajemen Admin"
            subtitle="Kelola akun multi-admin, pembagian peran Super Admin, dan konfigurasi bengkel"
            onRefresh={handleRefresh}
            refreshing={refreshing}
        >
            <View style={[styles.container, isMobile && styles.containerMobile]}>
                {/* TABS NAVIGATION */}
                <View style={[styles.tabBar, isMobile && styles.tabBarMobile]}>
                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            isMobile && styles.tabButtonMobile,
                            activeTab === "admins" && styles.tabButtonActive,
                        ]}
                        onPress={() => setActiveTab("admins")}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="people-outline"
                            size={isMobile ? 16 : 18}
                            color={activeTab === "admins" ? "#C8102E" : "#6B7280"}
                        />
                        <Text
                            style={[
                                styles.tabButtonText,
                                isMobile && styles.tabButtonTextMobile,
                                activeTab === "admins" && styles.tabButtonTextActive,
                            ]}
                            numberOfLines={2}
                        >
                            Manajemen Akun Admin ({admins.length})
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            isMobile && styles.tabButtonMobile,
                            activeTab === "system" && styles.tabButtonActive,
                        ]}
                        onPress={() => setActiveTab("system")}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="business-outline"
                            size={isMobile ? 16 : 18}
                            color={activeTab === "system" ? "#C8102E" : "#6B7280"}
                        />
                        <Text
                            style={[
                                styles.tabButtonText,
                                isMobile && styles.tabButtonTextMobile,
                                activeTab === "system" && styles.tabButtonTextActive,
                            ]}
                            numberOfLines={2}
                        >
                            Profil & Kontak Bengkel
                        </Text>
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <View style={styles.centerContainer}>
                        <ActivityIndicator size="large" color="#C8102E" />
                    </View>
                ) : (
                    <ScrollView
                        style={styles.scrollArea}
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
                    >
                        {/* ================================================= */}
                        {/* TAB 1: MANAJEMEN AKUN ADMIN                       */}
                        {/* ================================================= */}
                        {activeTab === "admins" ? (
                            <View style={styles.tabSection}>
                                {/* TOP ACTION BAR */}
                                <View style={[styles.sectionHeaderRow, isMobile && styles.sectionHeaderRowMobile]}>
                                    <View style={styles.sectionHeaderTextWrap}>
                                        <Text style={styles.sectionTitle}>Daftar Administrator AutoCare</Text>
                                        <Text style={styles.sectionSubtitle}>
                                            Hak akses tingkat tinggi terproteksi dengan pembagian peran Super Admin & Admin
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.addAdminBtn, isMobile && styles.addAdminBtnMobile]}
                                        onPress={handleOpenCreateModal}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
                                        <Text style={styles.addAdminBtnText}>+ Tambah Admin Baru</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* ADMINS LIST: MOBILE CARDS OR DESKTOP TABLE */}
                                {isMobile ? (
                                    <View style={styles.mobileList}>
                                        {admins.length === 0 ? (
                                            <View style={styles.emptyCard}>
                                                <Text style={styles.emptyText}>Belum ada data administrator.</Text>
                                            </View>
                                        ) : (
                                            admins.map((adm) => {
                                                const isSelf = Number(adm.id) === Number(currentAdmin?.id);
                                                const isSuper = adm.role === "super_admin";
                                                const isActive = adm.status === "aktif" && adm.is_active !== 0;

                                                return (
                                                    <View key={adm.id} style={styles.mobileCard}>
                                                        <View style={styles.mobileCardHeader}>
                                                            <View style={styles.mobileIdentityRow}>
                                                                <View
                                                                    style={[
                                                                        styles.adminAvatar,
                                                                        isSuper ? styles.adminAvatarSuper : styles.adminAvatarRegular,
                                                                    ]}
                                                                >
                                                                    <Text style={styles.adminAvatarText}>
                                                                        {(adm.nama || "A").charAt(0).toUpperCase()}
                                                                    </Text>
                                                                </View>
                                                                <View style={styles.mobileIdentityText}>
                                                                    <Text style={styles.adminNameText} numberOfLines={1}>
                                                                        {adm.nama} {isSelf ? "(Anda)" : ""}
                                                                    </Text>
                                                                    <Text style={styles.adminSubText} numberOfLines={1}>
                                                                        ID #{adm.id} • Dibuat {formatDate(adm.created_at)}
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                            <View
                                                                style={[
                                                                    styles.statusBadge,
                                                                    isActive ? styles.statusBadgeActive : styles.statusBadgeInactive,
                                                                ]}
                                                            >
                                                                <View
                                                                    style={[
                                                                        styles.statusDot,
                                                                        isActive ? styles.statusDotActive : styles.statusDotInactive,
                                                                    ]}
                                                                />
                                                                <Text
                                                                    style={[
                                                                        styles.statusText,
                                                                        isActive ? styles.statusTextActive : styles.statusTextInactive,
                                                                    ]}
                                                                >
                                                                    {isActive ? "Aktif" : "Nonaktif"}
                                                                </Text>
                                                            </View>
                                                        </View>

                                                        <View style={styles.mobileMetaList}>
                                                            <View style={styles.mobileMetaRow}>
                                                                <Ionicons name="mail-outline" size={14} color="#6B7280" />
                                                                <Text style={styles.mobileMetaText} numberOfLines={1}>
                                                                    {adm.email}
                                                                </Text>
                                                            </View>
                                                            <View style={styles.mobileMetaRow}>
                                                                <Ionicons name="business-outline" size={14} color="#6B7280" />
                                                                <Text style={styles.mobileMetaText} numberOfLines={1}>
                                                                    {adm.cabang_bengkel || "AutoCare Cikarang"}
                                                                </Text>
                                                            </View>
                                                            <View style={styles.mobileMetaRow}>
                                                                <View
                                                                    style={[
                                                                        styles.roleBadge,
                                                                        isSuper ? styles.roleBadgeSuper : styles.roleBadgeAdmin,
                                                                    ]}
                                                                >
                                                                    <Ionicons
                                                                        name={isSuper ? "shield-checkmark" : "person"}
                                                                        size={12}
                                                                        color={isSuper ? "#7C3AED" : "#2563EB"}
                                                                    />
                                                                    <Text
                                                                        style={[
                                                                            styles.roleText,
                                                                            isSuper ? styles.roleTextSuper : styles.roleTextAdmin,
                                                                        ]}
                                                                    >
                                                                        {isSuper ? "Super Admin" : "Admin"}
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                        </View>

                                                        <View style={styles.mobileActionRow}>
                                                            <TouchableOpacity
                                                                style={styles.mobileEditBtn}
                                                                onPress={() => handleOpenEditModal(adm)}
                                                                activeOpacity={0.7}
                                                            >
                                                                <Ionicons name="create-outline" size={15} color="#2563EB" />
                                                                <Text style={styles.mobileEditBtnText}>Edit</Text>
                                                            </TouchableOpacity>

                                                            <TouchableOpacity
                                                                style={[
                                                                    styles.toggleStatusBtn,
                                                                    styles.mobileToggleBtn,
                                                                    isSelf && styles.actionBtnDisabled,
                                                                    isActive ? styles.toggleStatusDeactivate : styles.toggleStatusActivate,
                                                                ]}
                                                                onPress={() => handlePromptToggleStatus(adm)}
                                                                disabled={isSelf}
                                                                activeOpacity={0.7}
                                                            >
                                                                <Ionicons
                                                                    name={isActive ? "pause-circle-outline" : "play-circle-outline"}
                                                                    size={15}
                                                                    color={isActive ? "#D97706" : "#059669"}
                                                                />
                                                                <Text
                                                                    style={[
                                                                        styles.toggleStatusText,
                                                                        isActive ? styles.toggleTextDeactivate : styles.toggleTextActivate,
                                                                    ]}
                                                                >
                                                                    {isActive ? "Nonaktifkan" : "Aktifkan"}
                                                                </Text>
                                                            </TouchableOpacity>

                                                            {!isSelf ? (
                                                                <TouchableOpacity
                                                                    style={[styles.actionIconBtn, styles.deleteActionBtn]}
                                                                    onPress={() => handlePromptDelete(adm)}
                                                                    activeOpacity={0.7}
                                                                    accessibilityLabel="Hapus Akun Admin"
                                                                >
                                                                    <Ionicons name="trash-outline" size={16} color="#DC2626" />
                                                                </TouchableOpacity>
                                                            ) : null}
                                                        </View>
                                                    </View>
                                                );
                                            })
                                        )}
                                    </View>
                                ) : (
                                <View style={styles.tableCard}>
                                    <ScrollView
                                        horizontal
                                        showsHorizontalScrollIndicator={false}
                                        style={styles.tableScroll}
                                        contentContainerStyle={styles.tableScrollContent}
                                    >
                                        <View style={styles.table}>
                                            <View style={styles.tableHeader}>
                                                <Text style={[styles.th, styles.colAdminName]}>NAMA ADMINISTRATOR</Text>
                                                <Text style={[styles.th, styles.colAdminEmail]}>EMAIL LOGIN</Text>
                                                <Text style={[styles.th, styles.colAdminRole]}>PERAN (ROLE)</Text>
                                                <Text style={[styles.th, styles.colAdminBranch]}>CABANG BENGKEL</Text>
                                                <Text style={[styles.th, styles.colAdminStatus]}>STATUS</Text>
                                                <Text style={[styles.th, styles.colAdminAction, { textAlign: "center" }]}>
                                                    AKSI
                                                </Text>
                                            </View>

                                            {admins.map((adm) => {
                                                const isSelf = Number(adm.id) === Number(currentAdmin?.id);
                                                const isSuper = adm.role === "super_admin";
                                                const isActive = adm.status === "aktif" && adm.is_active !== 0;

                                                return (
                                                    <View key={adm.id} style={styles.tableRow}>
                                                        {/* NAMA */}
                                                        <View style={styles.colAdminName}>
                                                            <View style={styles.nameRow}>
                                                                <View
                                                                    style={[
                                                                        styles.adminAvatar,
                                                                        isSuper ? styles.adminAvatarSuper : styles.adminAvatarRegular,
                                                                    ]}
                                                                >
                                                                    <Text style={styles.adminAvatarText}>
                                                                        {(adm.nama || "A").charAt(0).toUpperCase()}
                                                                    </Text>
                                                                </View>
                                                                <View style={{ flex: 1 }}>
                                                                    <Text style={styles.adminNameText} numberOfLines={1}>
                                                                        {adm.nama} {isSelf ? "(Anda)" : ""}
                                                                    </Text>
                                                                    <Text style={styles.adminSubText} numberOfLines={1}>
                                                                        ID #{adm.id} • Dibuat {formatDate(adm.created_at)}
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                        </View>

                                                        {/* EMAIL */}
                                                        <View style={styles.colAdminEmail}>
                                                            <Text style={styles.tdText} numberOfLines={1}>
                                                                {adm.email}
                                                            </Text>
                                                        </View>

                                                        {/* ROLE */}
                                                        <View style={styles.colAdminRole}>
                                                            <View
                                                                style={[
                                                                    styles.roleBadge,
                                                                    isSuper ? styles.roleBadgeSuper : styles.roleBadgeAdmin,
                                                                ]}
                                                            >
                                                                <Ionicons
                                                                    name={isSuper ? "shield-checkmark" : "person"}
                                                                    size={12}
                                                                    color={isSuper ? "#7C3AED" : "#2563EB"}
                                                                />
                                                                <Text
                                                                    style={[
                                                                        styles.roleText,
                                                                        isSuper ? styles.roleTextSuper : styles.roleTextAdmin,
                                                                    ]}
                                                                >
                                                                    {isSuper ? "Super Admin" : "Admin"}
                                                                </Text>
                                                            </View>
                                                        </View>

                                                        {/* CABANG */}
                                                        <View style={styles.colAdminBranch}>
                                                            <Text style={styles.tdText} numberOfLines={1}>
                                                                {adm.cabang_bengkel || "AutoCare Cikarang"}
                                                            </Text>
                                                        </View>

                                                        {/* STATUS */}
                                                        <View style={styles.colAdminStatus}>
                                                            <View
                                                                style={[
                                                                    styles.statusBadge,
                                                                    isActive ? styles.statusBadgeActive : styles.statusBadgeInactive,
                                                                ]}
                                                            >
                                                                <View
                                                                    style={[
                                                                        styles.statusDot,
                                                                        isActive ? styles.statusDotActive : styles.statusDotInactive,
                                                                    ]}
                                                                />
                                                                <Text
                                                                    style={[
                                                                        styles.statusText,
                                                                        isActive ? styles.statusTextActive : styles.statusTextInactive,
                                                                    ]}
                                                                >
                                                                    {isActive ? "Aktif" : "Nonaktif"}
                                                                </Text>
                                                            </View>
                                                        </View>

                                                        {/* AKSI */}
                                                        <View style={[styles.actionCell, styles.colAdminAction]}>
                                                            {/* EDIT BUTTON */}
                                                            <TouchableOpacity
                                                                style={styles.actionIconBtn}
                                                                onPress={() => handleOpenEditModal(adm)}
                                                                activeOpacity={0.7}
                                                                accessibilityLabel="Edit Akun Admin"
                                                            >
                                                                <Ionicons name="create-outline" size={16} color="#2563EB" />
                                                            </TouchableOpacity>

                                                            {/* TOGGLE STATUS BUTTON */}
                                                            <TouchableOpacity
                                                                style={[
                                                                    styles.toggleStatusBtn,
                                                                    isSelf && styles.actionBtnDisabled,
                                                                    isActive ? styles.toggleStatusDeactivate : styles.toggleStatusActivate,
                                                                ]}
                                                                onPress={() => handlePromptToggleStatus(adm)}
                                                                disabled={isSelf}
                                                                activeOpacity={0.7}
                                                                accessibilityLabel={isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"}
                                                            >
                                                                <Ionicons
                                                                    name={isActive ? "pause-circle-outline" : "play-circle-outline"}
                                                                    size={14}
                                                                    color={isActive ? "#D97706" : "#059669"}
                                                                />
                                                                <Text
                                                                    style={[
                                                                        styles.toggleStatusText,
                                                                        isActive ? styles.toggleTextDeactivate : styles.toggleTextActivate,
                                                                    ]}
                                                                >
                                                                    {isActive ? "Nonaktifkan" : "Aktifkan"}
                                                                </Text>
                                                            </TouchableOpacity>

                                                            {/* DELETE BUTTON */}
                                                            {!isSelf ? (
                                                                <TouchableOpacity
                                                                    style={[styles.actionIconBtn, styles.deleteActionBtn]}
                                                                    onPress={() => handlePromptDelete(adm)}
                                                                    activeOpacity={0.7}
                                                                    accessibilityLabel="Hapus Akun Admin"
                                                                >
                                                                    <Ionicons name="trash-outline" size={16} color="#DC2626" />
                                                                </TouchableOpacity>
                                                            ) : null}
                                                        </View>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    </ScrollView>
                                </View>
                                )}
                            </View>
                        ) : null}

                        {/* ================================================= */}
                        {/* TAB 2: PROFIL & KONTAK BENGKEL                     */}
                        {/* ================================================= */}
                        {activeTab === "system" ? (
                            <View style={styles.tabSection}>
                                <View style={[styles.card, isMobile && styles.cardMobile]}>
                                    <Text style={styles.cardHeaderTitle}>Profil Pusat Servis AutoCare</Text>
                                    <Text style={styles.cardHeaderSubtitle}>
                                        Data identitas resmi bengkel yang tercetak pada faktur, invoice, dan jadwal booking
                                    </Text>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Nama Bengkel / Service Center</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="AutoCare Service Center"
                                            placeholderTextColor="#9CA3AF"
                                            value={workshopName}
                                            onChangeText={setWorkshopName}
                                        />
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Alamat Lengkap Bengkel</Text>
                                        <TextInput
                                            style={[styles.input, { height: 75, textAlignVertical: "top" }]}
                                            placeholder="Jl. Raya Otomotif No. 123, Cikarang, Jawa Barat"
                                            placeholderTextColor="#9CA3AF"
                                            multiline
                                            value={workshopAddress}
                                            onChangeText={setWorkshopAddress}
                                        />
                                    </View>
                                </View>

                                <View style={[styles.card, isMobile && styles.cardMobile]}>
                                    <Text style={styles.cardHeaderTitle}>Kontak Layanan Utama</Text>
                                    <Text style={styles.cardHeaderSubtitle}>
                                        Nomor pusat bantuan dan nama penanggung jawab operasional AutoCare
                                    </Text>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Nama Penanggung Jawab / Admin Operasional</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Administrator AutoCare"
                                            placeholderTextColor="#9CA3AF"
                                            value={adminName}
                                            onChangeText={setAdminName}
                                        />
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Nomor Kontak Layanan (WhatsApp / Hotline)</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="081234567890"
                                            placeholderTextColor="#9CA3AF"
                                            keyboardType="phone-pad"
                                            value={adminPhone}
                                            onChangeText={setAdminPhone}
                                        />
                                    </View>

                                    <TouchableOpacity
                                        style={styles.saveBtn}
                                        onPress={handleSaveSystemSettings}
                                        disabled={savingSettings}
                                        activeOpacity={0.8}
                                    >
                                        {savingSettings ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <>
                                                <Ionicons name="save-outline" size={18} color="#FFFFFF" />
                                                <Text style={styles.saveBtnText}>Simpan Pengaturan Bengkel</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : null}
                    </ScrollView>
                )}
            </View>

            {/* ================================================= */}
            {/* CREATE / EDIT ADMIN MODAL                         */}
            {/* ================================================= */}
            <Modal
                visible={adminModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={handleCloseAdminModal}
            >
                <View style={[styles.modalOverlay, isMobile && { padding: 12 }]}>
                    <Pressable
                        style={StyleSheet.absoluteFill}
                        onPress={handleCloseAdminModal}
                    />
                    <View style={styles.modalCard} key={`admin-form-${modalSessionKey}`}>
                        {/* MODAL HEADER */}
                        <View style={styles.modalHeader}>
                            <View style={styles.modalHeaderTitleRow}>
                                <View style={styles.modalIconWrap}>
                                    <Ionicons
                                        name={editingAdmin ? "create-outline" : "person-add-outline"}
                                        size={20}
                                        color="#C8102E"
                                    />
                                </View>
                                <View style={{ flexShrink: 1 }}>
                                    <Text style={styles.modalTitle}>
                                        {editingAdmin ? "Edit Akun Administrator" : "Tambah Administrator Baru"}
                                    </Text>
                                    <Text style={styles.modalSubtitle}>
                                        {editingAdmin
                                            ? `Perbarui profil atau role untuk ${editingAdmin.nama}`
                                            : "Buat akun admin operasional atau Super Admin baru"}
                                    </Text>
                                </View>
                            </View>
                            <TouchableOpacity
                                onPress={handleCloseAdminModal}
                                disabled={formSubmitting}
                                style={styles.modalCloseBtn}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>

                        {/* FORM ERROR */}
                        {formError ? (
                            <View style={styles.modalErrorBox}>
                                <Ionicons name="alert-circle" size={16} color="#DC2626" />
                                <Text style={styles.modalErrorText}>{formError}</Text>
                            </View>
                        ) : null}

                        {/* FORM BODY */}
                        <ScrollView
                            style={styles.modalBody}
                            contentContainerStyle={styles.modalBodyContent}
                            showsVerticalScrollIndicator={true}
                            keyboardShouldPersistTaps="handled"
                        >
                            {/* Hidden decoy inputs on Web to prevent browser password manager from autofilling Phone & Password */}
                            {Platform.OS === "web" ? (
                                <div
                                    aria-hidden="true"
                                    style={{
                                        position: "absolute",
                                        width: 0,
                                        height: 0,
                                        overflow: "hidden",
                                        opacity: 0,
                                        pointerEvents: "none",
                                    }}
                                >
                                    <input type="text" name="prevent_autofill_username" autoComplete="username" tabIndex={-1} readOnly value="" />
                                    <input type="password" name="prevent_autofill_password" autoComplete="current-password" tabIndex={-1} readOnly value="" />
                                </div>
                            ) : null}

                            {/* NAMA */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>
                                    Nama Lengkap <Text style={{ color: "#DC2626" }}>*</Text>
                                </Text>
                                <TextInput
                                    style={styles.modalInput}
                                    placeholder="Contoh: Budi Santoso"
                                    placeholderTextColor="#9CA3AF"
                                    autoComplete="off"
                                    autoCorrect={false}
                                    textContentType="none"
                                    value={formNama}
                                    onChangeText={(val) => {
                                        setFormNama(val);
                                        if (formError) setFormError("");
                                    }}
                                />
                            </View>

                            {/* EMAIL */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>
                                    Email Administrator <Text style={{ color: "#DC2626" }}>*</Text>
                                </Text>
                                <TextInput
                                    style={styles.modalInput}
                                    placeholder="admin@autocare.com"
                                    placeholderTextColor="#9CA3AF"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoComplete="off"
                                    autoCorrect={false}
                                    textContentType="none"
                                    value={formEmail}
                                    onChangeText={(val) => {
                                        setFormEmail(val);
                                        if (formError) setFormError("");
                                    }}
                                />
                            </View>

                            {/* NOMOR TELEPON / WHATSAPP */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>Nomor Handphone / WhatsApp</Text>
                                <TextInput
                                    style={styles.modalInput}
                                    placeholder="Contoh: 081234567890"
                                    placeholderTextColor="#9CA3AF"
                                    keyboardType="phone-pad"
                                    autoCapitalize="none"
                                    autoComplete="off"
                                    autoCorrect={false}
                                    textContentType="none"
                                    value={formPhone}
                                    onChangeText={(val) => {
                                        // Hanya izinkan karakter nomor telepon yang valid
                                        const sanitized = val.replace(/[^0-9+\-\s]/g, "");
                                        setFormPhone(sanitized);
                                        if (formError) setFormError("");
                                    }}
                                />
                            </View>

                            {/* PASSWORD */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>
                                    {editingAdmin ? "Password Baru (Opsional)" : "Password Sementara"}{" "}
                                    {!editingAdmin && <Text style={{ color: "#DC2626" }}>*</Text>}
                                </Text>
                                <View style={styles.passwordWrapper}>
                                    <TextInput
                                        style={styles.passwordInput}
                                        placeholder={editingAdmin ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter"}
                                        placeholderTextColor="#9CA3AF"
                                        secureTextEntry={!showPassword}
                                        autoComplete="new-password"
                                        autoCorrect={false}
                                        autoCapitalize="none"
                                        textContentType="newPassword"
                                        value={formPassword}
                                        onChangeText={(val) => {
                                            setFormPassword(val);
                                            if (formError) setFormError("");
                                        }}
                                    />
                                    <TouchableOpacity
                                        style={styles.eyeBtn}
                                        onPress={() => setShowPassword(!showPassword)}
                                    >
                                        <Ionicons
                                            name={showPassword ? "eye-off-outline" : "eye-outline"}
                                            size={18}
                                            color="#6B7280"
                                        />
                                    </TouchableOpacity>
                                </View>
                                {editingAdmin ? (
                                    <Text style={styles.helperText}>
                                        Hanya isi kolom password jika ingin mereset password administrator ini.
                                    </Text>
                                ) : null}
                            </View>

                            {/* ROLE SELECTOR */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>
                                    Hak Akses (Role) <Text style={{ color: "#DC2626" }}>*</Text>
                                </Text>
                                <View style={styles.roleGrid}>
                                    {/* SUPER ADMIN OPTION */}
                                    <TouchableOpacity
                                        style={[
                                            styles.roleOptionCard,
                                            formRole === "super_admin" && styles.roleOptionCardSuperActive,
                                        ]}
                                        onPress={() => setFormRole("super_admin")}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.roleOptionHeader}>
                                            <Ionicons
                                                name="shield-checkmark"
                                                size={18}
                                                color={formRole === "super_admin" ? "#7C3AED" : "#6B7280"}
                                            />
                                            <Text
                                                style={[
                                                    styles.roleOptionTitle,
                                                    formRole === "super_admin" && { color: "#7C3AED" },
                                                ]}
                                            >
                                                Super Admin
                                            </Text>
                                            {formRole === "super_admin" ? (
                                                <Ionicons name="checkmark-circle" size={16} color="#7C3AED" />
                                            ) : null}
                                        </View>
                                        <Text style={styles.roleOptionDesc}>
                                            Akses penuh: Kelola akun admin, konfigurasi bengkel, serta seluruh operasional.
                                        </Text>
                                    </TouchableOpacity>

                                    {/* REGULAR ADMIN OPTION */}
                                    <TouchableOpacity
                                        style={[
                                            styles.roleOptionCard,
                                            formRole === "admin" && styles.roleOptionCardAdminActive,
                                            editingAdmin && Number(editingAdmin.id) === Number(currentAdmin?.id) && styles.roleOptionCardDisabled,
                                        ]}
                                        onPress={() => {
                                            if (editingAdmin && Number(editingAdmin.id) === Number(currentAdmin?.id)) {
                                                setFormError("Anda tidak dapat menurunkan peran akun Anda sendiri.");
                                                return;
                                            }
                                            setFormRole("admin");
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.roleOptionHeader}>
                                            <Ionicons
                                                name="person"
                                                size={18}
                                                color={formRole === "admin" ? "#2563EB" : "#6B7280"}
                                            />
                                            <Text
                                                style={[
                                                    styles.roleOptionTitle,
                                                    formRole === "admin" && { color: "#2563EB" },
                                                ]}
                                            >
                                                Admin Operasional
                                            </Text>
                                            {formRole === "admin" ? (
                                                <Ionicons name="checkmark-circle" size={16} color="#2563EB" />
                                            ) : null}
                                        </View>
                                        <Text style={styles.roleOptionDesc}>
                                            Akses harian: Dashboard, Booking Servis, Pembayaran, Riwayat, dan Pelanggan.
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* CABANG BENGKEL */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>Penempatan Cabang Bengkel</Text>
                                <TextInput
                                    style={styles.modalInput}
                                    placeholder="AutoCare Cikarang"
                                    placeholderTextColor="#9CA3AF"
                                    value={formCabang}
                                    onChangeText={setFormCabang}
                                />
                            </View>

                            {/* STATUS AKUN (AKTIF / NONAKTIF) */}
                            <View style={styles.modalFormGroup}>
                                <Text style={styles.modalLabel}>
                                    Status Akun <Text style={{ color: "#DC2626" }}>*</Text>
                                </Text>
                                <View style={styles.statusSelectRow}>
                                    <TouchableOpacity
                                        style={[
                                            styles.statusOption,
                                            formStatus === "aktif" && styles.statusOptionActive,
                                        ]}
                                        onPress={() => setFormStatus("aktif")}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons
                                            name="checkmark-circle-outline"
                                            size={16}
                                            color={formStatus === "aktif" ? "#059669" : "#6B7280"}
                                            style={{ marginRight: 6 }}
                                        />
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                formStatus === "aktif" && { color: "#059669", fontWeight: "700" },
                                            ]}
                                        >
                                            Aktif
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[
                                            styles.statusOption,
                                            formStatus === "nonaktif" && styles.statusOptionActive,
                                            editingAdmin && Number(editingAdmin.id) === Number(currentAdmin?.id) && { opacity: 0.5 },
                                        ]}
                                        onPress={() => {
                                            if (editingAdmin && Number(editingAdmin.id) === Number(currentAdmin?.id)) {
                                                setFormError("Anda tidak dapat menonaktifkan akun Super Admin Anda sendiri.");
                                                return;
                                            }
                                            setFormStatus("nonaktif");
                                        }}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons
                                            name="ban-outline"
                                            size={16}
                                            color={formStatus === "nonaktif" ? "#DC2626" : "#6B7280"}
                                            style={{ marginRight: 6 }}
                                        />
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                formStatus === "nonaktif" && { color: "#DC2626", fontWeight: "700" },
                                            ]}
                                        >
                                            Nonaktif
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </ScrollView>

                        {/* MODAL FOOTER */}
                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.cancelModalBtn}
                                onPress={handleCloseAdminModal}
                                disabled={formSubmitting}
                            >
                                <Text style={styles.cancelModalBtnText}>Batal</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.submitModalBtn, formSubmitting && { opacity: 0.7 }]}
                                onPress={handleSaveAdmin}
                                disabled={formSubmitting}
                                activeOpacity={0.8}
                            >
                                {formSubmitting ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Ionicons
                                            name={editingAdmin ? "save-outline" : "add-circle-outline"}
                                            size={16}
                                            color="#FFFFFF"
                                        />
                                        <Text style={styles.submitModalBtnText}>
                                            {editingAdmin ? "Simpan Perubahan" : "Buat Akun Admin"}
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ================================================= */}
            {/* TOGGLE / DELETE CONFIRMATION MODAL               */}
            {/* ================================================= */}
            <AdminConfirmModal
                visible={confirmModalVisible}
                title={confirmAction === "toggle" ? "Konfirmasi Ubah Status Admin" : "Konfirmasi Hapus Admin"}
                message={
                    confirmAction === "toggle"
                        ? `Apakah Anda yakin ingin ${targetAdmin?.status === "aktif" ? "menonaktifkan" : "mengaktifkan"} akun administrator ${targetAdmin?.nama}?`
                        : `Apakah Anda yakin ingin menghapus akun administrator "${targetAdmin?.nama}" secara permanen? Akun ini akan dihapus dari sistem.`
                }
                confirmText={confirmAction === "toggle" ? (targetAdmin?.status === "aktif" ? "Ya, Nonaktifkan" : "Ya, Aktifkan") : "Ya, Hapus"}
                cancelText="Batal"
                confirmColor={confirmAction === "toggle" ? (targetAdmin?.status === "aktif" ? "#D97706" : "#059669") : "#DC2626"}
                icon={confirmAction === "toggle" ? "alert-circle-outline" : "trash-outline"}
                iconColor={confirmAction === "toggle" ? "#D97706" : "#DC2626"}
                iconBg={confirmAction === "toggle" ? "#FEF3C7" : "#FEE2E2"}
                loading={actionLoading}
                onCancel={() => !actionLoading && setConfirmModalVisible(false)}
                onConfirm={handleExecuteConfirm}
            />

            <BookingFloatingToast
                visible={toast.visible}
                type={toast.type}
                message={toast.message}
                toastKey={toast.key}
                duration={3500}
                onDismiss={() => setToast((prev) => ({ ...prev, visible: false }))}
            />
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        width: "100%",
        minWidth: 0,
        overflow: "hidden",
        boxSizing: "border-box",
    },
    containerMobile: {
        padding: 14,
    },
    centerContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 50,
    },
    scrollArea: {
        flex: 1,
        width: "100%",
    },
    scrollContent: {
        paddingBottom: 30,
        width: "100%",
        flexGrow: 1,
    },
    tabBar: {
        flexDirection: "row",
        backgroundColor: "#F3F4F6",
        borderRadius: 10,
        padding: 4,
        marginBottom: 20,
        gap: 6,
        alignSelf: "flex-start",
        maxWidth: "100%",
        boxSizing: "border-box",
    },
    tabBarMobile: {
        width: "100%",
        alignSelf: "stretch",
        gap: 4,
        marginBottom: 16,
    },
    tabButton: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 8,
        gap: 6,
    },
    tabButtonMobile: {
        flex: 1,
        justifyContent: "center",
        paddingHorizontal: 8,
        paddingVertical: 8,
        minWidth: 0,
    },
    tabButtonActive: {
        backgroundColor: "#FFFFFF",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
    },
    tabButtonText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#6B7280",
    },
    tabButtonTextMobile: {
        fontSize: 11.5,
        flexShrink: 1,
        textAlign: "center",
    },
    tabButtonTextActive: {
        color: "#C8102E",
    },
    tabSection: {
        width: "100%",
    },
    sectionHeaderRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        flexWrap: "wrap",
        gap: 12,
    },
    sectionHeaderRowMobile: {
        flexDirection: "column",
        alignItems: "stretch",
        gap: 10,
    },
    sectionHeaderTextWrap: {
        flex: 1,
        minWidth: 0,
    },
    sectionTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 17,
        fontWeight: "700",
        color: "#111827",
    },
    sectionSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        marginTop: 2,
        flexShrink: 1,
    },
    addAdminBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#C8102E",
        paddingVertical: 9,
        paddingHorizontal: 15,
        borderRadius: 8,
        gap: 6,
    },
    addAdminBtnMobile: {
        width: "100%",
        justifyContent: "center",
        paddingVertical: 11,
    },
    mobileList: {
        gap: 12,
        width: "100%",
    },
    mobileCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 14,
        width: "100%",
        boxSizing: "border-box",
    },
    mobileCardHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        marginBottom: 10,
    },
    mobileIdentityRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        flex: 1,
        minWidth: 0,
    },
    mobileIdentityText: {
        flex: 1,
        minWidth: 0,
    },
    mobileMetaList: {
        gap: 6,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: "#F3F4F6",
    },
    mobileMetaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    mobileMetaText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12.5,
        color: "#374151",
        flex: 1,
    },
    mobileActionRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 8,
        marginTop: 10,
    },
    mobileEditBtn: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#DBEAFE",
        gap: 4,
    },
    mobileEditBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 11.5,
        fontWeight: "600",
        color: "#2563EB",
    },
    mobileToggleBtn: {
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    emptyCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 24,
        alignItems: "center",
    },
    emptyText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#9CA3AF",
    },
    addAdminBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#FFFFFF",
    },
    tableCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        overflow: "hidden",
        width: "100%",
        boxSizing: "border-box",
    },
    tableScroll: {
        width: "100%",
    },
    tableScrollContent: {
        minWidth: "100%",
        flexGrow: 1,
    },
    table: {
        width: "100%",
        minWidth: 920,
    },
    tableHeader: {
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        backgroundColor: "#F9FAFB",
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
        boxSizing: "border-box",
    },
    th: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
        color: "#6B7280",
        letterSpacing: 0.5,
    },
    tableRow: {
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
        boxSizing: "border-box",
    },
    colAdminName: {
        flex: 1.8,
        minWidth: 180,
        paddingRight: 10,
    },
    colAdminEmail: {
        flex: 1.8,
        minWidth: 180,
        paddingRight: 10,
    },
    colAdminRole: {
        flex: 1.3,
        minWidth: 130,
        paddingRight: 10,
    },
    colAdminBranch: {
        flex: 1.4,
        minWidth: 140,
        paddingRight: 10,
    },
    colAdminStatus: {
        flex: 1.1,
        minWidth: 110,
        paddingRight: 10,
    },
    colAdminAction: {
        flex: 1.4,
        minWidth: 140,
        justifyContent: "center",
    },
    nameRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    adminAvatar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
    },
    adminAvatarSuper: {
        backgroundColor: "#7C3AED",
    },
    adminAvatarRegular: {
        backgroundColor: "#2563EB",
    },
    adminAvatarText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "700",
    },
    adminNameText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    adminSubText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#9CA3AF",
        marginTop: 1,
    },
    tdText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#374151",
    },
    roleBadge: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        gap: 4,
    },
    roleBadgeSuper: {
        backgroundColor: "#F5F3FF",
        borderWidth: 1,
        borderColor: "#DDD6FE",
    },
    roleBadgeAdmin: {
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    roleText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
    },
    roleTextSuper: {
        color: "#7C3AED",
    },
    roleTextAdmin: {
        color: "#2563EB",
    },
    statusBadge: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        gap: 5,
    },
    statusBadgeActive: {
        backgroundColor: "#ECFDF5",
        borderWidth: 1,
        borderColor: "#A7F3D0",
    },
    statusBadgeInactive: {
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    statusDotActive: {
        backgroundColor: "#059669",
    },
    statusDotInactive: {
        backgroundColor: "#DC2626",
    },
    statusText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 11,
        fontWeight: "600",
    },
    statusTextActive: {
        color: "#059669",
    },
    statusTextInactive: {
        color: "#DC2626",
    },
    actionCell: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
    },
    actionIconBtn: {
        padding: 6,
        borderRadius: 6,
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#DBEAFE",
    },
    deleteActionBtn: {
        backgroundColor: "#FEF2F2",
        borderColor: "#FEE2E2",
    },
    actionBtnDisabled: {
        opacity: 0.35,
    },
    toggleStatusBtn: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        gap: 4,
        borderWidth: 1,
    },
    toggleStatusDeactivate: {
        backgroundColor: "#FFFBEB",
        borderColor: "#FDE68A",
    },
    toggleStatusActivate: {
        backgroundColor: "#ECFDF5",
        borderColor: "#A7F3D0",
    },
    toggleStatusText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 11,
        fontWeight: "600",
    },
    toggleTextDeactivate: {
        color: "#D97706",
    },
    toggleTextActivate: {
        color: "#059669",
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        marginBottom: 20,
        maxWidth: 750,
        width: "100%",
        boxSizing: "border-box",
    },
    cardMobile: {
        padding: 16,
        marginBottom: 14,
    },
    cardHeaderTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
    },
    cardHeaderSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        marginTop: 2,
        marginBottom: 16,
    },
    formGroup: {
        marginBottom: 16,
    },
    label: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#374151",
        marginBottom: 6,
    },
    input: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: "#FFFFFF",
        color: "#111827",
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
    },
    saveBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#C8102E",
        borderRadius: 8,
        paddingVertical: 12,
        marginTop: 8,
        gap: 8,
    },
    saveBtnText: {
        fontFamily: "Poppins_600SemiBold",
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "600",
    },
    feedbackBanner: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        gap: 8,
        borderWidth: 1,
    },
    feedbackSuccess: {
        backgroundColor: "#ECFDF5",
        borderColor: "#A7F3D0",
    },
    feedbackError: {
        backgroundColor: "#FEF2F2",
        borderColor: "#FECACA",
    },
    feedbackText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        flex: 1,
    },
    accessDeniedCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 30,
        alignItems: "center",
        maxWidth: 600,
        alignSelf: "center",
        marginTop: 40,
    },
    accessDeniedIconWrapper: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: "#FEF2F2",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    accessDeniedTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 18,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 8,
        textAlign: "center",
    },
    accessDeniedDesc: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#4B5563",
        textAlign: "center",
        lineHeight: 20,
        marginBottom: 20,
    },
    backDashboardBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#C8102E",
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 8,
        gap: 8,
    },
    backDashboardBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#FFFFFF",
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
    },
    modalCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        width: "100%",
        maxWidth: 540,
        maxHeight: "90%",
        flexShrink: 1,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 6,
    },
    modalHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },
    modalHeaderTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        flex: 1,
        paddingRight: 10,
    },
    modalCloseBtn: {
        padding: 6,
        borderRadius: 8,
    },
    modalIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#FEF2F2",
        alignItems: "center",
        justifyContent: "center",
    },
    modalTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 15,
        fontWeight: "700",
        color: "#111827",
    },
    modalSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
    },
    modalErrorBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FEF2F2",
        padding: 10,
        marginHorizontal: 20,
        marginTop: 14,
        borderRadius: 6,
        gap: 6,
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    modalErrorText: {
        fontFamily: "Poppins_500Medium",
        fontSize: 12,
        color: "#DC2626",
        flex: 1,
    },
    modalBody: {
        flexShrink: 1,
    },
    modalBodyContent: {
        padding: 20,
        paddingBottom: 24,
    },
    modalFormGroup: {
        marginBottom: 16,
    },
    modalLabel: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12.5,
        fontWeight: "600",
        color: "#374151",
        marginBottom: 6,
    },
    modalInput: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 9,
        backgroundColor: "#FFFFFF",
        color: "#111827",
    },
    passwordWrapper: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 12,
    },
    passwordInput: {
        flex: 1,
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        paddingVertical: 9,
        color: "#111827",
    },
    eyeBtn: {
        padding: 6,
    },
    helperText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 4,
    },
    statusSelectRow: {
        flexDirection: "row",
        gap: 10,
    },
    statusOption: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#F9FAFB",
    },
    statusOptionActive: {
        borderColor: "#C8102E",
        backgroundColor: "#FEF2F2",
    },
    statusOptionText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12.5,
        fontWeight: "600",
        color: "#4B5563",
    },
    roleGrid: {
        gap: 10,
    },
    roleOptionCard: {
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        padding: 12,
        backgroundColor: "#F9FAFB",
    },
    roleOptionCardSuperActive: {
        borderColor: "#7C3AED",
        backgroundColor: "#F5F3FF",
    },
    roleOptionCardAdminActive: {
        borderColor: "#2563EB",
        backgroundColor: "#EFF6FF",
    },
    roleOptionCardDisabled: {
        opacity: 0.5,
    },
    roleOptionHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 4,
    },
    roleOptionTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        fontWeight: "700",
        color: "#374151",
        flex: 1,
    },
    roleOptionDesc: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        lineHeight: 16,
    },
    modalFooter: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB",
        backgroundColor: "#F9FAFB",
        gap: 10,
    },
    cancelModalBtn: {
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 8,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#D1D5DB",
    },
    cancelModalBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#4B5563",
    },
    submitModalBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#C8102E",
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 8,
        gap: 6,
    },
    submitModalBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#FFFFFF",
    },
});
