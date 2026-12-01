import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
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
import BookingFloatingToast from "../../components/admin/BookingFloatingToast";
import { adminApi } from "../../services/adminApi";

const STATUS_FILTERS = [
    { label: "Semua", value: "semua" },
    { label: "Menunggu", value: "menunggu" },
    { label: "Dikonfirmasi", value: "dikonfirmasi" },
    { label: "Diproses", value: "diproses" },
    { label: "Selesai", value: "selesai" },
    { label: "Dibatalkan", value: "dibatalkan" },
];

export default function AdminBookingsScreen() {
    const params = useLocalSearchParams();
    const initialStatus = params.status || "semua";

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [bookings, setBookings] = useState([]);
    const [statusFilter, setStatusFilter] = useState(initialStatus);
    const [searchQuery, setSearchQuery] = useState("");

    // Modal states
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);

    // Cancel modal states
    const [cancelModalVisible, setCancelModalVisible] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    // Delete Booking state
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleteTargetBooking, setDeleteTargetBooking] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Feedback banner (untuk notifikasi lain selain 3 floating toast khusus)
    const [feedback, setFeedback] = useState(null);

    // Floating Toast Notification (KHUSUS Salin Kode Booking, Konfirmasi Booking, dan Proses Booking)
    const [floatingToast, setFloatingToast] = useState({
        visible: false,
        message: "",
        key: 0,
    });

    const showFloatingToast = (message) => {
        setFeedback(null);
        setFloatingToast((prev) => ({
            visible: true,
            message,
            key: prev.key + 1,
        }));
    };

    // Copy booking code state
    const [copiedBookingId, setCopiedBookingId] = useState(null);

    const handleCopyBookingCode = async (code, id) => {
        try {
            const cleanCode = String(code || "").trim();
            if (!cleanCode) return;

            if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(cleanCode);
            } else if (Platform.OS === "web" && typeof document !== "undefined") {
                const textArea = document.createElement("textarea");
                textArea.value = cleanCode;
                textArea.style.position = "fixed";
                textArea.style.left = "-999999px";
                textArea.style.top = "-999999px";
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                const copied = document.execCommand("copy");
                document.body.removeChild(textArea);
                if (!copied) {
                    throw new Error("Copy command failed");
                }
            }

            setCopiedBookingId(id);
            showFloatingToast("Kode booking berhasil disalin");

            setTimeout(() => {
                setCopiedBookingId((prev) => (prev === id ? null : prev));
            }, 2000);
        } catch (err) {
            console.error("Failed to copy booking code:", err);
            showFeedback("error", "Gagal menyalin kode booking ke clipboard.");
        }
    };

    const showFeedback = (type, message) => {
        setFloatingToast((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        setFeedback({ type, message });
        setTimeout(() => setFeedback(null), 4000);
    };

    const loadBookings = useCallback(async () => {
        try {
            const queryParams = {};
            if (statusFilter && statusFilter !== "semua") queryParams.status = statusFilter;
            if (searchQuery.trim()) queryParams.q = searchQuery.trim();

            const res = await adminApi.getBookings(queryParams);
            if (res.success) {
                setBookings(res.data);
            }
        } catch (err) {
            console.error("Load bookings error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [statusFilter, searchQuery]);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadBookings();
        }, 300);
        return () => clearTimeout(timer);
    }, [loadBookings]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadBookings();
    };

    const handleUpdateStatus = async (bookingId, newStatus, reason = "") => {
        try {
            setActionLoading(true);
            const res = await adminApi.updateBookingStatus(bookingId, newStatus, reason);
            if (res.success) {
                setCancelModalVisible(false);
                setDetailModalVisible(false);
                setCancelReason("");
                if (newStatus === "dikonfirmasi") {
                    showFloatingToast("Booking berhasil dikonfirmasi");
                } else if (newStatus === "diproses") {
                    showFloatingToast("Booking berhasil diubah menjadi diproses");
                } else if (newStatus === "selesai") {
                    showFloatingToast("Booking berhasil diselesaikan");
                } else {
                    showFeedback("success", res.message || `Status booking berhasil diubah menjadi ${newStatus}`);
                }
                loadBookings();
            } else {
                showFeedback("error", res.message || "Gagal mengubah status booking");
            }
        } catch (err) {
            showFeedback("error", err.message || "Terjadi kesalahan saat mengubah status");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteBooking = (booking) => {
        setDeleteTargetBooking(booking);
        setDeleteModalVisible(true);
    };

    const confirmDeleteBooking = async () => {
        if (!deleteTargetBooking) return;
        try {
            setDeleting(true);
            const res = await adminApi.deleteBooking(deleteTargetBooking.id);
            setDeleteModalVisible(false);
            setDeleteTargetBooking(null);
            showFeedback("success", res.message || "Data booking berhasil dihapus!");
            loadBookings();
        } catch (err) {
            showFeedback("error", err.message || "Gagal menghapus booking");
            setDeleteModalVisible(false);
        } finally {
            setDeleting(false);
        }
    };

    const openCancelModal = (booking) => {
        setSelectedBooking(booking);
        setCancelReason("");
        setCancelModalVisible(true);
    };

    const formatCurrency = (amount) => {
        return "Rp " + Number(amount || 0).toLocaleString("id-ID");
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
            title="Kelola Booking Servis"
            subtitle="Pantau dan ubah status pemesanan servis kendaraan secara real-time"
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

                {/* SEARCH & STATUS FILTER CHIPS */}
                <View style={styles.topBar}>
                    <View style={styles.searchWrapper}>
                        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Cari kode booking, nama pelanggan, atau plat nomor..."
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
                </View>

                {/* STATUS FILTER PILLS */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.filterScroll}
                    contentContainerStyle={styles.filterRow}
                >
                    {STATUS_FILTERS.map((f) => {
                        const active = statusFilter === f.value;
                        return (
                            <TouchableOpacity
                                key={f.value}
                                style={[styles.filterChip, active && styles.filterChipActive]}
                                onPress={() => setStatusFilter(f.value)}
                                activeOpacity={0.7}
                            >
                                <Text
                                    style={[
                                        styles.filterChipText,
                                        active && styles.filterChipTextActive,
                                    ]}
                                >
                                    {f.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {/* BOOKINGS TABLE */}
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
                                        <Text style={[styles.th, styles.colKode]}>KODE BOOKING</Text>
                                        <Text style={[styles.th, styles.colPelanggan]}>PELANGGAN</Text>
                                        <Text style={[styles.th, styles.colKendaraan]}>KENDARAAN</Text>
                                        <Text style={[styles.th, styles.colJadwal]}>JADWAL SERVIS</Text>
                                        <Text style={[styles.th, styles.colBiaya]}>BIAYA</Text>
                                        <Text style={[styles.th, styles.colStatus]}>STATUS</Text>
                                        <Text style={[styles.th, styles.colAksi, { textAlign: "center" }]}>
                                            AKSI STATUS
                                        </Text>
                                    </View>

                                    {bookings.length === 0 ? (
                                        <Text style={styles.emptyText}>Tidak ada booking dengan filter ini.</Text>
                                    ) : (
                                        bookings.map((b) => (
                                            <View key={b.id} style={styles.tableRow}>
                                                <View style={styles.colKode}>
                                                    <TouchableOpacity
                                                        style={styles.codeCopyButton}
                                                        onPress={() => handleCopyBookingCode(b.kode_booking, b.id)}
                                                        activeOpacity={0.7}
                                                        accessibilityLabel={`Salin kode booking #${b.kode_booking}`}
                                                    >
                                                        <View style={styles.codeRow}>
                                                            <Text style={styles.codeText} numberOfLines={1}>
                                                                #{b.kode_booking}
                                                            </Text>
                                                            <View
                                                                style={[
                                                                    styles.copyIconBadge,
                                                                    copiedBookingId === b.id && styles.copyIconBadgeCopied,
                                                                ]}
                                                            >
                                                                <Ionicons
                                                                    name={
                                                                        copiedBookingId === b.id
                                                                            ? "checkmark-circle"
                                                                            : "copy-outline"
                                                                    }
                                                                    size={11}
                                                                    color={
                                                                        copiedBookingId === b.id
                                                                            ? "#059669"
                                                                            : "#C8102E"
                                                                    }
                                                                />
                                                            </View>
                                                        </View>
                                                        {copiedBookingId === b.id ? (
                                                            <View style={styles.copiedBadge}>
                                                                <Text style={styles.copiedBadgeText}>Tersalin!</Text>
                                                            </View>
                                                        ) : (
                                                            <Text style={styles.bengkelSub} numberOfLines={1}>
                                                                {b.nama_bengkel || "AutoCare"}
                                                            </Text>
                                                        )}
                                                    </TouchableOpacity>
                                                </View>

                                                <View style={styles.colPelanggan}>
                                                    <Text style={styles.tdBold} numberOfLines={1}>
                                                        {b.nama_pelanggan || "-"}
                                                    </Text>
                                                    <Text style={styles.tdSub} numberOfLines={1}>
                                                        {b.no_hp_pelanggan || b.email_pelanggan || "-"}
                                                    </Text>
                                                </View>

                                                <View style={styles.colKendaraan}>
                                                    <Text style={styles.tdBold} numberOfLines={1}>
                                                        {b.merek} {b.model}
                                                    </Text>
                                                    <Text style={styles.tdSub} numberOfLines={1}>
                                                        {b.nomor_polisi}
                                                    </Text>
                                                </View>

                                                <View style={styles.colJadwal}>
                                                    <Text style={styles.td}>
                                                        {formatDate(b.tanggal_booking)}
                                                    </Text>
                                                    <Text style={styles.tdSub}>
                                                        {b.jam_booking ? b.jam_booking.slice(0, 5) : "09:00"} WIB
                                                    </Text>
                                                </View>

                                                <View style={styles.colBiaya}>
                                                    <Text style={styles.tdBold}>
                                                        {formatCurrency(b.total_harga)}
                                                    </Text>
                                                </View>

                                                <View style={styles.colStatus}>
                                                    <AdminStatusBadge status={b.status} type="booking" />
                                                </View>

                                                {/* ACTION BUTTONS */}
                                                <View style={[styles.actionCell, styles.colAksi]}>
                                                    {b.status === "menunggu" ? (
                                                        <TouchableOpacity
                                                            style={[styles.statusBtn, { backgroundColor: "#2563EB" }]}
                                                            onPress={() => handleUpdateStatus(b.id, "dikonfirmasi")}
                                                        >
                                                            <Text style={styles.statusBtnText}>Konfirmasi</Text>
                                                        </TouchableOpacity>
                                                    ) : null}

                                                    {b.status === "dikonfirmasi" ? (
                                                        <TouchableOpacity
                                                            style={[styles.statusBtn, { backgroundColor: "#7C3AED" }]}
                                                            onPress={() => handleUpdateStatus(b.id, "diproses")}
                                                        >
                                                            <Text style={styles.statusBtnText}>Proses</Text>
                                                        </TouchableOpacity>
                                                    ) : null}

                                                    {b.status === "diproses" ? (
                                                        <TouchableOpacity
                                                            style={[styles.statusBtn, { backgroundColor: "#059669" }]}
                                                            onPress={() => handleUpdateStatus(b.id, "selesai")}
                                                        >
                                                            <Text style={styles.statusBtnText}>Selesaikan</Text>
                                                        </TouchableOpacity>
                                                    ) : null}

                                                    {b.status !== "selesai" && b.status !== "dibatalkan" ? (
                                                        <TouchableOpacity
                                                            style={[styles.statusBtnOutline]}
                                                            onPress={() => openCancelModal(b)}
                                                        >
                                                            <Text style={styles.statusBtnOutlineText}>Tolak</Text>
                                                        </TouchableOpacity>
                                                    ) : null}

                                                    <TouchableOpacity
                                                        style={styles.detailIconBtn}
                                                        onPress={() => {
                                                            setSelectedBooking(b);
                                                            setDetailModalVisible(true);
                                                        }}
                                                    >
                                                        <Ionicons name="eye-outline" size={16} color="#4B5563" />
                                                    </TouchableOpacity>

                                                    <TouchableOpacity
                                                        style={styles.deleteIconBtn}
                                                        onPress={() => handleDeleteBooking(b)}
                                                        accessibilityLabel="Hapus Booking"
                                                    >
                                                        <Ionicons name="trash-outline" size={16} color="#EF4444" />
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
                            <Text style={styles.modalTitle}>
                                Detail Booking #{selectedBooking?.kode_booking}
                            </Text>
                            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>

                        {selectedBooking ? (
                            <ScrollView style={styles.modalBody}>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Status Booking:</Text>
                                    <AdminStatusBadge status={selectedBooking.status} type="booking" />
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Pelanggan:</Text>
                                    <Text style={styles.detailVal}>{selectedBooking.nama_pelanggan || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Kontak:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedBooking.no_hp_pelanggan || selectedBooking.email_pelanggan || "-"}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Kendaraan:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedBooking.merek} {selectedBooking.model} ({selectedBooking.nomor_polisi})
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Jadwal Servis:</Text>
                                    <Text style={styles.detailVal}>
                                        {formatDate(selectedBooking.tanggal_booking)}, {selectedBooking.jam_booking || "-"} WIB
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Bengkel Tujuan:</Text>
                                    <Text style={styles.detailVal}>{selectedBooking.nama_bengkel || "AutoCare"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Keluhan Pelanggan:</Text>
                                    <Text style={[styles.detailVal, { flex: 1, textAlign: "right" }]}>
                                        {selectedBooking.keluhan || "Tidak ada keluhan khusus"}
                                    </Text>
                                </View>

                                {selectedBooking.catatan_admin ? (
                                    <View style={styles.noteBox}>
                                        <Text style={styles.noteLabel}>Catatan Admin:</Text>
                                        <Text style={styles.noteText}>{selectedBooking.catatan_admin}</Text>
                                    </View>
                                ) : null}

                                {/* AUDIT TRAIL / PROCESSED BY */}
                                {selectedBooking.processed_by_name ? (
                                    <View style={styles.auditBox}>
                                        <Ionicons name="shield-checkmark" size={16} color="#2563EB" />
                                        <View style={{ marginLeft: 8, flex: 1 }}>
                                            <Text style={styles.auditTitle}>Diproses oleh:</Text>
                                            <Text style={styles.auditValue}>
                                                {selectedBooking.processed_by_name}{" "}
                                                <Text style={{ fontWeight: "700" }}>
                                                    ({selectedBooking.processed_by_role === "super_admin" ? "Super Admin" : "Admin"})
                                                </Text>
                                                {selectedBooking.processed_at ? ` • ${formatDate(selectedBooking.processed_at)}` : ""}
                                            </Text>
                                        </View>
                                    </View>
                                ) : null}

                                {/* SERVICES BREAKDOWN */}
                                <Text style={styles.sectionSubtitle}>Daftar Layanan</Text>
                                {selectedBooking.layanan_list && selectedBooking.layanan_list.length > 0 ? (
                                    selectedBooking.layanan_list.map((item, idx) => (
                                        <View key={idx} style={styles.serviceItem}>
                                            <Text style={styles.serviceName}>{item.nama_layanan}</Text>
                                            <Text style={styles.servicePrice}>
                                                {formatCurrency(item.subtotal || item.harga)}
                                            </Text>
                                        </View>
                                    ))
                                ) : (
                                    <Text style={styles.emptySubText}>Paket servis standar</Text>
                                )}

                                <View style={styles.totalRow}>
                                    <Text style={styles.totalLabel}>Total Pembayaran:</Text>
                                    <Text style={styles.totalVal}>{formatCurrency(selectedBooking.total_harga)}</Text>
                                </View>
                            </ScrollView>
                        ) : null}
                    </View>
                </View>
            </Modal>

            {/* CANCEL / REJECT MODAL */}
            <Modal
                visible={cancelModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setCancelModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Tolak / Batalkan Booking</Text>
                            <TouchableOpacity onPress={() => setCancelModalVisible(false)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.modalBody}>
                            <Text style={styles.cancelWarningText}>
                                Booking #{selectedBooking?.kode_booking} akan dibatalkan. Berikan alasan pembatalan untuk pelanggan:
                            </Text>
                            <TextInput
                                style={styles.reasonInput}
                                placeholder="Contoh: Jadwal bengkel penuh di jam tersebut..."
                                placeholderTextColor="#9CA3AF"
                                multiline
                                numberOfLines={3}
                                value={cancelReason}
                                onChangeText={setCancelReason}
                            />
                        </View>
                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setCancelModalVisible(false)}
                            >
                                <Text style={styles.cancelBtnText}>Kembali</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.confirmCancelBtn, actionLoading && { opacity: 0.6 }]}
                                onPress={() => handleUpdateStatus(selectedBooking.id, "dibatalkan", cancelReason)}
                                disabled={actionLoading}
                            >
                                {actionLoading ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.confirmCancelBtnText}>Batalkan Booking</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* DELETE BOOKING CONFIRMATION MODAL */}
            <AdminConfirmModal
                visible={deleteModalVisible}
                title="Konfirmasi Hapus Booking"
                message={`Apakah Anda yakin ingin menghapus data booking #${deleteTargetBooking?.kode_booking} (${deleteTargetBooking?.nama_pelanggan || "Pelanggan"})? Data transaksi dan detail layanan terkait akan ikut dihapus.`}
                confirmText="Ya, Hapus"
                cancelText="Batal"
                confirmColor="#C8102E"
                icon="trash-outline"
                iconColor="#DC2626"
                iconBg="#FEE2E2"
                loading={deleting}
                onCancel={() => !deleting && setDeleteModalVisible(false)}
                onConfirm={confirmDeleteBooking}
            />

            {/* FLOATING TOAST (KHUSUS SALIN KODE, KONFIRMASI, DAN PROSES BOOKING) */}
            <BookingFloatingToast
                visible={floatingToast.visible}
                message={floatingToast.message}
                toastKey={floatingToast.key}
                duration={3500}
                onDismiss={() => setFloatingToast((prev) => ({ ...prev, visible: false }))}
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
    deleteIconBtn: {
        padding: 6,
        borderRadius: 6,
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FEE2E2",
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
        marginBottom: 12,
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
    filterScroll: {
        marginBottom: 16,
        maxHeight: 40,
    },
    filterRow: {
        flexDirection: "row",
        gap: 8,
    },
    filterChip: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    filterChipActive: {
        backgroundColor: "#C8102E",
        borderColor: "#C8102E",
    },
    filterChipText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        fontWeight: "600",
        color: "#4B5563",
    },
    filterChipTextActive: {
        fontFamily: "Poppins_400Regular",
        color: "#FFFFFF",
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
        minWidth: 990,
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
    colKode: {
        flex: 1.4,
        minWidth: 165,
        paddingRight: 12,
    },
    colPelanggan: {
        flex: 1.4,
        minWidth: 165,
        paddingLeft: 6,
        paddingRight: 8,
    },
    colKendaraan: {
        flex: 1.3,
        minWidth: 140,
        paddingRight: 8,
    },
    colJadwal: {
        flex: 1.2,
        minWidth: 130,
        paddingRight: 8,
    },
    colBiaya: {
        flex: 1.0,
        minWidth: 110,
        paddingRight: 8,
    },
    colStatus: {
        flex: 1.0,
        minWidth: 115,
        paddingRight: 8,
    },
    colAksi: {
        flex: 1.4,
        minWidth: 170,
    },
    codeCopyButton: {
        paddingVertical: 2,
        paddingHorizontal: 4,
        borderRadius: 6,
        alignSelf: "flex-start",
        maxWidth: "100%",
        overflow: "hidden",
        ...(Platform.OS === "web" ? { cursor: "pointer" } : {}),
    },
    codeRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        maxWidth: "100%",
        minWidth: 0,
    },
    copyIconBadge: {
        width: 18,
        height: 18,
        borderRadius: 4,
        backgroundColor: "#FEF2F2",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#FECACA",
        flexShrink: 0,
    },
    copyIconBadgeCopied: {
        backgroundColor: "#ECFDF5",
        borderColor: "#A7F3D0",
    },
    copiedBadge: {
        marginTop: 2,
        backgroundColor: "#ECFDF5",
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 1,
        alignSelf: "flex-start",
        borderWidth: 1,
        borderColor: "#A7F3D0",
    },
    copiedBadgeText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 10,
        fontWeight: "600",
        color: "#059669",
    },
    codeText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 12,
        fontWeight: "700",
        color: "#C8102E",
        letterSpacing: 0.2,
    },
    bengkelSub: {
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
    tdBold: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    tdSub: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 2,
    },
    actionCell: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
    },
    statusBtn: {
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 6,
    },
    statusBtnText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "700",
    },
    statusBtnOutline: {
        paddingVertical: 5,
        paddingHorizontal: 9,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: "#EF4444",
        backgroundColor: "#FEF2F2",
    },
    statusBtnOutlineText: {
        fontFamily: "Poppins_700Bold",
        color: "#EF4444",
        fontSize: 11,
        fontWeight: "700",
    },
    detailIconBtn: {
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
    noteBox: {
        backgroundColor: "#FEF2F2",
        padding: 12,
        borderRadius: 8,
        marginTop: 10,
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    noteLabel: {
        fontFamily: "Poppins_700Bold",
        fontSize: 12,
        fontWeight: "700",
        color: "#991B1B",
        marginBottom: 2,
    },
    noteText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#7F1D1D",
    },
    auditBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#EFF6FF",
        padding: 12,
        borderRadius: 8,
        marginTop: 10,
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    auditTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
        color: "#1E40AF",
        marginBottom: 1,
    },
    auditValue: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#1E3A8A",
    },
    sectionSubtitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 14,
        fontWeight: "700",
        color: "#111827",
        marginTop: 16,
        marginBottom: 8,
    },
    serviceItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    serviceName: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#374151",
    },
    servicePrice: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    emptySubText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#9CA3AF",
        fontStyle: "italic",
    },
    totalRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 14,
        marginTop: 8,
        borderTopWidth: 2,
        borderTopColor: "#E5E7EB",
    },
    totalLabel: {
        fontFamily: "Poppins_700Bold",
        fontSize: 14,
        fontWeight: "700",
        color: "#111827",
    },
    totalVal: {
        fontFamily: "Poppins_800ExtraBold",
        fontSize: 16,
        fontWeight: "800",
        color: "#C8102E",
    },
    cancelWarningText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#4B5563",
        marginBottom: 12,
        lineHeight: 18,
    },
    reasonInput: {
        fontFamily: "Poppins_400Regular",
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 8,
        padding: 12,
        fontSize: 13,
        color: "#111827",
        minHeight: 80,
        textAlignVertical: "top",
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
    confirmCancelBtn: {
        backgroundColor: "#DC2626",
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 8,
    },
    confirmCancelBtnText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },
});
