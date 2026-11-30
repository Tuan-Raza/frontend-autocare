import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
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
import { adminApi } from "../../services/adminApi";

export default function AdminVehiclesScreen() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [vehicles, setVehicles] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedVehicle, setSelectedVehicle] = useState(null);

    // Edit Modal state
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editVehicle, setEditVehicle] = useState(null);
    const [editMerek, setEditMerek] = useState("");
    const [editModel, setEditModel] = useState("");
    const [editTahun, setEditTahun] = useState("");
    const [editPlat, setEditPlat] = useState("");
    const [editKm, setEditKm] = useState("");
    const [saving, setSaving] = useState(false);
    const [editError, setEditError] = useState("");

    // Delete Modal state
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Feedback banner
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, message) => {
        setFeedback({ type, message });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadVehicles = useCallback(async () => {
        try {
            const params = {};
            if (searchQuery.trim()) params.q = searchQuery.trim();
            const res = await adminApi.getVehicles(params);
            if (res.success) {
                setVehicles(res.data);
            }
        } catch (err) {
            console.error("Failed to load vehicles:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [searchQuery]);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadVehicles();
        }, 300);
        return () => clearTimeout(timer);
    }, [loadVehicles]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadVehicles();
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const openEditModal = (vehicle) => {
        setEditVehicle(vehicle);
        setEditMerek(vehicle.merek || "");
        setEditModel(vehicle.model || "");
        setEditTahun(vehicle.tahun ? String(vehicle.tahun) : "");
        setEditPlat(vehicle.nomor_polisi || "");
        setEditKm(vehicle.kilometer ? String(vehicle.kilometer) : "");
        setEditError("");
        setEditModalVisible(true);
    };

    const handleSaveVehicle = async () => {
        setEditError("");
        if (!editPlat.trim()) {
            setEditError("Nomor polisi kendaraan wajib diisi");
            return;
        }

        try {
            setSaving(true);
            const res = await adminApi.updateVehicle(editVehicle.id, {
                merek: editMerek.trim(),
                model: editModel.trim(),
                tahun: editTahun ? Number(editTahun) : null,
                nomor_polisi: editPlat.trim(),
                kilometer: editKm ? Number(editKm) : null,
            });

            if (res.success) {
                setEditModalVisible(false);
                showFeedback("success", res.message || "Data kendaraan berhasil diperbarui!");
                loadVehicles();
            } else {
                setEditError(res.message || "Gagal memperbarui kendaraan");
            }
        } catch (err) {
            setEditError(err.message || "Gagal memperbarui kendaraan");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteVehicle = (vehicle) => {
        setDeleteTarget(vehicle);
        setDeleteModalVisible(true);
    };

    const confirmDeleteVehicle = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            const res = await adminApi.deleteVehicle(deleteTarget.id);
            setDeleteModalVisible(false);
            setDeleteTarget(null);
            showFeedback("success", res.message || "Kendaraan berhasil dihapus!");
            loadVehicles();
        } catch (err) {
            showFeedback("error", err.message || "Gagal menghapus kendaraan");
            setDeleteModalVisible(false);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <AdminLayout
            title="Data Kendaraan Pelanggan"
            subtitle="Daftar kendaraan mobil dan motor yang terdaftar di AutoCare"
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

                {/* SEARCH BAR */}
                <View style={styles.topBar}>
                    <View style={styles.searchWrapper}>
                        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Cari plat nomor, tipe, merek, atau nama pemilik..."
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
                    <View style={styles.countBadge}>
                        <Text style={styles.countBadgeText}>{vehicles.length} Kendaraan</Text>
                    </View>
                </View>

                {/* VEHICLES TABLE */}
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
                                        <Text style={[styles.th, styles.colPlat]}>PLAT NOMOR</Text>
                                        <Text style={[styles.th, styles.colKendaraan]}>KENDARAAN</Text>
                                        <Text style={[styles.th, styles.colPemilik]}>PEMILIK</Text>
                                        <Text style={[styles.th, styles.colKm]}>KILOMETER</Text>
                                        <Text style={[styles.th, styles.colServis]}>TOTAL SERVIS</Text>
                                        <Text style={[styles.th, styles.colTerdaftar]}>TERDAFTAR</Text>
                                        <Text style={[styles.th, styles.colAksi, { textAlign: "center" }]}>
                                            AKSI
                                        </Text>
                                    </View>

                                    {vehicles.length === 0 ? (
                                        <Text style={styles.emptyText}>Tidak ada data kendaraan ditemukan.</Text>
                                    ) : (
                                        vehicles.map((v) => (
                                             <View key={v.id} style={styles.tableRow}>
                                                <View style={styles.colPlat}>
                                                    <View style={styles.plateBadge}>
                                                        <Text style={styles.plateText}>{v.nomor_polisi}</Text>
                                                    </View>
                                                </View>
                                                <View style={styles.colKendaraan}>
                                                    <Text style={styles.vehicleName} numberOfLines={1}>
                                                        {v.merek} {v.model}
                                                    </Text>
                                                    <Text style={styles.vehicleSub} numberOfLines={1}>
                                                        Tahun {v.tahun || "-"}
                                                    </Text>
                                                </View>
                                                <View style={styles.colPemilik}>
                                                    <Text style={styles.ownerName} numberOfLines={1}>
                                                        {v.nama_pemilik || "-"}
                                                    </Text>
                                                    <Text style={styles.ownerSub} numberOfLines={1}>
                                                        {v.kontak_pemilik || v.email_pemilik || "-"}
                                                    </Text>
                                                </View>
                                                <Text style={[styles.td, styles.colKm]}>
                                                    {v.kilometer ? `${Number(v.kilometer).toLocaleString("id-ID")} KM` : "-"}
                                                </Text>
                                                <Text style={[styles.tdCenter, styles.colServis]}>
                                                    {v.total_servis || 0} kali
                                                </Text>
                                                <Text style={[styles.td, styles.colTerdaftar]}>
                                                    {formatDate(v.created_at)}
                                                </Text>
                                                <View style={[styles.actionCell, styles.colAksi]}>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => setSelectedVehicle(v)}
                                                        accessibilityLabel="Lihat Detail"
                                                    >
                                                        <Ionicons name="eye-outline" size={17} color="#2563EB" />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => openEditModal(v)}
                                                        accessibilityLabel="Edit Kendaraan"
                                                    >
                                                        <Ionicons name="create-outline" size={17} color="#D97706" />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => handleDeleteVehicle(v)}
                                                        accessibilityLabel="Hapus Kendaraan"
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
                    </ScrollView>
                )}
            </View>

            {/* DETAIL MODAL */}
            <Modal
                visible={!!selectedVehicle}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setSelectedVehicle(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Detail Kendaraan</Text>
                            <TouchableOpacity onPress={() => setSelectedVehicle(null)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>
                        {selectedVehicle ? (
                            <View style={styles.modalBody}>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Plat Nomor:</Text>
                                    <Text style={[styles.detailVal, { color: "#C8102E" }]}>
                                        {selectedVehicle.nomor_polisi}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Merek & Model:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedVehicle.merek} {selectedVehicle.model}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Tahun Pembuatan:</Text>
                                    <Text style={styles.detailVal}>{selectedVehicle.tahun || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Kilometer Terakhir:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedVehicle.kilometer ? `${Number(selectedVehicle.kilometer).toLocaleString("id-ID")} KM` : "-"}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Nama Pemilik:</Text>
                                    <Text style={styles.detailVal}>{selectedVehicle.nama_pemilik || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Kontak Pemilik:</Text>
                                    <Text style={styles.detailVal}>{selectedVehicle.kontak_pemilik || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Email Pemilik:</Text>
                                    <Text style={styles.detailVal}>{selectedVehicle.email_pemilik || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Total Servis:</Text>
                                    <Text style={styles.detailVal}>{selectedVehicle.total_servis || 0} kali</Text>
                                </View>
                            </View>
                        ) : null}
                    </View>
                </View>
            </Modal>

            {/* EDIT VEHICLE MODAL */}
            <Modal
                visible={editModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setEditModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Edit Kendaraan</Text>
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
                                <Text style={styles.formLabel}>Nomor Polisi (Plat) *</Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Contoh: B 1234 ABC"
                                    placeholderTextColor="#9CA3AF"
                                    autoCapitalize="characters"
                                    value={editPlat}
                                    onChangeText={setEditPlat}
                                />
                            </View>
                            <View style={styles.formRow}>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.formLabel}>Merek</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="Toyota"
                                        placeholderTextColor="#9CA3AF"
                                        value={editMerek}
                                        onChangeText={setEditMerek}
                                    />
                                </View>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.formLabel}>Model / Tipe</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="Avanza"
                                        placeholderTextColor="#9CA3AF"
                                        value={editModel}
                                        onChangeText={setEditModel}
                                    />
                                </View>
                            </View>
                            <View style={styles.formRow}>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.formLabel}>Tahun Pembuatan</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="2022"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="numeric"
                                        value={editTahun}
                                        onChangeText={setEditTahun}
                                    />
                                </View>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.formLabel}>Kilometer Terakhir</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        placeholder="25000"
                                        placeholderTextColor="#9CA3AF"
                                        keyboardType="numeric"
                                        value={editKm}
                                        onChangeText={setEditKm}
                                    />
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
                                onPress={handleSaveVehicle}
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

            {/* DELETE VEHICLE CONFIRMATION MODAL */}
            <AdminConfirmModal
                visible={deleteModalVisible}
                title="Konfirmasi Hapus Kendaraan"
                message={`Apakah Anda yakin ingin menghapus data kendaraan "${deleteTarget?.merek} ${deleteTarget?.model} (${deleteTarget?.nomor_polisi})"? Data yang memiliki riwayat booking tidak dapat dihapus.`}
                confirmText="Ya, Hapus"
                cancelText="Batal"
                confirmColor="#C8102E"
                icon="trash-outline"
                iconColor="#DC2626"
                iconBg="#FEE2E2"
                loading={deleting}
                onCancel={() => !deleting && setDeleteModalVisible(false)}
                onConfirm={confirmDeleteVehicle}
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
    formRow: {
        flexDirection: "row",
        gap: 12,
    },
    formGroup: {
        marginBottom: 14,
    },
    formLabel: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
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
        backgroundColor: "#F9FAFB",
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
        minWidth: 860,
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
    colPlat: {
        flex: 1.3,
        minWidth: 135,
        paddingRight: 10,
    },
    colKendaraan: {
        flex: 1.8,
        minWidth: 170,
        paddingRight: 10,
    },
    colPemilik: {
        flex: 1.6,
        minWidth: 155,
        paddingRight: 10,
    },
    colKm: {
        flex: 1.1,
        minWidth: 95,
        paddingRight: 10,
    },
    colServis: {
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
        flex: 1.2,
        minWidth: 105,
        justifyContent: "center",
    },
    plateBadge: {
        backgroundColor: "#111827",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 4,
        alignSelf: "flex-start",
    },
    plateText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 12,
        letterSpacing: 0.5,
    },
    vehicleName: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    vehicleSub: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 2,
    },
    ownerName: {
        fontFamily: "Poppins_500Medium",
        fontSize: 13,
        fontWeight: "500",
        color: "#111827",
    },
    ownerSub: {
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
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        color: "#374151",
        fontWeight: "600",
    },
    actionCell: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
    },
    iconBtn: {
        padding: 6,
        borderRadius: 6,
        backgroundColor: "#EFF6FF",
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
        maxWidth: 450,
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
        paddingVertical: 9,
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
});
