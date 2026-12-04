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
    useWindowDimensions,
} from "react-native";
import AdminConfirmModal from "../../components/admin/AdminConfirmModal";
import AdminLayout from "../../components/admin/AdminLayout";
import AdminStatusBadge from "../../components/admin/AdminStatusBadge";
import BookingFloatingToast from "../../components/admin/BookingFloatingToast";
import { adminApi } from "../../services/adminApi";

export default function AdminServicesScreen() {
    const { width } = useWindowDimensions();
    const isMobile = width < 768;

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [services, setServices] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");

    // Modal Form State (Add / Edit)
    const [modalVisible, setModalVisible] = useState(false);
    const [editingService, setEditingService] = useState(null);
    const [formName, setFormName] = useState("");
    const [formDesc, setFormDesc] = useState("");
    const [formPrice, setFormPrice] = useState("");
    const [formMinutes, setFormMinutes] = useState("60");
    const [formStatus, setFormStatus] = useState("aktif");
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");

    // Delete Modal State
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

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

    const loadServices = useCallback(async () => {
        try {
            const res = await adminApi.getServices();
            if (res.success) {
                setServices(res.data);
            }
        } catch (err) {
            console.error("Load services error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadServices();
    }, [loadServices]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadServices();
    };

    const openAddModal = () => {
        setEditingService(null);
        setFormName("");
        setFormDesc("");
        setFormPrice("");
        setFormMinutes("60");
        setFormStatus("aktif");
        setFormError("");
        setModalVisible(true);
    };

    const openEditModal = (svc) => {
        setEditingService(svc);
        setFormName(svc.nama_layanan);
        setFormDesc(svc.deskripsi || "");
        setFormPrice(String(Math.round(svc.harga || 0)));
        setFormMinutes(String(svc.estimasi_menit || 60));
        setFormStatus(svc.status || "aktif");
        setFormError("");
        setModalVisible(true);
    };

    const handleSaveService = async () => {
        setFormError("");
        if (!formName.trim()) {
            setFormError("Nama layanan wajib diisi");
            return;
        }
        if (!formPrice.trim() || isNaN(Number(formPrice)) || Number(formPrice) <= 0) {
            setFormError("Harga harus berupa nominal angka valid");
            return;
        }

        try {
            setSaving(true);
            const payload = {
                nama_layanan: formName.trim(),
                deskripsi: formDesc.trim(),
                harga: Number(formPrice),
                estimasi_menit: Number(formMinutes) || 60,
                status: formStatus,
            };

            if (editingService) {
                const res = await adminApi.updateService(editingService.id, payload);
                showFeedback("success", res.message || "Layanan berhasil diperbarui!");
            } else {
                const res = await adminApi.createService(payload);
                showFeedback("success", res.message || "Layanan baru berhasil ditambahkan!");
            }

            setModalVisible(false);
            loadServices();
        } catch (err) {
            setFormError(err.message || "Gagal menyimpan layanan");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (svc) => {
        setDeleteTarget(svc);
        setDeleteModalVisible(true);
    };

    const confirmDeleteService = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            const res = await adminApi.deleteService(deleteTarget.id);
            setDeleteModalVisible(false);
            setDeleteTarget(null);
            showFeedback("success", res.message || "Layanan berhasil diproses.");
            loadServices();
        } catch (err) {
            showFeedback("error", err.message || "Gagal menghapus layanan");
            setDeleteModalVisible(false);
        } finally {
            setDeleting(false);
        }
    };

    const formatCurrency = (amount) => {
        return "Rp " + Number(amount || 0).toLocaleString("id-ID");
    };

    const filtered = services.filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (s.nama_layanan || "").toLowerCase().includes(q) ||
            (s.deskripsi && s.deskripsi.toLowerCase().includes(q))
        );
    });

    return (
        <AdminLayout
            title="Kelola Layanan Servis"
            subtitle="Master data harga paket servis, tune up, dan pergantian suku cadang"
            onRefresh={handleRefresh}
            refreshing={refreshing}
        >
            <View style={[styles.container, isMobile && styles.containerMobile]}>
                {/* TOP BAR WITH ADD BUTTON */}
                <View style={[styles.topBar, isMobile && styles.topBarMobile]}>
                    <View style={[styles.searchWrapper, isMobile && styles.searchWrapperMobile]}>
                        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Cari nama layanan..."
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
                    <TouchableOpacity
                        style={[styles.addBtn, isMobile && styles.addBtnMobile]}
                        onPress={openAddModal}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="add" size={20} color="#FFFFFF" />
                        <Text style={styles.addBtnText}>Tambah Layanan</Text>
                    </TouchableOpacity>
                </View>

                {/* SERVICES LIST / TABLE */}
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
                        {isMobile ? (
                            <View style={styles.mobileList}>
                                {filtered.length === 0 ? (
                                    <View style={styles.emptyCard}>
                                        <Text style={styles.emptyText}>Tidak ada data layanan.</Text>
                                    </View>
                                ) : (
                                    filtered.map((s) => (
                                        <View key={s.id} style={styles.mobileCard}>
                                            <View style={styles.mobileCardHeader}>
                                                <View style={styles.mobileCardTitleWrap}>
                                                    <Text style={styles.serviceTitle} numberOfLines={2}>
                                                        {s.nama_layanan}
                                                    </Text>
                                                    <Text style={styles.serviceDesc} numberOfLines={2}>
                                                        {s.deskripsi || "Tidak ada deskripsi"}
                                                    </Text>
                                                </View>
                                                <AdminStatusBadge status={s.status} type="status" />
                                            </View>

                                            <View style={styles.mobileMetaGrid}>
                                                <View style={styles.mobileMetaItem}>
                                                    <Text style={styles.mobileMetaLabel}>Harga</Text>
                                                    <Text style={styles.priceText}>{formatCurrency(s.harga)}</Text>
                                                </View>
                                                <View style={styles.mobileMetaItem}>
                                                    <Text style={styles.mobileMetaLabel}>Estimasi</Text>
                                                    <Text style={styles.td}>{s.estimasi_menit || 60} menit</Text>
                                                </View>
                                                <View style={styles.mobileMetaItem}>
                                                    <Text style={styles.mobileMetaLabel}>Dipakai</Text>
                                                    <Text style={styles.tdBold}>{s.total_dipakai || 0} order</Text>
                                                </View>
                                            </View>

                                            <View style={styles.mobileActionRow}>
                                                <TouchableOpacity
                                                    style={styles.mobileEditBtn}
                                                    onPress={() => openEditModal(s)}
                                                    activeOpacity={0.7}
                                                >
                                                    <Ionicons name="pencil-outline" size={15} color="#2563EB" />
                                                    <Text style={styles.mobileEditBtnText}>Edit</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={styles.mobileDeleteBtn}
                                                    onPress={() => handleDelete(s)}
                                                    activeOpacity={0.7}
                                                >
                                                    <Ionicons name="trash-outline" size={15} color="#EF4444" />
                                                    <Text style={styles.mobileDeleteBtnText}>Hapus</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ))
                                )}
                            </View>
                        ) : (
                        <View style={styles.card}>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={styles.tableScroll}
                                contentContainerStyle={styles.tableScrollContent}
                            >
                                <View style={styles.table}>
                                    <View style={styles.tableHeader}>
                                        <Text style={[styles.th, styles.colNama]}>NAMA LAYANAN</Text>
                                        <Text style={[styles.th, styles.colHarga]}>HARGA</Text>
                                        <Text style={[styles.th, styles.colEstimasi]}>ESTIMASI WAKTU</Text>
                                        <Text style={[styles.th, styles.colDipakai]}>DIPAKAI</Text>
                                        <Text style={[styles.th, styles.colStatus]}>STATUS</Text>
                                        <Text style={[styles.th, styles.colAksi, { textAlign: "center" }]}>
                                            AKSI
                                        </Text>
                                    </View>

                                    {filtered.length === 0 ? (
                                        <Text style={styles.emptyText}>Tidak ada data layanan.</Text>
                                    ) : (
                                        filtered.map((s) => (
                                            <View key={s.id} style={styles.tableRow}>
                                                <View style={styles.colNama}>
                                                    <Text style={styles.serviceTitle} numberOfLines={1}>
                                                        {s.nama_layanan}
                                                    </Text>
                                                    <Text style={styles.serviceDesc} numberOfLines={1}>
                                                        {s.deskripsi || "Tidak ada deskripsi"}
                                                    </Text>
                                                </View>

                                                <Text style={[styles.priceText, styles.colHarga]}>
                                                    {formatCurrency(s.harga)}
                                                </Text>

                                                <Text style={[styles.td, styles.colEstimasi]}>
                                                    {s.estimasi_menit || 60} menit
                                                </Text>

                                                <Text style={[styles.tdBold, styles.colDipakai]}>
                                                    {s.total_dipakai || 0} order
                                                </Text>

                                                <View style={styles.colStatus}>
                                                    <AdminStatusBadge status={s.status} type="status" />
                                                </View>

                                                <View style={[styles.actionCell, styles.colAksi]}>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => openEditModal(s)}
                                                    >
                                                        <Ionicons name="pencil-outline" size={17} color="#2563EB" />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => handleDelete(s)}
                                                    >
                                                        <Ionicons name="trash-outline" size={17} color="#EF4444" />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        ))
                                    )}
                                </View>
                            </ScrollView>
                        </View>
                        )}
                    </ScrollView>
                )}
            </View>

            {/* ADD / EDIT MODAL */}
            <Modal
                visible={modalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={[styles.modalOverlay, isMobile && { padding: 12 }]}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {editingService ? "Edit Layanan Servis" : "Tambah Layanan Baru"}
                            </Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            style={styles.modalBodyScroll}
                            contentContainerStyle={styles.modalBody}
                            keyboardShouldPersistTaps="handled"
                        >
                            {formError ? (
                                <View style={styles.formErrorBanner}>
                                    <Ionicons name="alert-circle" size={16} color="#DC2626" />
                                    <Text style={styles.formErrorText}>{formError}</Text>
                                </View>
                            ) : null}

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Nama Layanan</Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Contoh: Tune Up Mesin Motor"
                                    placeholderTextColor="#9CA3AF"
                                    value={formName}
                                    onChangeText={setFormName}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Deskripsi Singkat</Text>
                                <TextInput
                                    style={[styles.formInput, { height: 64, textAlignVertical: "top" }]}
                                    placeholder="Penjelasan pengerjaan paket servis..."
                                    placeholderTextColor="#9CA3AF"
                                    multiline
                                    value={formDesc}
                                    onChangeText={setFormDesc}
                                />
                            </View>

                            <View style={styles.formRow}>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.formLabel}>Harga (Rp)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="150000"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="numeric"
                                        value={formPrice}
                                        onChangeText={setFormPrice}
                                    />
                                </View>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.formLabel}>Estimasi (Menit)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="60"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="numeric"
                                        value={formMinutes}
                                        onChangeText={setFormMinutes}
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Status Layanan</Text>
                                <View style={styles.statusSelectRow}>
                                    <TouchableOpacity
                                        style={[
                                            styles.statusOption,
                                            formStatus === "aktif" && styles.statusOptionActive,
                                        ]}
                                        onPress={() => setFormStatus("aktif")}
                                    >
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                formStatus === "aktif" && styles.statusOptionTextActive,
                                            ]}
                                        >
                                            Aktif
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[
                                            styles.statusOption,
                                            formStatus === "nonaktif" && styles.statusOptionActive,
                                        ]}
                                        onPress={() => setFormStatus("nonaktif")}
                                    >
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                formStatus === "nonaktif" && styles.statusOptionTextActive,
                                            ]}
                                        >
                                            Nonaktif
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={styles.cancelBtnText}>Batal</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.saveBtn}
                                onPress={handleSaveService}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.saveBtnText}>Simpan Layanan</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            {/* DELETE CONFIRMATION MODAL */}
            <AdminConfirmModal
                visible={deleteModalVisible}
                title="Konfirmasi Hapus Layanan"
                message={`Apakah Anda yakin ingin menghapus atau menonaktifkan paket layanan "${deleteTarget?.nama_layanan}"?`}
                confirmText="Ya, Hapus"
                cancelText="Batal"
                confirmColor="#C8102E"
                icon="trash-outline"
                iconColor="#DC2626"
                iconBg="#FEE2E2"
                loading={deleting}
                onCancel={() => !deleting && setDeleteModalVisible(false)}
                onConfirm={confirmDeleteService}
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
    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        gap: 12,
    },
    topBarMobile: {
        flexDirection: "column",
        alignItems: "stretch",
        gap: 10,
    },
    searchWrapper: {
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 42,
        boxSizing: "border-box",
    },
    searchWrapperMobile: {
        flex: 0,
        width: "100%",
    },
    searchInput: {
        fontFamily: "Poppins_400Regular",
        flex: 1,
        minWidth: 0,
        marginLeft: 8,
        fontSize: 13,
        color: "#111827",
    },
    addBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#C8102E",
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 8,
    },
    addBtnMobile: {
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
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 10,
        marginBottom: 10,
    },
    mobileCardTitleWrap: {
        flex: 1,
        minWidth: 0,
    },
    mobileMetaGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: "#F3F4F6",
    },
    mobileMetaItem: {
        minWidth: 85,
        flex: 1,
    },
    mobileMetaLabel: {
        fontFamily: "Poppins_500Medium",
        fontSize: 11,
        color: "#9CA3AF",
        marginBottom: 2,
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
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#DBEAFE",
        gap: 5,
    },
    mobileEditBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        fontWeight: "600",
        color: "#2563EB",
    },
    mobileDeleteBtn: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FEE2E2",
        gap: 5,
    },
    mobileDeleteBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        fontWeight: "600",
        color: "#DC2626",
    },
    emptyCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 24,
        alignItems: "center",
    },
    addBtnText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
        marginLeft: 6,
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
        minWidth: 800,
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
    colNama: {
        flex: 2.2,
        minWidth: 200,
        paddingRight: 10,
    },
    colHarga: {
        flex: 1.3,
        minWidth: 130,
        paddingRight: 10,
    },
    colEstimasi: {
        flex: 1.2,
        minWidth: 115,
        paddingRight: 10,
    },
    colDipakai: {
        flex: 1.0,
        minWidth: 100,
        paddingRight: 10,
    },
    colStatus: {
        flex: 1.0,
        minWidth: 100,
        paddingRight: 10,
    },
    colAksi: {
        flex: 1.2,
        minWidth: 115,
        justifyContent: "center",
    },
    serviceTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        fontWeight: "700",
        color: "#111827",
    },
    serviceDesc: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 2,
    },
    priceText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        fontWeight: "700",
        color: "#C8102E",
    },
    td: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#374151",
    },
    tdBold: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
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
        maxWidth: 480,
        maxHeight: "90%",
        flexShrink: 1,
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
    modalBodyScroll: {
        flexShrink: 1,
    },
    modalBody: {
        padding: 18,
    },
    formGroup: {
        marginBottom: 14,
        minWidth: 0,
    },
    formRow: {
        flexDirection: "row",
        gap: 12,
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
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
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
