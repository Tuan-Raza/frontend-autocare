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
import AdminLayout from "../../components/admin/AdminLayout";
import { adminApi } from "../../services/adminApi";
import {
    exportServiceHistoryExcel,
    exportServiceHistoryPdf,
    printServiceInvoice,
} from "../../utils/adminExportUtils";

export default function AdminServiceHistoryScreen() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [history, setHistory] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedDate, setSelectedDate] = useState("");
    const [selectedItem, setSelectedItem] = useState(null);
    const [workshopProfile, setWorkshopProfile] = useState({});
    const [printingId, setPrintingId] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, message) => {
        setFeedback({ type, message });
        setTimeout(() => setFeedback(null), 3500);
    };

    useEffect(() => {
        adminApi
            .getWorkshopProfile()
            .then((res) => {
                if (res.success && res.data) {
                    setWorkshopProfile(res.data);
                }
            })
            .catch(() => {});
    }, []);

    const handlePrintInvoice = async (bookingItem) => {
        if (!bookingItem?.id) return;
        try {
            setPrintingId(bookingItem.id);
            const res = await adminApi.getInvoiceDetail(bookingItem.id);
            if (res.success && res.data) {
                printServiceInvoice(res.data);
            } else {
                showFeedback("error", res.message || "Gagal memuat data faktur servis");
            }
        } catch (err) {
            console.error("Print invoice error:", err);
            showFeedback("error", err.message || "Gagal mencetak faktur servis");
        } finally {
            setPrintingId(null);
        }
    };

    const handleExportExcel = () => {
        if (!history || history.length === 0) {
            showFeedback("error", "Tidak ada data riwayat servis untuk diekspor.");
            return;
        }
        const ok = exportServiceHistoryExcel(
            history,
            { date: selectedDate.trim(), q: searchQuery.trim() },
            workshopProfile
        );
        if (ok) {
            showFeedback("success", "Laporan Riwayat Servis (.xlsx) berhasil diunduh!");
        }
    };

    const handleExportPdf = () => {
        if (!history || history.length === 0) {
            showFeedback("error", "Tidak ada data riwayat servis untuk diekspor.");
            return;
        }
        exportServiceHistoryPdf(
            history,
            { date: selectedDate.trim(), q: searchQuery.trim() },
            workshopProfile
        );
    };

    const loadHistory = useCallback(async () => {
        try {
            const params = {};
            if (searchQuery.trim()) params.q = searchQuery.trim();
            if (selectedDate.trim()) params.date = selectedDate.trim();
            const res = await adminApi.getServiceHistory(params);
            if (res.success) {
                setHistory(res.data);
            }
        } catch (err) {
            console.error("Load service history error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [searchQuery, selectedDate]);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadHistory();
        }, 300);
        return () => clearTimeout(timer);
    }, [loadHistory]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadHistory();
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
            title="Riwayat Servis Selesai"
            subtitle="Arsip data seluruh pengerjaan servis kendaraan yang telah diselesaikan"
            onRefresh={handleRefresh}
            refreshing={refreshing}
        >
            <View style={styles.container}>
                {/* FEEDBACK BANNER */}
                {feedback ? (
                    <View
                        style={[
                            styles.feedbackBanner,
                            feedback.type === "success" ? styles.feedbackSuccess : styles.feedbackError,
                        ]}
                    >
                        <Ionicons
                            name={feedback.type === "success" ? "checkmark-circle" : "alert-circle"}
                            size={18}
                            color={feedback.type === "success" ? "#059669" : "#DC2626"}
                        />
                        <Text
                            style={[
                                styles.feedbackText,
                                { color: feedback.type === "success" ? "#065F46" : "#991B1B" },
                            ]}
                        >
                            {feedback.message}
                        </Text>
                    </View>
                ) : null}

                {/* SEARCH BAR & FILTER TANGGAL */}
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

                    {/* FILTER TANGGAL SERVIS (SINGLE CLEAN CALENDAR ICON) */}
                    <View style={[styles.dateFilterWrapper, selectedDate ? styles.dateFilterActive : null]}>
                        {Platform.OS === "web" ? (
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                title="Filter berdasarkan Tanggal Servis"
                                aria-label="Filter berdasarkan Tanggal Servis"
                                style={{
                                    border: "none",
                                    outline: "none",
                                    backgroundColor: "transparent",
                                    fontFamily: "inherit",
                                    fontSize: "13px",
                                    color: selectedDate ? "#111827" : "#6B7280",
                                    cursor: "pointer",
                                    padding: "2px 0",
                                    minWidth: "130px",
                                }}
                            />
                        ) : (
                            <>
                                <Ionicons
                                    name="calendar-outline"
                                    size={18}
                                    color={selectedDate ? "#C8102E" : "#6B7280"}
                                    style={{ marginRight: 6 }}
                                />
                                <TextInput
                                    style={styles.dateInput}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor="#9CA3AF"
                                    value={selectedDate}
                                    onChangeText={setSelectedDate}
                                />
                            </>
                        )}
                        {selectedDate ? (
                            <TouchableOpacity
                                onPress={() => setSelectedDate("")}
                                style={styles.clearDateBtn}
                                activeOpacity={0.7}
                                title="Reset filter tanggal"
                            >
                                <Ionicons name="close-circle" size={16} color="#9CA3AF" />
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    {/* EXPORT BUTTONS */}
                    <View style={styles.exportGroup}>
                        <TouchableOpacity
                            style={styles.exportExcelBtn}
                            onPress={handleExportExcel}
                            activeOpacity={0.8}
                            title="Unduh Laporan Excel (.xlsx)"
                        >
                            <Ionicons name="document-text-outline" size={16} color="#065F46" />
                            <Text style={styles.exportExcelText}>Excel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.exportPdfBtn}
                            onPress={handleExportPdf}
                            activeOpacity={0.8}
                            title="Unduh / Cetak Laporan PDF"
                        >
                            <Ionicons name="download-outline" size={16} color="#C8102E" />
                            <Text style={styles.exportPdfText}>PDF</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.countBadge}>
                        <Text style={styles.countBadgeText}>{history.length} Servis Selesai</Text>
                    </View>
                </View>

                {/* HISTORY TABLE */}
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
                                        <Text style={[styles.th, styles.colBengkel]}>BENGKEL</Text>
                                        <Text style={[styles.th, styles.colTanggal]}>TANGGAL SERVIS</Text>
                                        <Text style={[styles.th, styles.colBiaya]}>BIAYA AKHIR</Text>
                                        <Text style={[styles.th, styles.colAksi, { textAlign: "center" }]}>
                                            AKSI
                                        </Text>
                                    </View>

                                    {history.length === 0 ? (
                                        <Text style={styles.emptyText}>
                                            {selectedDate
                                                ? `Tidak ada riwayat servis selesai pada tanggal ${formatDate(selectedDate)}.`
                                                : searchQuery
                                                ? `Tidak ditemukan riwayat servis dengan kata kunci "${searchQuery}".`
                                                : "Belum ada riwayat servis selesai."}
                                        </Text>
                                    ) : (
                                        history.map((h) => (
                                            <View key={h.id} style={styles.tableRow}>
                                                <View style={styles.colKode}>
                                                    <Text style={styles.codeText}>#{h.kode_booking}</Text>
                                                    <View style={styles.doneBadge}>
                                                        <Text style={styles.doneBadgeText}>Selesai</Text>
                                                    </View>
                                                </View>

                                                <View style={styles.colPelanggan}>
                                                    <Text style={styles.tdBold} numberOfLines={1}>
                                                        {h.nama_pelanggan || "-"}
                                                    </Text>
                                                    <Text style={styles.tdSub} numberOfLines={1}>
                                                        {h.no_hp_pelanggan || h.email_pelanggan || "-"}
                                                    </Text>
                                                </View>

                                                <View style={styles.colKendaraan}>
                                                    <Text style={styles.tdBold} numberOfLines={1}>
                                                        {h.merek} {h.model}
                                                    </Text>
                                                    <Text style={styles.tdSub} numberOfLines={1}>
                                                        {h.nomor_polisi}
                                                    </Text>
                                                </View>

                                                <Text style={[styles.td, styles.colBengkel]} numberOfLines={1}>
                                                    {h.nama_bengkel || "AutoCare"}
                                                </Text>

                                                <Text style={[styles.td, styles.colTanggal]}>
                                                    {formatDate(h.tanggal_booking)}
                                                </Text>

                                                <Text style={[styles.tdBold, styles.colBiaya, { color: "#059669" }]}>
                                                    {formatCurrency(h.total_harga)}
                                                </Text>

                                                <View style={[styles.actionCell, styles.colAksi]}>
                                                    <TouchableOpacity
                                                        style={styles.iconBtn}
                                                        onPress={() => setSelectedItem(h)}
                                                        title="Lihat Detail Servis"
                                                    >
                                                        <Ionicons name="eye-outline" size={17} color="#2563EB" />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.printIconBtn}
                                                        onPress={() => handlePrintInvoice(h)}
                                                        disabled={printingId === h.id}
                                                        title="Cetak Faktur / Invoice"
                                                    >
                                                        {printingId === h.id ? (
                                                            <ActivityIndicator size="small" color="#C8102E" />
                                                        ) : (
                                                            <Ionicons name="print-outline" size={17} color="#C8102E" />
                                                        )}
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
                visible={!!selectedItem}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setSelectedItem(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Riwayat Servis #{selectedItem?.kode_booking}
                            </Text>
                            <TouchableOpacity onPress={() => setSelectedItem(null)}>
                                <Ionicons name="close" size={22} color="#6B7280" />
                            </TouchableOpacity>
                        </View>
                        {selectedItem ? (
                            <View style={styles.modalBody}>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Pelanggan:</Text>
                                    <Text style={styles.detailVal}>{selectedItem.nama_pelanggan || "-"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Kontak Pelanggan:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedItem.no_hp_pelanggan || selectedItem.email_pelanggan || "-"}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Kendaraan:</Text>
                                    <Text style={styles.detailVal}>
                                        {selectedItem.merek} {selectedItem.model} ({selectedItem.nomor_polisi})
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Bengkel Pelaksana:</Text>
                                    <Text style={styles.detailVal}>{selectedItem.nama_bengkel || "AutoCare"}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Tanggal Servis:</Text>
                                    <Text style={styles.detailVal}>
                                        {formatDate(selectedItem.tanggal_booking)}, {selectedItem.jam_booking || "-"} WIB
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Total Biaya Servis:</Text>
                                    <Text style={[styles.detailVal, { color: "#059669", fontWeight: "800" }]}>
                                        {formatCurrency(selectedItem.total_harga)}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Keluhan Awal:</Text>
                                    <Text style={[styles.detailVal, { flex: 1, textAlign: "right" }]}>
                                        {selectedItem.keluhan || "Servis rutin"}
                                    </Text>
                                </View>
                                {selectedItem.catatan_admin ? (
                                    <View style={styles.noteBox}>
                                        <Text style={styles.noteLabel}>Catatan Teknisi / Admin:</Text>
                                        <Text style={styles.noteText}>{selectedItem.catatan_admin}</Text>
                                    </View>
                                ) : null}
                                {selectedItem.processed_by_name ? (
                                    <View style={styles.auditBox}>
                                        <Ionicons name="shield-checkmark" size={16} color="#2563EB" />
                                        <View style={{ marginLeft: 8, flex: 1 }}>
                                            <Text style={styles.auditTitle}>Diproses oleh:</Text>
                                            <Text style={styles.auditValue}>
                                                {selectedItem.processed_by_name}{" "}
                                                <Text style={{ fontWeight: "700" }}>
                                                    ({selectedItem.processed_by_role === "super_admin" ? "Super Admin" : "Admin"})
                                                </Text>
                                                {selectedItem.processed_at ? ` • ${formatDate(selectedItem.processed_at)}` : ""}
                                            </Text>
                                        </View>
                                    </View>
                                ) : null}

                                <View style={styles.modalFooterActions}>
                                    <TouchableOpacity
                                        style={styles.modalCloseActionBtn}
                                        onPress={() => setSelectedItem(null)}
                                    >
                                        <Text style={styles.modalCloseActionText}>Tutup</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.modalPrintActionBtn}
                                        onPress={() => handlePrintInvoice(selectedItem)}
                                        disabled={printingId === selectedItem.id}
                                        activeOpacity={0.8}
                                    >
                                        {printingId === selectedItem.id ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <>
                                                <Ionicons name="print-outline" size={16} color="#FFFFFF" />
                                                <Text style={styles.modalPrintActionText}>Cetak Faktur / Invoice</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : null}
                    </View>
                </View>
            </Modal>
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
    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        gap: 12,
        flexWrap: "wrap",
    },
    searchWrapper: {
        flex: 1,
        minWidth: 260,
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
    dateFilterWrapper: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 42,
    },
    dateFilterActive: {
        borderColor: "#C8102E",
        backgroundColor: "#FEF2F2",
    },
    dateInput: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#111827",
        padding: 0,
        minWidth: 110,
    },
    clearDateBtn: {
        padding: 4,
        marginLeft: 2,
    },
    countBadge: {
        backgroundColor: "#D1FAE5",
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
        height: 42,
        justifyContent: "center",
        alignItems: "center",
    },
    countBadgeText: {
        fontFamily: "Poppins_700Bold",
        color: "#065F46",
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
        minWidth: 900,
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
        minWidth: 135,
        paddingRight: 10,
    },
    colPelanggan: {
        flex: 1.6,
        minWidth: 155,
        paddingRight: 10,
    },
    colKendaraan: {
        flex: 1.5,
        minWidth: 145,
        paddingRight: 10,
    },
    colBengkel: {
        flex: 1.3,
        minWidth: 130,
        paddingRight: 10,
    },
    colTanggal: {
        flex: 1.2,
        minWidth: 115,
        paddingRight: 10,
    },
    colBiaya: {
        flex: 1.2,
        minWidth: 115,
        paddingRight: 10,
    },
    colAksi: {
        flex: 0.9,
        minWidth: 80,
        justifyContent: "center",
    },
    codeText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        fontWeight: "700",
        color: "#111827",
    },
    doneBadge: {
        backgroundColor: "#D1FAE5",
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: "flex-start",
        marginTop: 4,
    },
    doneBadgeText: {
        fontFamily: "Poppins_700Bold",
        color: "#065F46",
        fontSize: 10,
        fontWeight: "700",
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
    iconBtn: {
        padding: 6,
        borderRadius: 6,
        backgroundColor: "#EFF6FF",
    },
    printIconBtn: {
        padding: 6,
        borderRadius: 6,
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    exportGroup: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    exportExcelBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#ECFDF5",
        borderWidth: 1,
        borderColor: "#A7F3D0",
        paddingHorizontal: 12,
        height: 42,
        borderRadius: 8,
    },
    exportExcelText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12.5,
        fontWeight: "600",
        color: "#065F46",
    },
    exportPdfBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FECACA",
        paddingHorizontal: 12,
        height: 42,
        borderRadius: 8,
    },
    exportPdfText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12.5,
        fontWeight: "600",
        color: "#C8102E",
    },
    feedbackBanner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        padding: 12,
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
    modalFooterActions: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 10,
        marginTop: 18,
        paddingTop: 14,
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB",
    },
    modalCloseActionBtn: {
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 8,
        backgroundColor: "#F3F4F6",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    modalCloseActionText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#4B5563",
    },
    modalPrintActionBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 8,
        backgroundColor: "#C8102E",
    },
    modalPrintActionText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#FFFFFF",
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
    noteBox: {
        backgroundColor: "#F9FAFB",
        padding: 12,
        borderRadius: 8,
        marginTop: 10,
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    noteLabel: {
        fontFamily: "Poppins_700Bold",
        fontSize: 12,
        fontWeight: "700",
        color: "#374151",
        marginBottom: 2,
    },
    noteText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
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
});
