import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import AdminLayout from "../../components/admin/AdminLayout";
import { adminApi } from "../../services/adminApi";

export default function AdminProfileScreen() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [profileVersion, setProfileVersion] = useState(0);

    // Admin account data
    const [profile, setProfile] = useState(null);

    // Profile info form
    const [nama, setNama] = useState("");
    const [email, setEmail] = useState("");
    const [noHp, setNoHp] = useState("");
    const [cabangBengkel, setCabangBengkel] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);

    // Password change form
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCurrentPass, setShowCurrentPass] = useState(false);
    const [showNewPass, setShowNewPass] = useState(false);
    const [showConfirmPass, setShowConfirmPass] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    // Feedback banners
    const [profileFeedback, setProfileFeedback] = useState(null);
    const [passwordFeedback, setPasswordFeedback] = useState(null);

    const showProfileFeedback = (type, message) => {
        setProfileFeedback({ type, message });
        setTimeout(() => setProfileFeedback(null), 4500);
    };

    const showPasswordFeedback = (type, message) => {
        setPasswordFeedback({ type, message });
        setTimeout(() => setPasswordFeedback(null), 4500);
    };

    const loadProfile = useCallback(async () => {
        try {
            const res = await adminApi.getMe();
            if (res.success && res.admin) {
                const adm = res.admin;
                setProfile(adm);
                setNama(adm.nama || "");
                setEmail(adm.email || "");
                setNoHp(adm.no_hp || adm.kontak || "");
                setCabangBengkel(adm.cabang_bengkel || "AutoCare Cikarang");
            }
        } catch (err) {
            console.error("Load admin profile error:", err);
            showProfileFeedback("error", err.message || "Gagal memuat data profil admin");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadProfile();
    };

    const handleSaveProfile = async () => {
        const cleanNama = nama.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = noHp.trim();
        const cleanBranch = cabangBengkel.trim();

        if (!cleanNama || cleanNama.length < 2) {
            showProfileFeedback("error", "Nama lengkap wajib diisi (minimal 2 karakter).");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!cleanEmail || !emailRegex.test(cleanEmail)) {
            showProfileFeedback("error", "Format alamat email tidak valid.");
            return;
        }

        if (cleanPhone) {
            const digitsOnly = cleanPhone.replace(/[\s\-+()]/g, "");
            if (!/^\d{8,15}$/.test(digitsOnly)) {
                showProfileFeedback("error", "Nomor Handphone / WhatsApp harus berisi 8–15 digit angka.");
                return;
            }
        }

        try {
            setSavingProfile(true);
            setProfileFeedback(null);
            const res = await adminApi.updateOwnProfile({
                nama: cleanNama,
                email: cleanEmail,
                no_hp: cleanPhone,
                cabang_bengkel: cleanBranch || profile?.cabang_bengkel || "AutoCare Cikarang",
            });

            if (res.success && res.admin) {
                setProfile(res.admin);
                setProfileVersion((v) => v + 1);
                showProfileFeedback("success", res.message || "Informasi profil Anda berhasil diperbarui!");
            } else {
                showProfileFeedback("error", res.message || "Gagal memperbarui profil");
            }
        } catch (err) {
            showProfileFeedback("error", err.message || "Terjadi kesalahan saat memperbarui profil");
        } finally {
            setSavingProfile(false);
        }
    };

    const handleChangePassword = async () => {
        if (!currentPassword.trim()) {
            showPasswordFeedback("error", "Password saat ini wajib diisi.");
            return;
        }
        if (!newPassword.trim() || newPassword.trim().length < 6) {
            showPasswordFeedback("error", "Password baru minimal 6 karakter.");
            return;
        }
        if (newPassword.trim() !== confirmPassword.trim()) {
            showPasswordFeedback("error", "Konfirmasi password baru tidak cocok.");
            return;
        }
        if (currentPassword.trim() === newPassword.trim()) {
            showPasswordFeedback("error", "Password baru tidak boleh sama dengan password saat ini.");
            return;
        }

        try {
            setSavingPassword(true);
            setPasswordFeedback(null);
            const res = await adminApi.updateOwnProfile({
                current_password: currentPassword.trim(),
                new_password: newPassword.trim(),
            });

            if (res.success) {
                setCurrentPassword("");
                setNewPassword("");
                setConfirmPassword("");
                setShowCurrentPass(false);
                setShowNewPass(false);
                setShowConfirmPass(false);
                showPasswordFeedback("success", res.message || "Password akun Anda berhasil diperbarui!");
            } else {
                showPasswordFeedback("error", res.message || "Gagal memperbarui password");
            }
        } catch (err) {
            showPasswordFeedback("error", err.message || "Terjadi kesalahan saat mengubah password");
        } finally {
            setSavingPassword(false);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const isSuperAdmin = profile?.role === "super_admin";
    const isActive = profile?.status !== "nonaktif" && profile?.is_active !== 0;

    return (
        <AdminLayout
            title="Profil Admin"
            subtitle="Kelola informasi akun, kontak, dan keamanan password administrator Anda"
            onRefresh={handleRefresh}
            refreshing={refreshing}
            profileVersion={profileVersion}
        >
            <View style={styles.container}>
                {loading ? (
                    <View style={styles.centerContainer}>
                        <ActivityIndicator size="large" color="#C8102E" />
                    </View>
                ) : (
                    <ScrollView
                        style={styles.scrollArea}
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                        }
                    >
                        {/* PROFILE IDENTITY HEADER CARD */}
                        <View style={styles.heroCard}>
                            <View style={styles.heroLeft}>
                                <View style={[styles.heroAvatar, isSuperAdmin && styles.heroAvatarSuper]}>
                                    <Text style={styles.heroAvatarText}>
                                        {(profile?.nama || "A").charAt(0).toUpperCase()}
                                    </Text>
                                </View>
                                <View style={styles.heroMeta}>
                                    <Text style={styles.heroName}>{profile?.nama || "Administrator"}</Text>
                                    <Text style={styles.heroEmail}>{profile?.email || "-"}</Text>
                                    <View style={styles.badgeRow}>
                                        <View
                                            style={[
                                                styles.rolePill,
                                                isSuperAdmin ? styles.rolePillSuper : styles.rolePillAdmin,
                                            ]}
                                        >
                                            <Ionicons
                                                name={isSuperAdmin ? "shield-checkmark" : "person"}
                                                size={12}
                                                color={isSuperAdmin ? "#7C3AED" : "#2563EB"}
                                            />
                                            <Text
                                                style={[
                                                    styles.rolePillText,
                                                    isSuperAdmin
                                                        ? styles.rolePillTextSuper
                                                        : styles.rolePillTextAdmin,
                                                ]}
                                            >
                                                {isSuperAdmin ? "Super Admin" : "Admin Operasional"}
                                            </Text>
                                        </View>

                                        <View
                                            style={[
                                                styles.statusPill,
                                                isActive ? styles.statusPillActive : styles.statusPillInactive,
                                            ]}
                                        >
                                            <View
                                                style={[
                                                    styles.statusDot,
                                                    { backgroundColor: isActive ? "#059669" : "#DC2626" },
                                                ]}
                                            />
                                            <Text
                                                style={[
                                                    styles.statusPillText,
                                                    { color: isActive ? "#065F46" : "#991B1B" },
                                                ]}
                                            >
                                                {isActive ? "Aktif" : "Nonaktif"}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.heroRight}>
                                <View style={styles.metaInfoItem}>
                                    <Ionicons name="business-outline" size={15} color="#6B7280" />
                                    <Text style={styles.metaInfoText}>
                                        Cabang: <Text style={styles.metaInfoBold}>{profile?.cabang_bengkel || "AutoCare Cikarang"}</Text>
                                    </Text>
                                </View>
                                <View style={styles.metaInfoItem}>
                                    <Ionicons name="call-outline" size={15} color="#6B7280" />
                                    <Text style={styles.metaInfoText}>
                                        Kontak: <Text style={styles.metaInfoBold}>{profile?.no_hp || "-"}</Text>
                                    </Text>
                                </View>
                                <View style={styles.metaInfoItem}>
                                    <Ionicons name="calendar-outline" size={15} color="#6B7280" />
                                    <Text style={styles.metaInfoText}>
                                        Terdaftar: <Text style={styles.metaInfoBold}>{formatDate(profile?.created_at)}</Text>
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* TWO COLUMN GRID FOR EDIT PROFILE & CHANGE PASSWORD */}
                        <View style={styles.formsGrid}>
                            {/* CARD 1: EDIT INFORMASI PROFIL */}
                            <View style={styles.formCard}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconWrap}>
                                        <Ionicons name="person-circle-outline" size={20} color="#C8102E" />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.cardTitle}>Informasi Profil Saya</Text>
                                        <Text style={styles.cardSubtitle}>
                                            Perbarui nama, email, nomor WhatsApp, dan penempatan cabang Anda
                                        </Text>
                                    </View>
                                </View>

                                {profileFeedback ? (
                                    <View
                                        style={[
                                            styles.feedbackBox,
                                            profileFeedback.type === "success"
                                                ? styles.feedbackSuccess
                                                : styles.feedbackError,
                                        ]}
                                    >
                                        <Ionicons
                                            name={
                                                profileFeedback.type === "success"
                                                    ? "checkmark-circle"
                                                    : "alert-circle"
                                            }
                                            size={16}
                                            color={profileFeedback.type === "success" ? "#059669" : "#DC2626"}
                                        />
                                        <Text
                                            style={[
                                                styles.feedbackText,
                                                {
                                                    color:
                                                        profileFeedback.type === "success"
                                                            ? "#065F46"
                                                            : "#991B1B",
                                                },
                                            ]}
                                        >
                                            {profileFeedback.message}
                                        </Text>
                                    </View>
                                ) : null}

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>
                                        Nama Lengkap <Text style={{ color: "#DC2626" }}>*</Text>
                                    </Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Nama lengkap administrator"
                                        placeholderTextColor="#9CA3AF"
                                        autoComplete="off"
                                        value={nama}
                                        onChangeText={setNama}
                                    />
                                </View>

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>
                                        Alamat Email <Text style={{ color: "#DC2626" }}>*</Text>
                                    </Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="admin@autocare.com"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoComplete="off"
                                        value={email}
                                        onChangeText={setEmail}
                                    />
                                </View>

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>Nomor Handphone / WhatsApp</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="081234567890"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="phone-pad"
                                        autoComplete="off"
                                        value={noHp}
                                        onChangeText={(val) => setNoHp(val.replace(/[^0-9+\-\s]/g, ""))}
                                    />
                                </View>

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>Cabang Bengkel</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="AutoCare Cikarang"
                                        placeholderTextColor="#9CA3AF"
                                        autoComplete="off"
                                        value={cabangBengkel}
                                        onChangeText={setCabangBengkel}
                                    />
                                </View>

                                <View style={styles.readonlyBox}>
                                    <Ionicons name="information-circle-outline" size={16} color="#6B7280" />
                                    <Text style={styles.readonlyText}>
                                        Peran (<Text style={{ fontWeight: "700" }}>{isSuperAdmin ? "Super Admin" : "Admin Operasional"}</Text>) dan Status Akun (<Text style={{ fontWeight: "700" }}>{isActive ? "Aktif" : "Nonaktif"}</Text>) dikelola melalui menu Pengaturan oleh Super Admin.
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    style={[styles.primaryBtn, savingProfile && { opacity: 0.7 }]}
                                    onPress={handleSaveProfile}
                                    disabled={savingProfile}
                                    activeOpacity={0.8}
                                >
                                    {savingProfile ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Ionicons name="save-outline" size={17} color="#FFFFFF" />
                                            <Text style={styles.primaryBtnText}>Simpan Perubahan Profil</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>

                            {/* CARD 2: KEAMANAN & UBAH PASSWORD */}
                            <View style={styles.formCard}>
                                <View style={styles.cardHeader}>
                                    <View style={[styles.cardIconWrap, { backgroundColor: "#EFF6FF" }]}>
                                        <Ionicons name="lock-closed-outline" size={20} color="#2563EB" />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.cardTitle}>Keamanan & Ubah Password</Text>
                                        <Text style={styles.cardSubtitle}>
                                            Gunakan password yang kuat minimal 6 karakter untuk menjaga keamanan akun
                                        </Text>
                                    </View>
                                </View>

                                {/* Hidden decoy inputs on web to prevent browser autofill interference */}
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
                                        <input type="text" name="fake_profile_user" autoComplete="username" tabIndex={-1} readOnly value="" />
                                        <input type="password" name="fake_profile_pass" autoComplete="current-password" tabIndex={-1} readOnly value="" />
                                    </div>
                                ) : null}

                                {passwordFeedback ? (
                                    <View
                                        style={[
                                            styles.feedbackBox,
                                            passwordFeedback.type === "success"
                                                ? styles.feedbackSuccess
                                                : styles.feedbackError,
                                        ]}
                                    >
                                        <Ionicons
                                            name={
                                                passwordFeedback.type === "success"
                                                    ? "checkmark-circle"
                                                    : "alert-circle"
                                            }
                                            size={16}
                                            color={passwordFeedback.type === "success" ? "#059669" : "#DC2626"}
                                        />
                                        <Text
                                            style={[
                                                styles.feedbackText,
                                                {
                                                    color:
                                                        passwordFeedback.type === "success"
                                                            ? "#065F46"
                                                            : "#991B1B",
                                                },
                                            ]}
                                        >
                                            {passwordFeedback.message}
                                        </Text>
                                    </View>
                                ) : null}

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>
                                        Password Saat Ini <Text style={{ color: "#DC2626" }}>*</Text>
                                    </Text>
                                    <View style={styles.passwordWrapper}>
                                        <TextInput
                                            style={styles.passwordInput}
                                            placeholder="Masukkan password saat ini"
                                            placeholderTextColor="#9CA3AF"
                                            secureTextEntry={!showCurrentPass}
                                            autoComplete="new-password"
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            value={currentPassword}
                                            onChangeText={setCurrentPassword}
                                        />
                                        <TouchableOpacity
                                            style={styles.eyeBtn}
                                            onPress={() => setShowCurrentPass(!showCurrentPass)}
                                        >
                                            <Ionicons
                                                name={showCurrentPass ? "eye-off-outline" : "eye-outline"}
                                                size={18}
                                                color="#6B7280"
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>
                                        Password Baru <Text style={{ color: "#DC2626" }}>*</Text>
                                    </Text>
                                    <View style={styles.passwordWrapper}>
                                        <TextInput
                                            style={styles.passwordInput}
                                            placeholder="Minimal 6 karakter"
                                            placeholderTextColor="#9CA3AF"
                                            secureTextEntry={!showNewPass}
                                            autoComplete="new-password"
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            value={newPassword}
                                            onChangeText={setNewPassword}
                                        />
                                        <TouchableOpacity
                                            style={styles.eyeBtn}
                                            onPress={() => setShowNewPass(!showNewPass)}
                                        >
                                            <Ionicons
                                                name={showNewPass ? "eye-off-outline" : "eye-outline"}
                                                size={18}
                                                color="#6B7280"
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>
                                        Konfirmasi Password Baru <Text style={{ color: "#DC2626" }}>*</Text>
                                    </Text>
                                    <View style={styles.passwordWrapper}>
                                        <TextInput
                                            style={styles.passwordInput}
                                            placeholder="Ulangi password baru"
                                            placeholderTextColor="#9CA3AF"
                                            secureTextEntry={!showConfirmPass}
                                            autoComplete="new-password"
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            value={confirmPassword}
                                            onChangeText={setConfirmPassword}
                                        />
                                        <TouchableOpacity
                                            style={styles.eyeBtn}
                                            onPress={() => setShowConfirmPass(!showConfirmPass)}
                                        >
                                            <Ionicons
                                                name={showConfirmPass ? "eye-off-outline" : "eye-outline"}
                                                size={18}
                                                color="#6B7280"
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    style={[styles.secondaryBtn, savingPassword && { opacity: 0.7 }]}
                                    onPress={handleChangePassword}
                                    disabled={savingPassword}
                                    activeOpacity={0.8}
                                >
                                    {savingPassword ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Ionicons name="key-outline" size={17} color="#FFFFFF" />
                                            <Text style={styles.primaryBtnText}>Perbarui Password</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                )}
            </View>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
    },
    centerContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    scrollArea: {
        flex: 1,
        width: "100%",
    },
    scrollContent: {
        paddingBottom: 32,
        width: "100%",
    },
    heroCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 20,
        marginBottom: 20,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
    },
    heroLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        flex: 1,
        minWidth: 260,
    },
    heroAvatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "#C8102E",
        alignItems: "center",
        justifyContent: "center",
    },
    heroAvatarSuper: {
        backgroundColor: "#7C3AED",
    },
    heroAvatarText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 26,
        fontWeight: "700",
        color: "#FFFFFF",
    },
    heroMeta: {
        flex: 1,
    },
    heroName: {
        fontFamily: "Poppins_700Bold",
        fontSize: 18,
        fontWeight: "700",
        color: "#111827",
    },
    heroEmail: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#6B7280",
        marginTop: 2,
    },
    badgeRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
        marginTop: 8,
    },
    rolePill: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 6,
        gap: 5,
    },
    rolePillSuper: {
        backgroundColor: "#F5F3FF",
        borderWidth: 1,
        borderColor: "#DDD6FE",
    },
    rolePillAdmin: {
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    rolePillText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
    },
    rolePillTextSuper: {
        color: "#7C3AED",
    },
    rolePillTextAdmin: {
        color: "#2563EB",
    },
    statusPill: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 6,
        gap: 5,
    },
    statusPillActive: {
        backgroundColor: "#ECFDF5",
        borderWidth: 1,
        borderColor: "#A7F3D0",
    },
    statusPillInactive: {
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    statusPillText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
    },
    heroRight: {
        gap: 6,
        minWidth: 220,
    },
    metaInfoItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    metaInfoText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12.5,
        color: "#6B7280",
    },
    metaInfoBold: {
        fontFamily: "Poppins_600SemiBold",
        fontWeight: "600",
        color: "#111827",
    },
    formsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 20,
        alignItems: "flex-start",
    },
    formCard: {
        flex: 1,
        minWidth: 320,
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 20,
    },
    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingBottom: 14,
        marginBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    cardIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: "#FEF2F2",
        alignItems: "center",
        justifyContent: "center",
    },
    cardTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 15,
        fontWeight: "700",
        color: "#111827",
    },
    cardSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        marginTop: 2,
    },
    feedbackBox: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        padding: 11,
        borderRadius: 8,
        marginBottom: 14,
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
        fontSize: 12.5,
        fontWeight: "600",
        flex: 1,
    },
    formGroup: {
        marginBottom: 14,
    },
    label: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12.5,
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
        paddingVertical: 10,
        color: "#111827",
    },
    eyeBtn: {
        padding: 6,
    },
    readonlyBox: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 8,
        backgroundColor: "#F9FAFB",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        padding: 10,
        marginBottom: 16,
    },
    readonlyText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11.5,
        color: "#4B5563",
        flex: 1,
        lineHeight: 17,
    },
    primaryBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: "#C8102E",
        paddingVertical: 11,
        borderRadius: 8,
    },
    secondaryBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: "#1F2937",
        paddingVertical: 11,
        borderRadius: 8,
        marginTop: 4,
    },
    primaryBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13.5,
        fontWeight: "600",
        color: "#FFFFFF",
    },
});
