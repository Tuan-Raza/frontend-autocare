import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import AdminConfirmModal from "../../components/admin/AdminConfirmModal";
import AdminLayout from "../../components/admin/AdminLayout";
import AdminStatusBadge from "../../components/admin/AdminStatusBadge";
import { adminApi } from "../../services/adminApi";

export default function AdminUsersScreen() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [users, setUsers] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");

    // Modal states
    const [selectedUser, setSelectedUser] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailModalVisible, setDetailModalVisible] = useState(false);

    // Edit form states
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editStatus, setEditStatus] = useState("aktif");
    const [saving, setSaving] = useState(false);
    const [editError, setEditError] = useState("");

    // Add form states (CREATE)
    const [addModalVisible, setAddModalVisible] = useState(false);
    const [addName, setAddName] = useState("");
    const [addEmail, setAddEmail] = useState("");
    const [addPhone, setAddPhone] = useState("");
    const [addPassword, setAddPassword] = useState("");
    const [addRole, setAddRole] = useState("user");
    const [addStatus, setAddStatus] = useState("aktif");
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState("");

    // Status Toggle Modal
    const [statusModalVisible, setStatusModalVisible] = useState(false);
    const [statusTargetUser, setStatusTargetUser] = useState(null);
    const [statusChanging, setStatusChanging] = useState(false);

    // Feedback banner
    const [feedback, setFeedback] = useState(null); // { type, message }

    const showFeedback = (type, message) => {
        setFeedback({ type, message });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadUsers = useCallback(async () => {
        try {
            const params = {};
            if (searchQuery.trim()) params.q = searchQuery.trim();
            const res = await adminApi.getUsers(params);
            if (res.success) {
                setUsers(res.data);
            }
        } catch (err) {
            console.error("Load users error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [searchQuery]);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadUsers();
        }, 300);
        return () => clearTimeout(timer);
    }, [loadUsers]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadUsers();
    };

    const openDetailModal = async (user) => {
        setSelectedUser(user);
        setDetailModalVisible(true);
        setDetailLoading(true);
        try {
            const res = await adminApi.getUserDetail(user.id);
            if (res.success) {
                setSelectedUser(res.data);
            }
        } catch (err) {
            console.error("Failed to load user detail:", err);
        } finally {
            setDetailLoading(false);
        }
    };

    const openAddModal = () => {
        setAddName("");
        setAddEmail("");
        setAddPhone("");
        setAddPassword("");
        setAddRole("user");
        setAddStatus("aktif");
        setAddError("");
        setAddModalVisible(true);
    };

    const handleCreateUser = async () => {
        setAddError("");
        if (!addName.trim()) {
            setAddError("Nama lengkap wajib diisi");
            return;
        }
        if (!addEmail.trim() || !addEmail.includes("@")) {
            setAddError("Email tidak valid");
            return;
        }
        if (!addPassword || addPassword.length < 6) {
            setAddError("Password minimal 6 karakter");
            return;
        }

        try {
            setAdding(true);
            const res = await adminApi.createUser({
                nama: addName.trim(),
                email: addEmail.trim(),
                password: addPassword,
                no_hp: addPhone.trim(),
                role: addRole,
                status: addStatus,
            });

            if (res.success) {
                setAddModalVisible(false);
                showFeedback("success", res.message || "Pelanggan baru berhasil ditambahkan!");
                loadUsers();
            } else {
                setAddError(res.message || "Gagal menambahkan pelanggan");
            }
        } catch (err) {
            setAddError(err.message || "Gagal menambahkan pelanggan");
        } finally {
            setAdding(false);
        }
    };

    const openEditModal = (user) => {
        setSelectedUser(user);
        setEditName(user.nama || user.nama_lengkap || "");
        setEditEmail(user.email || "");
        setEditPhone(user.no_hp || user.kontak || "");
        setEditStatus(user.status || "aktif");
        setEditError("");
        setEditModalVisible(true);
    };

    const handleSaveUser = async () => {
        setEditError("");
        if (!editName.trim()) {
            setEditError("Nama lengkap tidak boleh kosong");
            return;
        }
        if (!editEmail.trim() || !editEmail.includes("@")) {
            setEditError("Email tidak valid");
            return;
        }

        try {
            setSaving(true);
            const res = await adminApi.updateUser(selectedUser.id, {
                nama: editName.trim(),
                email: editEmail.trim(),
                no_hp: editPhone.trim(),
                status: editStatus,
            });
            if (res.success) {
                setEditModalVisible(false);
                showFeedback("success", "Perubahan data pelanggan berhasil disimpan!");
                loadUsers();
            } else {
                setEditError(res.message || "Gagal menyimpan perubahan");
            }
        } catch (err) {
            setEditError(err.message || "Gagal menyimpan data");
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = (user) => {
        setStatusTargetUser(user);
        setStatusModalVisible(true);
    };

    const confirmToggleStatus = async () => {
        if (!statusTargetUser) return;
        try {
            setStatusChanging(true);
            const isAktif = statusTargetUser.status === "aktif";
            if (isAktif) {
                await adminApi.deleteUser(statusTargetUser.id);
            } else {
                await adminApi.updateUser(statusTargetUser.id, { status: "aktif" });
            }
            setStatusModalVisible(false);
            setStatusTargetUser(null);
            showFeedback(
                "success",
                `Status akun ${statusTargetUser.nama} berhasil ${isAktif ? "dinonaktifkan" : "diaktifkan"}!`
            );
            loadUsers();
        } catch (err) {
            showFeedback("error", err.message || "Gagal mengubah status pengguna");
            setStatusModalVisible(false);
        } finally {
            setStatusChanging(false);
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

    return (
        <AdminLayout
            title="Kelola Data Pelanggan"
            subtitle="Daftar seluruh akun pelanggan yang terdaftar di AutoCare"
            onRefresh={handleRefresh}
            refreshing={refreshing}
        >
            <View style={styles.container}>
                {/* FEEDBACK BANNER */}
                {feedback ? (
                    <View
                        style={[
                            styles.feedbackBanner,
                            feedback.type === "success"
                                ? styles.feedbackSuccess
                                : styles.feedbackError,
                        ]}
                    >
                        <Ionicons
                            name={
                                feedback.type === "success"
                                    ? "checkmark-circle"
                                    : "alert-circle"
                            }
                            size={18}
                            color={feedback.type === "success" ? "#065F46" : "#991B1B"}
                        />
                        <Text
                            style={[
                                styles.feedbackText,
                                {
                                    color:
                                        feedback.type === "success"
                                            ? "#065F46"
                                            : "#991B1B",
                                },
                            ]}
                        >
                            {feedback.message}
                        </Text>
                    </View>
                ) : null}

                {/* SEARCH & FILTERS HEADER */}
                <View style={styles.topBar}>
                    <View style={styles.searchWrapper}>
                        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Cari nama, email, atau nomor HP..."
                            placeholderTextColor="#9CA3AF"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                        {searchQuery ? (
                            <TouchableOpacity onPress={() => setSearchQuery("")}>
                                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                    <View style={styles.headerActions}>
                        <TouchableOpacity
                            style={styles.addBtn}
                            onPress={openAddModal}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
                            <Text style={styles.addBtnText}>Tambah Pelanggan</Text>
                        </TouchableOpacity>
                        <View style={styles.countBadge}>
                            <Text style={styles.countBadgeText}>{users.length} Pelanggan</Text>
                        </View>
                    </View>
                </View>

                {/* USERS TABLE */}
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
                        <View style={styles.card}>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={styles.tableScroll}
                                contentContainerStyle={styles.tableScrollContent}
                            >
                                <View style={styles.table}>
                                    <View style={styles.tableHeader}>
                                        <Text style={[styles.th, styles.colPelanggan]}>PELANGGAN</Text>
                                        <Text style={[styles.th, styles.colKontak]}>KONTAK</Text>
                                        <Text style={[styles.th, styles.colKendaraan]}>KENDARAAN</Text>
                                        <Text style={[styles.th, styles.colBooking]}>BOOKING</Text>
                                        <Text style={[styles.th, styles.colStatus]}>STATUS</Text>
                                        <Text style={[styles.th, styles.colTerdaftar]}>TERDAFTAR</Text>
                                        <Text style={[styles.th, styles.colAksi, { textAlign: "center" }]}>
                                            AKSI
                                        </Text>
                                    </View>

                                    {users.length === 0 ? (
                                        <Text style={styles.emptyText}>Tidak ada data pelanggan.</Text>
                                    ) : (
                                        users.map((u) => (
                                            <View key={u.id} style={styles.tableRow}>
                                                <View style={styles.colPelanggan}>
                                                    <Text style={styles.userName} numberOfLines={1}>
                                                        {u.nama || u.nama_lengkap}
                                                    </Text>
                                                    <Text style={styles.userEmail} numberOfLines={1}>
                                                        {u.email}
                                                    </Text>
                                                </View>
                                                <Text style={[styles.td, styles.colKontak]} numberOfLines={1}>
                                                    {u.no_hp || u.kontak || "-"}
                                                </Text>
                                                <Text style={[styles.tdCenter, styles.colKendaraan]}>
                                                    {u.total_kendaraan} unit
                                                </Text>
                                                <Text style={[styles.tdCenter, styles.colBooking]}>
                                                    {u.total_booking} kali
                                                </Text>
                                                <View style={styles.colStatus}>
                                                    <AdminStatusBadge status={u.status} type="status" />
                                                </View>
                                                <Text style={[styles.td, styles.colTerdaftar]}>
                                                    {formatDate(u.created_at)}
                                                </Text>
                                                <View style={[styles.actionCell, styles.colAksi]}>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => openDetailModal(u)}
                                                        title="Lihat Detail"
                                                    >
                                                        <Ionicons name="eye-outline" size={17} color="#2563EB" />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => openEditModal(u)}
                                                        title="Edit Data"
                                                    >
                                                        <Ionicons name="pencil-outline" size={17} color="#D97706" />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => handleToggleStatus(u)}
                                                        title="Ubah Status"
                                                    >
                                                        <Ionicons
                                                            name={u.status === "aktif" ? "ban-outline" : "checkmark-circle-outline"}
                                                            size={17}
                                                            color={u.status === "aktif" ? "#DC2626" : "#059669"}
                                                        />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        ))
                                    )}
                                </View>
                            </ScrollView>
                        </View>
                    </ScrollView>
                )}
            </View>

            {/* DETAIL MODAL */}
            <Modal
                visible={detailModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setDetailModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Detail Pengguna</Text>
                            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>
                        {detailLoading ? (
                            <ActivityIndicator size="small" color="#C8102E" style={{ padding: 30 }} />
                        ) : selectedUser ? (
                            <ScrollView style={styles.modalBody}>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Nama Lengkap:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedUser.nama || selectedUser.nama_lengkap}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Email:</Text>
                                    <Text style={styles.detailVal}>{selectedUser.email}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Nomor Kontak:</Text>
                                    <Text style={styles.detailVal}>{selectedUser.no_hp || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Status:</Text>
                                    <AdminStatusBadge status={selectedUser.status} type="status" />
                                </View>

                                {/* VEHICLES LIST */}
                                <Text style={styles.sectionSubtitle}>
                                    Kendaraan Terdaftar ({selectedUser.kendaraan?.length || 0})
                                </Text>
                                {(!selectedUser.kendaraan || selectedUser.kendaraan.length === 0) ? (
                                    <Text style={styles.emptySubText}>Belum mendaftarkan kendaraan.</Text>
                                ) : (
                                    selectedUser.kendaraan.map((k) => (
                                        <View key={k.id} style={styles.itemBox}>
                                            <Ionicons name="car-outline" size={20} color="#C8102E" />
                                            <View style={{ marginLeft: 10 }}>
                                                <Text style={styles.itemTitle}>
                                                    {k.merek} {k.model} ({k.nomor_polisi})
                                                </Text>
                                                <Text style={styles.itemSub}>
                                                    Tahun: {k.tahun} | KM: {k.kilometer || "-"}
                                                </Text>
                                            </View>
                                        </View>
                                    ))
                                )}

                                {/* BOOKING HISTORY */}
                                <Text style={styles.sectionSubtitle}>
                                    Riwayat Booking ({selectedUser.booking?.length || 0})
                                </Text>
                                {(!selectedUser.booking || selectedUser.booking.length === 0) ? (
                                    <Text style={styles.emptySubText}>Belum pernah melakukan booking.</Text>
                                ) : (
                                    selectedUser.booking.map((b) => (
                                        <View key={b.id} style={styles.itemBox}>
                                            <Ionicons name="calendar-outline" size={20} color="#2563EB" />
                                            <View style={{ marginLeft: 10, flex: 1 }}>
                                                <Text style={styles.itemTitle}>#{b.kode_booking}</Text>
                                                <Text style={styles.itemSub}>
                                                    {formatDate(b.tanggal_booking)} | {b.keluhan || "Servis berkala"}
                                                </Text>
                                            </View>
                                            <AdminStatusBadge status={b.status} type="booking" />
                                        </View>
                                    ))
                                )}
                            </ScrollView>
                        ) : null}
                    </View>
                </View>
            </Modal>

            {/* EDIT USER MODAL */}
            <Modal
                visible={editModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setEditModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Edit Data Pelanggan</Text>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.modalBody}>
                            {editError ? (
                                <View style={styles.formErrorBanner}>
                                    <Ionicons name="alert-circle" size={16} color="#DC2626" />
                                    <Text style={styles.formErrorText}>{editError}</Text>
                                </View>
                            ) : null}

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Nama Pelanggan</Text>
                                <TextInput
                                    style={styles.formInput}
                                    value={editName}
                                    onChangeText={setEditName}
                                />
                            </View>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Email</Text>
                                <TextInput
                                    style={styles.formInput}
                                    value={editEmail}
                                    onChangeText={setEditEmail}
                                    keyboardType="email-address"
                                />
                            </View>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Nomor Kontak</Text>
                                <TextInput
                                    style={styles.formInput}
                                    value={editPhone}
                                    onChangeText={setEditPhone}
                                />
                            </View>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Status Akun</Text>
                                <View style={styles.statusSelectRow}>
                                    <TouchableOpacity
                                        style={[
                                            styles.statusOption,
                                            editStatus === "aktif" && styles.statusOptionActive,
                                        ]}
                                        onPress={() => setEditStatus("aktif")}
                                    >
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                editStatus === "aktif" && styles.statusOptionTextActive,
                                            ]}
                                        >
                                            Aktif
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[
                                            styles.statusOption,
                                            editStatus === "nonaktif" && styles.statusOptionActive,
                                        ]}
                                        onPress={() => setEditStatus("nonaktif")}
                                    >
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                editStatus === "nonaktif" && styles.statusOptionTextActive,
                                            ]}
                                        >
                                            Nonaktif
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setEditModalVisible(false)}
                            >
                                <Text style={styles.cancelBtnText}>Batal</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.saveBtn}
                                onPress={handleSaveUser}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            {/* ADD USER MODAL (CREATE) */}
            <Modal
                visible={addModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setAddModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Tambah Pelanggan Baru</Text>
                            <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={{ maxHeight: 420 }}>
                            <View style={styles.modalBody}>
                                {addError ? (
                                    <View style={styles.formErrorBanner}>
                                        <Ionicons name="alert-circle" size={16} color="#DC2626" />
                                        <Text style={styles.formErrorText}>{addError}</Text>
                                    </View>
                                ) : null}

                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Nama Lengkap *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="Contoh: Budi Santoso"
                                        placeholderTextColor="#9CA3AF"
                                        value={addName}
                                        onChangeText={setAddName}
                                    />
                                </View>
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Email *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="budi@example.com"
                                        placeholderTextColor="#9CA3AF"
                                        value={addEmail}
                                        onChangeText={setAddEmail}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                    />
                                </View>
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Password Akun *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="Minimal 6 karakter"
                                        placeholderTextColor="#9CA3AF"
                                        secureTextEntry
                                        value={addPassword}
                                        onChangeText={setAddPassword}
                                    />
                                </View>
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Nomor Handphone / WhatsApp</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="08123456789"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="phone-pad"
                                        value={addPhone}
                                        onChangeText={setAddPhone}
                                    />
                                </View>
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Peran (Role)</Text>
                                    <View style={styles.statusSelectRow}>
                                        <TouchableOpacity
                                            style={[
                                                styles.statusOption,
                                                addRole === "user" && styles.statusOptionActive,
                                            ]}
                                            onPress={() => setAddRole("user")}
                                        >
                                            <Text
                                                style={[
                                                    styles.statusOptionText,
                                                    addRole === "user" && styles.statusOptionTextActive,
                                                ]}
                                            >
                                                Pelanggan
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.statusOption,
                                                addRole === "admin" && styles.statusOptionActive,
                                            ]}
                                            onPress={() => setAddRole("admin")}
                                        >
                                            <Text
                                                style={[
                                                    styles.statusOptionText,
                                                    addRole === "admin" && styles.statusOptionTextActive,
                                                ]}
                                            >
                                                Admin
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Status Akun</Text>
                                    <View style={styles.statusSelectRow}>
                                        <TouchableOpacity
                                            style={[
                                                styles.statusOption,
                                                addStatus === "aktif" && styles.statusOptionActive,
                                            ]}
                                            onPress={() => setAddStatus("aktif")}
                                        >
                                            <Text
                                                style={[
                                                    styles.statusOptionText,
                                                    addStatus === "aktif" && styles.statusOptionTextActive,
                                                ]}
                                            >
                                                Aktif
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.statusOption,
                                                addStatus === "nonaktif" && styles.statusOptionActive,
                                            ]}
                                            onPress={() => setAddStatus("nonaktif")}
                                        >
                                            <Text
                                                style={[
                                                    styles.statusOptionText,
                                                    addStatus === "nonaktif" && styles.statusOptionTextActive,
                                                ]}
                                            >
                                                Nonaktif
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                        </ScrollView>
                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setAddModalVisible(false)}
                            >
                                <Text style={styles.cancelBtnText}>Batal</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.saveBtn}
                                onPress={handleCreateUser}
                                disabled={adding}
                            >
                                {adding ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.saveBtnText}>Simpan Pengguna</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* STATUS TOGGLE CONFIRMATION MODAL */}
            <AdminConfirmModal
                visible={statusModalVisible}
                title="Konfirmasi Status Akun"
                message={`Apakah Anda yakin ingin ${
                    statusTargetUser?.status === "aktif" ? "menonaktifkan" : "mengaktifkan kembali"
                } akun pengguna "${statusTargetUser?.nama}"?`}
                confirmText={statusTargetUser?.status === "aktif" ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
                cancelText="Batal"
                confirmColor={statusTargetUser?.status === "aktif" ? "#DC2626" : "#059669"}
                icon={statusTargetUser?.status === "aktif" ? "person-remove-outline" : "person-add-outline"}
                iconColor={statusTargetUser?.status === "aktif" ? "#DC2626" : "#059669"}
                iconBg={statusTargetUser?.status === "aktif" ? "#FEE2E2" : "#ECFDF5"}
                loading={statusChanging}
                onCancel={() => !statusChanging && setStatusModalVisible(false)}
                onConfirm={confirmToggleStatus}
            />
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    feedbackBanner: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 10,
        marginBottom: 16,
        gap: 10,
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
        fontFamily: "Poppins_500Medium",
        fontSize: 13,
        fontWeight: "500",
        flex: 1,
    },
    formErrorBanner: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FEF2F2",
        borderColor: "#FECACA",
        borderWidth: 1,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        marginBottom: 14,
        gap: 6,
    },
    formErrorText: {
        fontFamily: "Poppins_500Medium",
        fontSize: 12,
        fontWeight: "500",
        color: "#DC2626",
        flex: 1,
    },
    headerActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    addBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#C8102E",
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 8,
        gap: 6,
    },
    addBtnText: {
        fontFamily: "Poppins_600SemiBold",
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "600",
    },
    container: {
        flex: 1,
        padding: 20,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
    },
    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        gap: 12,
    },
    searchWrapper: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 42,
    },
    searchInput: {
        fontFamily: "Poppins_400Regular",
        flex: 1,
        marginLeft: 8,
        fontSize: 13,
        color: "#111827",
    },
    countBadge: {
        backgroundColor: "#FEE2E2",
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
    },
    countBadgeText: {
        fontFamily: "Poppins_700Bold",
        color: "#C8102E",
        fontWeight: "700",
        fontSize: 13,
    },
    scrollArea: {
        flex: 1,
        width: "100%",
    },
    scrollContent: {
        paddingBottom: 24,
        width: "100%",
        flexGrow: 1,
    },
    centerContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    card: {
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
        minWidth: 850,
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
    colPelanggan: {
        flex: 1.8,
        minWidth: 170,
        paddingRight: 10,
    },
    colKontak: {
        flex: 1.4,
        minWidth: 135,
        paddingRight: 10,
    },
    colKendaraan: {
        flex: 1.1,
        minWidth: 95,
        paddingRight: 10,
    },
    colBooking: {
        flex: 1.0,
        minWidth: 85,
        paddingRight: 10,
    },
    colStatus: {
        flex: 1.1,
        minWidth: 95,
        paddingRight: 10,
    },
    colTerdaftar: {
        flex: 1.2,
        minWidth: 105,
        paddingRight: 10,
    },
    colAksi: {
        flex: 1.3,
        minWidth: 115,
        justifyContent: "center",
    },
    userName: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    userEmail: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 2,
    },
    td: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#374151",
    },
    tdCenter: {
        fontFamily: "Poppins_500Medium",
        fontSize: 13,
        color: "#374151",
        fontWeight: "500",
    },
    actionCell: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },
    iconBtn: {
        padding: 6,
        borderRadius: 6,
        backgroundColor: "#F3F4F6",
    },
    emptyText: {
        fontFamily: "Poppins_400Regular",
        textAlign: "center",
        padding: 30,
        color: "#9CA3AF",
        fontSize: 13,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.45)",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
    },
    modalCard: {
        width: "100%",
        maxWidth: 500,
        maxHeight: "85%",
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        overflow: "hidden",
    },
    modalHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 18,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },
    modalTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
    },
    modalBody: {
        padding: 18,
    },
    detailRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    detailLabel: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#6B7280",
    },
    detailVal: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    sectionSubtitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 14,
        fontWeight: "700",
        color: "#111827",
        marginTop: 18,
        marginBottom: 10,
    },
    emptySubText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#9CA3AF",
        fontStyle: "italic",
    },
    itemBox: {
        flexDirection: "row",
        alignItems: "center",
        padding: 10,
        backgroundColor: "#F9FAFB",
        borderRadius: 8,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    itemTitle: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    itemSub: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 2,
    },
    formGroup: {
        marginBottom: 14,
    },
    formLabel: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#374151",
        marginBottom: 6,
    },
    formInput: {
        fontFamily: "Poppins_400Regular",
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 42,
        fontSize: 13,
        color: "#111827",
    },
    statusSelectRow: {
        flexDirection: "row",
        gap: 10,
    },
    statusOption: {
        flex: 1,
        paddingVertical: 9,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        alignItems: "center",
        backgroundColor: "#F9FAFB",
    },
    statusOptionActive: {
        borderColor: "#C8102E",
        backgroundColor: "#FEF2F2",
    },
    statusOptionText: {
        fontFamily: "Poppins_500Medium",
        fontSize: 13,
        fontWeight: "500",
        color: "#4B5563",
    },
    statusOptionTextActive: {
        fontFamily: "Poppins_700Bold",
        color: "#C8102E",
        fontWeight: "700",
    },
    modalFooter: {
        flexDirection: "row",
        justifyContent: "flex-end",
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB",
        gap: 10,
    },
    cancelBtn: {
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#D1D5DB",
    },
    cancelBtnText: {
        fontFamily: "Poppins_600SemiBold",
        color: "#4B5563",
        fontSize: 13,
        fontWeight: "600",
    },
    saveBtn: {
        backgroundColor: "#C8102E",
        paddingVertical: 9,
        paddingHorizontal: 18,
        borderRadius: 8,
    },
    saveBtnText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },
});
