import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    SafeAreaView,
    StyleSheet,
    View,
    useWindowDimensions,
} from "react-native";
import { adminApi } from "../../services/adminApi";
import AdminConfirmModal from "./AdminConfirmModal";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout({
    title,
    subtitle,
    children,
    onRefresh,
    refreshing = false,
    profileVersion = 0,
}) {
    const { width } = useWindowDimensions();
    const isMobile = width < 768;

    const [adminUser, setAdminUser] = useState(null);
    const [authChecking, setAuthChecking] = useState(true);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [logoutModalVisible, setLogoutModalVisible] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    const handleConfirmLogout = async () => {
        try {
            setIsLoggingOut(true);
            setLogoutError("");
            await adminApi.logout();
            setLogoutModalVisible(false);
            setIsLoggingOut(false);
            // Navigate to Goodbye Screen
            router.replace("/admin/goodbye");
        } catch (err) {
            setIsLoggingOut(false);
            setLogoutError(err?.message || "Gagal melakukan proses logout");
        }
    };

    useEffect(() => {
        let isMounted = true;
        const checkAuth = async () => {
            try {
                const stored = await adminApi.getStoredAdmin();
                const rawUser = await AsyncStorage.getItem("autocare_user");
                const parsedUser = rawUser ? JSON.parse(rawUser) : null;
                const userRole = String(parsedUser?.role || "").trim().toLowerCase();

                if (!stored || (stored.role !== "admin" && stored.role !== "super_admin")) {
                    if (userRole && userRole !== "admin" && userRole !== "super_admin") {
                        // Jika user biasa mencoba membuka URL dashboard admin, arahkan kembali ke Home User
                        router.replace("/home");
                    } else {
                        router.replace("/login");
                    }
                    return;
                }
                if (isMounted) {
                    setAdminUser(stored);
                    setAuthChecking(false);
                }

                // Verify token with backend & sync latest role/profile to AsyncStorage
                adminApi
                    .getMe()
                    .then(async (res) => {
                        if (isMounted) {
                            const freshRole = String(res?.admin?.role || "").trim().toLowerCase();
                            if (res && res.admin && (freshRole === "admin" || freshRole === "super_admin")) {
                                const normalizedAdmin = { ...res.admin, role: freshRole };
                                setAdminUser(normalizedAdmin);
                                try {
                                    await AsyncStorage.setItem("autocare_admin_user", JSON.stringify(normalizedAdmin));
                                    await AsyncStorage.setItem("autocare_user", JSON.stringify(normalizedAdmin));
                                } catch (_) {}
                            } else {
                                if (userRole && userRole !== "admin" && userRole !== "super_admin") {
                                    router.replace("/home");
                                } else {
                                    router.replace("/login");
                                }
                            }
                        }
                    })
                    .catch(() => {
                        if (userRole && userRole !== "admin" && userRole !== "super_admin") {
                            router.replace("/home");
                        } else {
                            router.replace("/login");
                        }
                    });
            } catch {
                const rawUser = await AsyncStorage.getItem("autocare_user");
                const parsedUser = rawUser ? JSON.parse(rawUser) : null;
                const userRole = String(parsedUser?.role || "").trim().toLowerCase();
                if (userRole && userRole !== "admin" && userRole !== "super_admin") {
                    router.replace("/home");
                } else {
                    router.replace("/login");
                }
            }
        };

        checkAuth();
        return () => {
            isMounted = false;
        };
    }, [profileVersion]);

    if (authChecking) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#C8102E" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.body}>
                {/* DESKTOP SIDEBAR */}
                {!isMobile ? (
                    <AdminSidebar
                        adminUser={adminUser}
                        onLogout={() => setLogoutModalVisible(true)}
                    />
                ) : null}

                {/* MOBILE SIDEBAR DRAWER */}
                {isMobile ? (
                    <Modal
                        visible={mobileDrawerOpen}
                        animationType="slide"
                        transparent={true}
                        onRequestClose={() => setMobileDrawerOpen(false)}
                    >
                        <View style={styles.drawerOverlay}>
                            <View style={styles.drawerCard}>
                                <AdminSidebar
                                    adminUser={adminUser}
                                    onClose={() => setMobileDrawerOpen(false)}
                                    onLogout={() => {
                                        setMobileDrawerOpen(false);
                                        setLogoutModalVisible(true);
                                    }}
                                />
                            </View>
                            <View
                                style={styles.drawerBackdrop}
                                onTouchEnd={() => setMobileDrawerOpen(false)}
                            />
                        </View>
                    </Modal>
                ) : null}

                {/* MAIN CONTENT AREA */}
                <View style={styles.mainContent}>
                    <AdminHeader
                        title={title}
                        subtitle={subtitle}
                        onToggleSidebar={() => setMobileDrawerOpen(!mobileDrawerOpen)}
                        onRefresh={onRefresh}
                        refreshing={refreshing}
                        adminUser={adminUser}
                        onLogout={() => setLogoutModalVisible(true)}
                    />
                    <View style={styles.contentBody}>{children}</View>
                </View>
            </View>

            {/* LOGOUT CONFIRMATION MODAL */}
            <AdminConfirmModal
                visible={logoutModalVisible}
                title="Konfirmasi Logout"
                message="Apakah Anda yakin ingin keluar dari akun Admin?"
                confirmText="Ya, Logout"
                cancelText="Batal"
                confirmColor="#C8102E"
                icon="log-out-outline"
                iconColor="#C8102E"
                iconBg="#FEE2E2"
                loading={isLoggingOut}
                onCancel={() => !isLoggingOut && setLogoutModalVisible(false)}
                onConfirm={handleConfirmLogout}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F9FAFB",
    },
    loadingContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F9FAFB",
    },
    body: {
        flex: 1,
        flexDirection: "row",
    },
    mainContent: {
        flex: 1,
        flexDirection: "column",
        backgroundColor: "#F9FAFB",
        minWidth: 0,
        width: "100%",
    },
    contentBody: {
        flex: 1,
        backgroundColor: "#F9FAFB",
        minWidth: 0,
        width: "100%",
    },
    drawerOverlay: {
        flex: 1,
        flexDirection: "row",
        backgroundColor: "rgba(0, 0, 0, 0.4)",
    },
    drawerCard: {
        width: 280,
        height: "100%",
        backgroundColor: "#FFFFFF",
    },
    drawerBackdrop: {
        flex: 1,
    },
});
