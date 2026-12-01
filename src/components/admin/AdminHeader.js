import Ionicons from "@expo/vector-icons/Ionicons";
import { router, usePathname } from "expo-router";
import React from "react";
import {
    Image,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from "react-native";

export default function AdminHeader({
    title,
    subtitle,
    onToggleSidebar,
    onRefresh,
    refreshing = false,
    adminUser,
    onLogout,
}) {
    const { width } = useWindowDimensions();
    const pathname = usePathname();
    const isMobile = width < 768;
    const isSuperAdmin = adminUser?.role === "super_admin";
    const isProfilePage = pathname === "/admin/profile";

    const handleOpenProfile = () => {
        if (!isProfilePage) {
            router.push("/admin/profile");
        }
    };

    return (
        <View style={[styles.headerContainer, isMobile && styles.headerContainerMobile]}>
            {/* TOP BAR */}
            <View style={styles.headerTopRow}>
                {/* LEFT SECTION */}
                <View style={styles.leftSection}>
                    {isMobile ? (
                        <View style={styles.mobileBrandRow}>
                            <TouchableOpacity
                                onPress={onToggleSidebar}
                                style={styles.menuButton}
                                activeOpacity={0.7}
                                accessibilityLabel="Buka menu navigasi"
                            >
                                <Ionicons name="menu-outline" size={24} color="#1F2937" />
                            </TouchableOpacity>

                            <View style={styles.mobileBrandIdentity}>
                                <Image
                                    source={require("../../../assets/images/autocare-logo.png")}
                                    style={styles.mobileLogo}
                                    resizeMode="contain"
                                />
                                <View>
                                    <Text style={styles.mobileBrandTitle}>AutoCare</Text>
                                    <View style={styles.mobileAdminPill}>
                                        <Text style={styles.mobileAdminPillText}>ADMIN</Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    ) : (
                        <View style={styles.desktopTitleSection}>
                            <Text style={styles.title} numberOfLines={1}>
                                {title}
                            </Text>
                            {subtitle ? (
                                <Text style={styles.subtitle} numberOfLines={1}>
                                    {subtitle}
                                </Text>
                            ) : null}
                        </View>
                    )}
                </View>

                {/* RIGHT ACTIONS */}
                <View style={styles.rightSection}>
                    {/* REFRESH BUTTON */}
                    {onRefresh ? (
                        <TouchableOpacity
                            onPress={onRefresh}
                            style={styles.actionBtn}
                            disabled={refreshing}
                            activeOpacity={0.7}
                            accessibilityLabel="Muat ulang data"
                        >
                            <Ionicons
                                name="refresh-outline"
                                size={19}
                                color={refreshing ? "#9CA3AF" : "#4B5563"}
                            />
                        </TouchableOpacity>
                    ) : null}

                    {/* MOBILE QUICK LOGOUT BUTTON */}
                    {isMobile && onLogout ? (
                        <TouchableOpacity
                            onPress={onLogout}
                            style={[styles.actionBtn, styles.logoutActionBtn]}
                            activeOpacity={0.7}
                            accessibilityLabel="Keluar dari akun admin"
                        >
                            <Ionicons name="log-out-outline" size={19} color="#DC2626" />
                        </TouchableOpacity>
                    ) : null}

                    {/* ADMIN PROFILE AVATAR / BADGE (CLICKABLE -> /admin/profile) */}
                    <TouchableOpacity
                        style={[styles.profileBadge, isProfilePage && styles.profileBadgeActive]}
                        onPress={handleOpenProfile}
                        activeOpacity={0.75}
                        accessibilityLabel="Buka halaman Profil Admin"
                        title="Lihat & Edit Profil Saya"
                    >
                        <View style={[styles.headerAvatar, isSuperAdmin && styles.headerAvatarSuper]}>
                            <Text style={styles.headerAvatarText}>
                                {(adminUser?.nama || "A").charAt(0).toUpperCase()}
                            </Text>
                        </View>

                        {!isMobile ? (
                            <View style={styles.adminMeta}>
                                <Text style={styles.adminName} numberOfLines={1}>
                                    {adminUser?.nama || "Admin"}
                                </Text>
                                <View style={styles.headerRoleRow}>
                                    <View style={[styles.headerRoleBadge, isSuperAdmin ? styles.headerRoleBadgeSuper : styles.headerRoleBadgeAdmin]}>
                                        <Text style={[styles.headerRoleText, isSuperAdmin ? styles.headerRoleTextSuper : styles.headerRoleTextAdmin]}>
                                            {isSuperAdmin ? "Super Admin" : "Admin"}
                                        </Text>
                                    </View>
                                    {adminUser?.email ? (
                                        <Text style={styles.headerEmail} numberOfLines={1}>
                                            • {adminUser.email}
                                        </Text>
                                    ) : null}
                                </View>
                            </View>
                        ) : null}
                        {!isMobile ? (
                            <Ionicons
                                name="chevron-forward"
                                size={15}
                                color={isProfilePage ? "#C8102E" : "#9CA3AF"}
                                style={{ marginLeft: 2 }}
                            />
                        ) : null}
                    </TouchableOpacity>
                </View>
            </View>

            {/* MOBILE PAGE TITLE SUB-BAR */}
            {isMobile && title ? (
                <View style={styles.mobileTitleSubBar}>
                    <Text style={styles.mobilePageTitle} numberOfLines={1}>
                        {title}
                    </Text>
                    {subtitle ? (
                        <Text style={styles.mobilePageSubtitle} numberOfLines={1}>
                            {subtitle}
                        </Text>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    headerContainer: {
        backgroundColor: "#FFFFFF",
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
        paddingHorizontal: 24,
        paddingVertical: 14,
        zIndex: 20,
    },
    headerContainerMobile: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 10,
    },
    headerTopRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    leftSection: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    desktopTitleSection: {
        flex: 1,
    },
    title: {
        fontFamily: "Poppins_700Bold",
        fontSize: 18,
        fontWeight: "700",
        color: "#111827",
    },
    subtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        marginTop: 2,
    },
    mobileBrandRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    menuButton: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    mobileBrandIdentity: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    mobileLogo: {
        width: 28,
        height: 28,
    },
    mobileBrandTitle: {
        fontFamily: "Poppins_800ExtraBold",
        fontSize: 14,
        fontWeight: "800",
        color: "#111827",
        lineHeight: 16,
    },
    mobileAdminPill: {
        backgroundColor: "#FEE2E2",
        paddingHorizontal: 5,
        paddingVertical: 1,
        borderRadius: 3,
        alignSelf: "flex-start",
        marginTop: 1,
    },
    mobileAdminPillText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 8,
        fontWeight: "700",
        color: "#C8102E",
        letterSpacing: 0.5,
    },
    rightSection: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    actionBtn: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    logoutActionBtn: {
        backgroundColor: "#FEF2F2",
        borderColor: "#FEE2E2",
    },
    profileBadge: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "transparent",
    },
    profileBadgeActive: {
        backgroundColor: "#FEF2F2",
        borderColor: "#FECACA",
    },
    headerAvatar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#C8102E",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#C8102E",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    headerAvatarSuper: {
        backgroundColor: "#7C3AED",
        shadowColor: "#7C3AED",
    },
    headerAvatarText: {
        fontFamily: "Poppins_700Bold",
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 13,
    },
    adminMeta: {
        marginLeft: 10,
    },
    adminName: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 13,
        fontWeight: "600",
        color: "#1F2937",
        maxWidth: 180,
    },
    headerRoleRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 1,
    },
    headerRoleBadge: {
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
    },
    headerRoleBadgeSuper: {
        backgroundColor: "#F5F3FF",
        borderWidth: 1,
        borderColor: "#DDD6FE",
    },
    headerRoleBadgeAdmin: {
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    headerRoleText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 10,
        fontWeight: "700",
    },
    headerRoleTextSuper: {
        color: "#7C3AED",
    },
    headerRoleTextAdmin: {
        color: "#2563EB",
    },
    headerEmail: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginLeft: 4,
        maxWidth: 160,
    },
    adminRole: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
    },
    mobileTitleSubBar: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: "#F3F4F6",
    },
    mobilePageTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 15,
        fontWeight: "700",
        color: "#111827",
    },
    mobilePageSubtitle: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#6B7280",
        marginTop: 1,
    },
});
