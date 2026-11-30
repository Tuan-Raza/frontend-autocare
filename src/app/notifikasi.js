import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DesktopSidebar from "../components/DesktopSidebar";
import RealtimeClock from "../components/RealtimeClock";
import { useNotification } from "../context/NotificationContext";
import { safeBack } from "../utils/navigation";

const RED = "#C8102E";

/**
 * Format relative time (e.g. "Baru saja", "5 menit yang lalu", "2 jam yang lalu", "Kemarin")
 */
function formatRelativeTime(dateString) {
    if (!dateString) return "";
    try {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffSec = Math.floor(diffMs / 1000);
        const diffMin = Math.floor(diffSec / 60);
        const diffHour = Math.floor(diffMin / 60);
        const diffDay = Math.floor(diffHour / 24);

        if (diffSec < 60) return "Baru saja";
        if (diffMin < 60) return `${diffMin} menit yang lalu`;
        if (diffHour < 24) return `${diffHour} jam yang lalu`;
        if (diffDay === 1) return "Kemarin";
        if (diffDay < 7) return `${diffDay} hari yang lalu`;

        return date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    } catch (_) {
        return "";
    }
}

/**
 * Format date (DD MMMM YYYY)
 */
function formatDate(dateString) {
    if (!dateString) return "-";
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    } catch (_) {
        return String(dateString);
    }
}

/**
 * Format currency to Rupiah
 */
function formatCurrency(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
}

export default function Notifikasi() {
    const { width } = useWindowDimensions();
    const isDesktop = Platform.OS === "web" && width >= 900;

    const {
        notifications,
        unreadCount,
        loading: contextLoading,
        refreshing,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
    } = useNotification();

    const [activeTab, setActiveTab] = useState("list"); // 'list' | 'settings'
    const [filter, setFilter] = useState("all"); // 'all' | 'unread' | 'booking'
    const [selectedNotification, setSelectedNotification] = useState(null);
    const [user, setUser] = useState(null);

    // Notification Settings State (Preserved)
    const [notifikasiUmum, setNotifikasiUmum] = useState(true);
    const [pengingatServis, setPengingatServis] = useState(true);
    const [statusBooking, setStatusBooking] = useState(true);
    const [promo, setPromo] = useState(false);

    // Refresh on screen focus
    useFocusEffect(
        useCallback(() => {
            fetchNotifications();
            loadUserData();
            loadSettings();
        }, [fetchNotifications])
    );

    const loadUserData = async () => {
        try {
            const userData = await AsyncStorage.getItem("autocare_user");
            if (userData) {
                setUser(JSON.parse(userData));
            }
        } catch (_) {}
    };

    const loadSettings = async () => {
        try {
            const saved = await AsyncStorage.getItem("autocare_notification_settings");
            if (saved) {
                const data = JSON.parse(saved);
                setNotifikasiUmum(data.notifikasiUmum ?? true);
                setPengingatServis(data.pengingatServis ?? true);
                setStatusBooking(data.statusBooking ?? true);
                setPromo(data.promo ?? false);
            }
        } catch (_) {}
    };

    const saveSetting = async (key, value) => {
        try {
            const saved = await AsyncStorage.getItem("autocare_notification_settings");
            const current = saved ? JSON.parse(saved) : {};
            const updated = { ...current, [key]: value };
            await AsyncStorage.setItem("autocare_notification_settings", JSON.stringify(updated));
        } catch (_) {}
    };

    const handleSelectNotification = (item) => {
        if (!item.is_read) {
            markAsRead(item.id);
        }
        setSelectedNotification(item);
    };

    // Filter notifications
    const filteredNotifications = notifications.filter((item) => {
        if (filter === "unread") return !item.is_read;
        if (filter === "booking") return item.type && item.type.startsWith("booking");
        return true;
    });

    const getStatusTheme = (type, bookingStatus) => {
        const key = (bookingStatus || type || "").toLowerCase();
        if (key.includes("dikonfirmasi") || key.includes("confirmed")) {
            return {
                icon: "shield-checkmark",
                iconColor: "#059669",
                iconBg: "#ECFDF5",
                badgeBg: "#ECFDF5",
                badgeBorder: "#A7F3D0",
                badgeText: "#059669",
                statusLabel: "Dikonfirmasi",
            };
        }
        if (key.includes("diproses") || key.includes("progress")) {
            return {
                icon: "construct",
                iconColor: "#2563EB",
                iconBg: "#EFF6FF",
                badgeBg: "#EFF6FF",
                badgeBorder: "#BFDBFE",
                badgeText: "#2563EB",
                statusLabel: "Diproses",
            };
        }
        if (key.includes("selesai") || key.includes("completed")) {
            return {
                icon: "checkmark-done-circle",
                iconColor: "#059669",
                iconBg: "#ECFDF5",
                badgeBg: "#ECFDF5",
                badgeBorder: "#A7F3D0",
                badgeText: "#059669",
                statusLabel: "Selesai",
            };
        }
        if (key.includes("dibatalkan") || key.includes("cancel")) {
            return {
                icon: "close-circle",
                iconColor: "#DC2626",
                iconBg: "#FEF2F2",
                badgeBg: "#FEF2F2",
                badgeBorder: "#FECACA",
                badgeText: "#DC2626",
                statusLabel: "Dibatalkan",
            };
        }
        return {
            icon: "time",
            iconColor: "#D97706",
            iconBg: "#FEF3C7",
            badgeBg: "#FEF3C7",
            badgeBorder: "#FDE68A",
            badgeText: "#D97706",
            statusLabel: "Menunggu",
        };
    };

    // Content view
    const renderContent = () => {
        if (activeTab === "settings") {
            return (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.settingsContent}>
                    <View style={styles.settingsCard}>
                        <Text style={styles.settingsCardTitle}>Preferensi Notifikasi</Text>
                        <Text style={styles.settingsCardSubtitle}>
                            Atur notifikasi yang ingin Anda terima di aplikasi AutoCare
                        </Text>

                        <View style={styles.settingItem}>
                            <View style={styles.settingTextCol}>
                                <Text style={styles.settingTitle}>Notifikasi Umum</Text>
                                <Text style={styles.settingDesc}>Informasi pembaruan dan tips servis AutoCare</Text>
                            </View>
                            <Switch
                                value={notifikasiUmum}
                                onValueChange={(val) => {
                                    setNotifikasiUmum(val);
                                    saveSetting("notifikasiUmum", val);
                                }}
                                trackColor={{ false: "#D1D5DB", true: "#FECACA" }}
                                thumbColor={notifikasiUmum ? RED : "#9CA3AF"}
                            />
                        </View>

                        <View style={styles.settingDivider} />

                        <View style={styles.settingItem}>
                            <View style={styles.settingTextCol}>
                                <Text style={styles.settingTitle}>Status Booking Servis</Text>
                                <Text style={styles.settingDesc}>
                                    Pemberitahuan real-time saat status booking dikonfirmasi, diproses, atau selesai
                                </Text>
                            </View>
                            <Switch
                                value={statusBooking}
                                onValueChange={(val) => {
                                    setStatusBooking(val);
                                    saveSetting("statusBooking", val);
                                }}
                                trackColor={{ false: "#D1D5DB", true: "#FECACA" }}
                                thumbColor={statusBooking ? RED : "#9CA3AF"}
                            />
                        </View>

                        <View style={styles.settingDivider} />

                        <View style={styles.settingItem}>
                            <View style={styles.settingTextCol}>
                                <Text style={styles.settingTitle}>Pengingat Servis Berkala</Text>
                                <Text style={styles.settingDesc}>
                                    Pengingat jadwal servis rutin berdasarkan kilometer kendaraan
                                </Text>
                            </View>
                            <Switch
                                value={pengingatServis}
                                onValueChange={(val) => {
                                    setPengingatServis(val);
                                    saveSetting("pengingatServis", val);
                                }}
                                trackColor={{ false: "#D1D5DB", true: "#FECACA" }}
                                thumbColor={pengingatServis ? RED : "#9CA3AF"}
                            />
                        </View>

                        <View style={styles.settingDivider} />

                        <View style={styles.settingItem}>
                            <View style={styles.settingTextCol}>
                                <Text style={styles.settingTitle}>Promo & Diskon Khusus</Text>
                                <Text style={styles.settingDesc}>Penawaran voucher dan potongan harga spesial</Text>
                            </View>
                            <Switch
                                value={promo}
                                onValueChange={(val) => {
                                    setPromo(val);
                                    saveSetting("promo", val);
                                }}
                                trackColor={{ false: "#D1D5DB", true: "#FECACA" }}
                                thumbColor={promo ? RED : "#9CA3AF"}
                            />
                        </View>
                    </View>
                </ScrollView>
            );
        }

        // Notification List View
        return (
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listScrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchNotifications(true)}
                        tintColor={RED}
                    />
                }
            >
                {/* TOOLBAR: ACTION & FILTERS */}
                <View style={styles.toolbarRow}>
                    <View style={styles.filterGroup}>
                        <TouchableOpacity
                            style={[styles.filterChip, filter === "all" && styles.filterChipActive]}
                            onPress={() => setFilter("all")}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.filterChipText, filter === "all" && styles.filterChipTextActive]}>
                                Semua ({notifications.length})
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.filterChip, filter === "unread" && styles.filterChipActive]}
                            onPress={() => setFilter("unread")}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.filterChipText, filter === "unread" && styles.filterChipTextActive]}>
                                Belum Dibaca {unreadCount > 0 ? `(${unreadCount})` : ""}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.filterChip, filter === "booking" && styles.filterChipActive]}
                            onPress={() => setFilter("booking")}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.filterChipText, filter === "booking" && styles.filterChipTextActive]}>
                                Booking Servis
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {unreadCount > 0 ? (
                        <TouchableOpacity
                            style={styles.markAllBtn}
                            onPress={markAllAsRead}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="checkmark-done" size={16} color={RED} />
                            <Text style={styles.markAllBtnText}>Tandai Semua Dibaca</Text>
                        </TouchableOpacity>
                    ) : null}
                </View>

                {/* NOTIFICATION FEED */}
                {contextLoading && notifications.length === 0 ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color={RED} />
                        <Text style={styles.loadingText}>Memuat notifikasi...</Text>
                    </View>
                ) : filteredNotifications.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <View style={styles.emptyIconBox}>
                            <Ionicons name="notifications-off-outline" size={48} color="#9CA3AF" />
                        </View>
                        <Text style={styles.emptyTitle}>
                            {filter === "unread" ? "Tidak Ada Notifikasi Belum Dibaca" : "Belum Ada Notifikasi"}
                        </Text>
                        <Text style={styles.emptyDesc}>
                            {filter === "unread"
                                ? "Semua pemberitahuan sudah Anda baca. Notifikasi baru akan otomatis muncul di sini."
                                : "Pemberitahuan konfirmasi booking dan proses servis kendaraan Anda akan masuk secara otomatis di sini."}
                        </Text>
                        <TouchableOpacity
                            style={styles.emptyActionBtn}
                            onPress={() => router.push("/booking")}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="calendar-outline" size={16} color="#FFFFFF" />
                            <Text style={styles.emptyActionBtnText}>Booking Servis Sekarang</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    filteredNotifications.map((item) => {
                        const theme = getStatusTheme(item.type, item.booking_status);
                        const isUnread = !item.is_read;

                        return (
                            <TouchableOpacity
                                key={item.id}
                                style={[styles.notifCard, isUnread && styles.notifCardUnread]}
                                onPress={() => handleSelectNotification(item)}
                                activeOpacity={0.85}
                            >
                                {/* CARD HEADER */}
                                <View style={styles.cardHeader}>
                                    <View style={[styles.cardIconBox, { backgroundColor: theme.iconBg }]}>
                                        <Ionicons name={theme.icon} size={20} color={theme.iconColor} />
                                    </View>

                                    <View style={styles.cardHeaderTextCol}>
                                        <View style={styles.cardHeaderTopLine}>
                                            <Text style={[styles.cardTitle, isUnread && styles.cardTitleUnread]}>
                                                {item.title}
                                            </Text>
                                            {isUnread ? (
                                                <View style={styles.newBadge}>
                                                    <Text style={styles.newBadgeText}>Baru</Text>
                                                </View>
                                            ) : null}
                                        </View>
                                        <Text style={styles.relativeTime}>{formatRelativeTime(item.created_at)}</Text>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.deleteIconBtn}
                                        onPress={() => deleteNotification(item.id)}
                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    >
                                        <Ionicons name="trash-outline" size={16} color="#9CA3AF" />
                                    </TouchableOpacity>
                                </View>

                                {/* CARD MESSAGE */}
                                <Text style={styles.cardMessage}>{item.message}</Text>

                                {/* DETAILED SERVICE INFO BOX (IF LINKED TO A BOOKING) */}
                                {item.kode_booking ? (
                                    <View style={styles.serviceMetaBox}>
                                        <View style={styles.metaRow}>
                                            <Ionicons name="receipt-outline" size={14} color="#6B7280" />
                                            <Text style={styles.metaLabel}>Kode Booking:</Text>
                                            <Text style={styles.metaCodeText}>#{item.kode_booking}</Text>
                                        </View>

                                        {item.merek || item.model ? (
                                            <View style={styles.metaRow}>
                                                <Ionicons name="car-outline" size={14} color="#6B7280" />
                                                <Text style={styles.metaLabel}>Kendaraan:</Text>
                                                <Text style={styles.metaValueText}>
                                                    {item.merek} {item.model} {item.nomor_polisi ? `(${item.nomor_polisi})` : ""}
                                                </Text>
                                            </View>
                                        ) : null}

                                        {item.nama_bengkel ? (
                                            <View style={styles.metaRow}>
                                                <Ionicons name="business-outline" size={14} color="#6B7280" />
                                                <Text style={styles.metaLabel}>Bengkel:</Text>
                                                <Text style={styles.metaValueText}>{item.nama_bengkel}</Text>
                                            </View>
                                        ) : null}

                                        {item.tanggal_booking ? (
                                            <View style={styles.metaRow}>
                                                <Ionicons name="calendar-outline" size={14} color="#6B7280" />
                                                <Text style={styles.metaLabel}>Jadwal Servis:</Text>
                                                <Text style={styles.metaValueText}>
                                                    {formatDate(item.tanggal_booking)}{" "}
                                                    {item.jam_booking ? `• ${item.jam_booking} WIB` : ""}
                                                </Text>
                                            </View>
                                        ) : null}

                                        <View style={styles.metaBottomRow}>
                                            <View
                                                style={[
                                                    styles.statusPill,
                                                    {
                                                        backgroundColor: theme.badgeBg,
                                                        borderColor: theme.badgeBorder,
                                                    },
                                                ]}
                                            >
                                                <Text style={[styles.statusPillText, { color: theme.badgeText }]}>
                                                    {theme.statusLabel}
                                                </Text>
                                            </View>

                                            <Text style={styles.clickDetailHint}>Ketuk untuk detail →</Text>
                                        </View>
                                    </View>
                                ) : null}
                            </TouchableOpacity>
                        );
                    })
                )}
            </ScrollView>
        );
    };

    // =========================================================
    // DESKTOP LAYOUT WRAPPER
    // =========================================================
    if (isDesktop) {
        return (
            <View style={styles.desktopContainer}>
                <DesktopSidebar activeMenu="home" user={user} namaUser={user?.nama || "Pelanggan"} />

                <View style={styles.desktopMain}>
                    {/* DESKTOP TOPBAR */}
                    <View style={styles.desktopTopbar}>
                        <View>
                            <Text style={styles.desktopTopTitle}>Notifikasi AutoCare</Text>
                            <Text style={styles.desktopTopSubtitle}>
                                Pantau status booking, konfirmasi bengkel, dan informasi servis kendaraan Anda
                            </Text>
                        </View>

                        <View style={styles.desktopTopActions}>
                            <RealtimeClock isDesktop />
                            {unreadCount > 0 ? (
                                <View style={styles.desktopUnreadPill}>
                                    <Ionicons name="notifications" size={14} color="#FFFFFF" />
                                    <Text style={styles.desktopUnreadPillText}>{unreadCount} Belum Dibaca</Text>
                                </View>
                            ) : null}
                        </View>
                    </View>

                    {/* DESKTOP TAB NAVIGATION */}
                    <View style={styles.tabNavContainer}>
                        <TouchableOpacity
                            style={[styles.tabNavBtn, activeTab === "list" && styles.tabNavBtnActive]}
                            onPress={() => setActiveTab("list")}
                        >
                            <Ionicons
                                name="notifications-outline"
                                size={17}
                                color={activeTab === "list" ? RED : "#6B7280"}
                            />
                            <Text style={[styles.tabNavText, activeTab === "list" && styles.tabNavTextActive]}>
                                Pemberitahuan ({notifications.length})
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.tabNavBtn, activeTab === "settings" && styles.tabNavBtnActive]}
                            onPress={() => setActiveTab("settings")}
                        >
                            <Ionicons
                                name="settings-outline"
                                size={17}
                                color={activeTab === "settings" ? RED : "#6B7280"}
                            />
                            <Text style={[styles.tabNavText, activeTab === "settings" && styles.tabNavTextActive]}>
                                Pengaturan Notifikasi
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.desktopContentWrapper}>{renderContent()}</View>
                </View>

                {/* NOTIFICATION DETAIL MODAL */}
                {renderDetailModal()}
            </View>
        );
    }

    // =========================================================
    // MOBILE LAYOUT
    // =========================================================
    return (
        <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
            {/* MOBILE HEADER */}
            <View style={styles.mobileHeader}>
                <TouchableOpacity
                    style={styles.backButton}
                    activeOpacity={0.7}
                    onPress={() => safeBack("/home")}
                >
                    <Ionicons name="arrow-back" size={22} color="#111827" />
                </TouchableOpacity>

                <View style={styles.mobileHeaderCenter}>
                    <Text style={styles.mobileHeaderTitle}>Notifikasi</Text>
                    {unreadCount > 0 ? (
                        <View style={styles.mobileHeaderBadge}>
                            <Text style={styles.mobileHeaderBadgeText}>{unreadCount} Baru</Text>
                        </View>
                    ) : null}
                </View>

                <TouchableOpacity
                    style={styles.settingsIconBtn}
                    onPress={() => setActiveTab(activeTab === "list" ? "settings" : "list")}
                >
                    <Ionicons
                        name={activeTab === "list" ? "options-outline" : "list-outline"}
                        size={22}
                        color="#4B5563"
                    />
                </TouchableOpacity>
            </View>

            {/* TAB SELECTOR ON MOBILE */}
            <View style={styles.mobileTabBar}>
                <TouchableOpacity
                    style={[styles.mobileTabBtn, activeTab === "list" && styles.mobileTabBtnActive]}
                    onPress={() => setActiveTab("list")}
                >
                    <Text style={[styles.mobileTabBtnText, activeTab === "list" && styles.mobileTabBtnTextActive]}>
                        Pemberitahuan
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.mobileTabBtn, activeTab === "settings" && styles.mobileTabBtnActive]}
                    onPress={() => setActiveTab("settings")}
                >
                    <Text style={[styles.mobileTabBtnText, activeTab === "settings" && styles.mobileTabBtnTextActive]}>
                        Pengaturan
                    </Text>
                </TouchableOpacity>
            </View>

            {renderContent()}

            {/* NOTIFICATION DETAIL MODAL */}
            {renderDetailModal()}
        </SafeAreaView>
    );

    // =========================================================
    // DETAIL MODAL COMPONENT
    // =========================================================
    function renderDetailModal() {
        if (!selectedNotification) return null;

        const theme = getStatusTheme(
            selectedNotification.type,
            selectedNotification.booking_status
        );

        return (
            <Modal
                visible={!!selectedNotification}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setSelectedNotification(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        {/* MODAL HEADER */}
                        <View style={styles.modalHeader}>
                            <View style={[styles.modalHeaderIcon, { backgroundColor: theme.iconBg }]}>
                                <Ionicons name={theme.icon} size={22} color={theme.iconColor} />
                            </View>
                            <View style={{ flex: 1, marginLeft: 10 }}>
                                <Text style={styles.modalHeaderTitle} numberOfLines={1}>
                                    {selectedNotification.title}
                                </Text>
                                <Text style={styles.modalHeaderTime}>
                                    {formatRelativeTime(selectedNotification.created_at)}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={() => setSelectedNotification(null)}>
                                <Ionicons name="close" size={22} color="#9CA3AF" />
                            </TouchableOpacity>
                        </View>

                        {/* MODAL BODY */}
                        <ScrollView style={styles.modalBody}>
                            <Text style={styles.modalMessage}>{selectedNotification.message}</Text>

                            {selectedNotification.kode_booking ? (
                                <View style={styles.modalBookingSection}>
                                    <Text style={styles.modalSectionTitle}>Informasi Booking</Text>

                                    <View style={styles.modalInfoRow}>
                                        <Text style={styles.modalInfoLabel}>Kode Booking:</Text>
                                        <Text style={styles.modalInfoCode}>
                                            #{selectedNotification.kode_booking}
                                        </Text>
                                    </View>

                                    <View style={styles.modalInfoRow}>
                                        <Text style={styles.modalInfoLabel}>Status Servis:</Text>
                                        <View
                                            style={[
                                                styles.statusPill,
                                                {
                                                    backgroundColor: theme.badgeBg,
                                                    borderColor: theme.badgeBorder,
                                                },
                                            ]}
                                        >
                                            <Text style={[styles.statusPillText, { color: theme.badgeText }]}>
                                                {theme.statusLabel}
                                            </Text>
                                        </View>
                                    </View>

                                    {selectedNotification.nama_bengkel ? (
                                        <View style={styles.modalInfoRow}>
                                            <Text style={styles.modalInfoLabel}>Bengkel:</Text>
                                            <Text style={styles.modalInfoVal}>
                                                {selectedNotification.nama_bengkel}
                                            </Text>
                                        </View>
                                    ) : null}

                                    {selectedNotification.tanggal_booking ? (
                                        <View style={styles.modalInfoRow}>
                                            <Text style={styles.modalInfoLabel}>Jadwal Servis:</Text>
                                            <Text style={styles.modalInfoVal}>
                                                {formatDate(selectedNotification.tanggal_booking)}{" "}
                                                {selectedNotification.jam_booking
                                                    ? `• ${selectedNotification.jam_booking} WIB`
                                                    : ""}
                                            </Text>
                                        </View>
                                    ) : null}

                                    {selectedNotification.merek || selectedNotification.model ? (
                                        <View style={styles.modalInfoRow}>
                                            <Text style={styles.modalInfoLabel}>Kendaraan:</Text>
                                            <Text style={styles.modalInfoVal}>
                                                {selectedNotification.merek} {selectedNotification.model}
                                            </Text>
                                        </View>
                                    ) : null}

                                    {selectedNotification.total_harga ? (
                                        <View style={styles.modalInfoRow}>
                                            <Text style={styles.modalInfoLabel}>Total Biaya:</Text>
                                            <Text style={[styles.modalInfoVal, { color: "#059669", fontWeight: "700" }]}>
                                                {formatCurrency(selectedNotification.total_harga)}
                                            </Text>
                                        </View>
                                    ) : null}

                                    {selectedNotification.catatan_admin ? (
                                        <View style={styles.modalNoteBox}>
                                            <Text style={styles.modalNoteTitle}>Catatan Admin / Bengkel:</Text>
                                            <Text style={styles.modalNoteText}>
                                                {selectedNotification.catatan_admin}
                                            </Text>
                                        </View>
                                    ) : null}
                                </View>
                            ) : null}
                        </ScrollView>

                        {/* MODAL FOOTER */}
                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.modalCloseBtn}
                                onPress={() => setSelectedNotification(null)}
                            >
                                <Text style={styles.modalCloseBtnText}>Tutup</Text>
                            </TouchableOpacity>

                            {selectedNotification.booking_id ? (
                                <TouchableOpacity
                                    style={styles.modalActionBtn}
                                    onPress={() => {
                                        setSelectedNotification(null);
                                        router.push("/riwayat-servis");
                                    }}
                                >
                                    <Ionicons name="receipt-outline" size={16} color="#FFFFFF" />
                                    <Text style={styles.modalActionBtnText}>Lihat Riwayat Servis</Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    </View>
                </View>
            </Modal>
        );
    }
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#F9FAFB",
    },
    desktopContainer: {
        flex: 1,
        flexDirection: "row",
        backgroundColor: "#F9FAFB",
    },
    desktopMain: {
        flex: 1,
        flexDirection: "column",
        backgroundColor: "#F9FAFB",
        minWidth: 0,
    },
    desktopTopbar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 28,
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },
    desktopTopTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 20,
        fontWeight: "700",
        color: "#111827",
    },
    desktopTopSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#6B7280",
        marginTop: 2,
    },
    desktopTopActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
    },
    desktopUnreadPill: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: RED,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        gap: 6,
    },
    desktopUnreadPillText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        color: "#FFFFFF",
        fontWeight: "600",
    },
    desktopContentWrapper: {
        flex: 1,
        paddingHorizontal: 28,
        paddingTop: 16,
    },
    tabNavContainer: {
        flexDirection: "row",
        backgroundColor: "#F3F4F6",
        borderRadius: 10,
        padding: 4,
        marginHorizontal: 28,
        marginTop: 18,
        alignSelf: "flex-start",
        gap: 6,
    },
    tabNavBtn: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 7,
        paddingHorizontal: 16,
        borderRadius: 8,
        gap: 6,
    },
    tabNavBtnActive: {
        backgroundColor: "#FFFFFF",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
    },
    tabNavText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        color: "#6B7280",
        fontWeight: "600",
    },
    tabNavTextActive: {
        color: RED,
    },
    mobileHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },
    backButton: {
        padding: 6,
    },
    mobileHeaderCenter: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    mobileHeaderTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 17,
        fontWeight: "700",
        color: "#111827",
    },
    mobileHeaderBadge: {
        backgroundColor: RED,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
    },
    mobileHeaderBadgeText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        color: "#FFFFFF",
        fontWeight: "700",
    },
    settingsIconBtn: {
        padding: 6,
    },
    mobileTabBar: {
        flexDirection: "row",
        backgroundColor: "#FFFFFF",
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },
    mobileTabBtn: {
        flex: 1,
        paddingVertical: 11,
        alignItems: "center",
        borderBottomWidth: 2,
        borderBottomColor: "transparent",
    },
    mobileTabBtnActive: {
        borderBottomColor: RED,
    },
    mobileTabBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        color: "#6B7280",
    },
    mobileTabBtnTextActive: {
        color: RED,
        fontWeight: "700",
    },
    toolbarRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 14,
        flexWrap: "wrap",
        gap: 10,
    },
    filterGroup: {
        flexDirection: "row",
        gap: 8,
        flexWrap: "wrap",
    },
    filterChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    filterChipActive: {
        backgroundColor: RED,
        borderColor: RED,
    },
    filterChipText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        color: "#4B5563",
        fontWeight: "600",
    },
    filterChipTextActive: {
        color: "#FFFFFF",
    },
    markAllBtn: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 6,
        paddingHorizontal: 10,
        gap: 4,
    },
    markAllBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        color: RED,
        fontWeight: "600",
    },
    listScrollContent: {
        paddingBottom: 40,
        paddingHorizontal: Platform.OS === "web" ? 0 : 16,
    },
    centerBox: {
        paddingVertical: 60,
        alignItems: "center",
        justifyContent: "center",
    },
    loadingText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#6B7280",
        marginTop: 10,
    },
    emptyCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 32,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        marginTop: 20,
    },
    emptyIconBox: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    emptyTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 6,
        textAlign: "center",
    },
    emptyDesc: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#6B7280",
        textAlign: "center",
        lineHeight: 20,
        maxWidth: 380,
        marginBottom: 20,
    },
    emptyActionBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: RED,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        gap: 6,
    },
    emptyActionBtnText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        color: "#FFFFFF",
        fontWeight: "700",
    },
    notifCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    notifCardUnread: {
        backgroundColor: "#FFFBFB",
        borderColor: "#FECACA",
        borderLeftWidth: 4,
        borderLeftColor: RED,
    },
    cardHeader: {
        flexDirection: "row",
        alignItems: "flex-start",
        marginBottom: 10,
    },
    cardIconBox: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        flexShrink: 0,
    },
    cardHeaderTextCol: {
        flex: 1,
        paddingRight: 8,
    },
    cardHeaderTopLine: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        flexWrap: "wrap",
    },
    cardTitle: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 14,
        fontWeight: "600",
        color: "#374151",
    },
    cardTitleUnread: {
        fontFamily: "Poppins_700Bold",
        color: "#111827",
        fontWeight: "700",
    },
    newBadge: {
        backgroundColor: RED,
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 10,
    },
    newBadgeText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 9,
        color: "#FFFFFF",
        fontWeight: "700",
    },
    relativeTime: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#9CA3AF",
        marginTop: 2,
    },
    deleteIconBtn: {
        padding: 4,
    },
    cardMessage: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#4B5563",
        lineHeight: 19,
        marginBottom: 10,
    },
    serviceMetaBox: {
        backgroundColor: "#F9FAFB",
        borderRadius: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        gap: 6,
    },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    metaLabel: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
    },
    metaCodeText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 12,
        color: RED,
        fontWeight: "700",
    },
    metaValueText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        color: "#1F2937",
        fontWeight: "600",
    },
    metaBottomRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 6,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB",
    },
    statusPill: {
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: 6,
        borderWidth: 1,
        alignSelf: "flex-start",
    },
    statusPillText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
    },
    clickDetailHint: {
        fontFamily: "Poppins_500Medium",
        fontSize: 11,
        color: "#2563EB",
    },
    settingsContent: {
        paddingBottom: 40,
        paddingHorizontal: Platform.OS === "web" ? 0 : 16,
    },
    settingsCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 20,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        marginTop: 14,
    },
    settingsCardTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
    },
    settingsCardSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        marginBottom: 16,
        marginTop: 2,
    },
    settingItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        gap: 16,
    },
    settingTextCol: {
        flex: 1,
    },
    settingTitle: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#111827",
    },
    settingDesc: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        marginTop: 2,
        lineHeight: 16,
    },
    settingDivider: {
        height: 1,
        backgroundColor: "#F3F4F6",
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "center",
        alignItems: "center",
        padding: 16,
    },
    modalCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        width: "100%",
        maxWidth: 480,
        maxHeight: "85%",
        overflow: "hidden",
    },
    modalHeader: {
        flexDirection: "row",
        alignItems: "center",
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },
    modalHeaderIcon: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
    },
    modalHeaderTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 14,
        fontWeight: "700",
        color: "#111827",
    },
    modalHeaderTime: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#9CA3AF",
    },
    modalBody: {
        padding: 16,
    },
    modalMessage: {
        fontFamily: "Poppins_400Regular",
        fontSize: 13,
        color: "#374151",
        lineHeight: 20,
        marginBottom: 14,
    },
    modalBookingSection: {
        backgroundColor: "#F9FAFB",
        borderRadius: 10,
        padding: 14,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        gap: 8,
    },
    modalSectionTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 4,
    },
    modalInfoRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 2,
    },
    modalInfoLabel: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
    },
    modalInfoCode: {
        fontFamily: "Poppins_700Bold",
        fontSize: 12,
        color: RED,
    },
    modalInfoVal: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 12,
        color: "#111827",
    },
    modalNoteBox: {
        backgroundColor: "#FEF2F2",
        borderRadius: 6,
        padding: 10,
        marginTop: 6,
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    modalNoteTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        color: "#991B1B",
        marginBottom: 2,
    },
    modalNoteText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#7F1D1D",
    },
    modalFooter: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        padding: 14,
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB",
        gap: 10,
    },
    modalCloseBtn: {
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#D1D5DB",
    },
    modalCloseBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        color: "#4B5563",
    },
    modalActionBtn: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: RED,
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 8,
        gap: 6,
    },
    modalActionBtnText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        color: "#FFFFFF",
        fontWeight: "700",
    },
});
