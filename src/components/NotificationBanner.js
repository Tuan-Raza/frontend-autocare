import React from "react";
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useNotification } from "../context/NotificationContext";

export default function NotificationBanner() {
    const { toastNotification, dismissToast } = useNotification();

    if (!toastNotification) return null;

    const handlePress = () => {
        dismissToast();
        router.push("/notifikasi");
    };

    const isSuccess =
        toastNotification.type === "booking_dikonfirmasi" ||
        toastNotification.type === "booking_selesai";

    const isCancel = toastNotification.type === "booking_dibatalkan";

    const iconName = isSuccess
        ? "checkmark-circle"
        : isCancel
        ? "close-circle"
        : "notifications";

    const iconColor = isSuccess ? "#059669" : isCancel ? "#DC2626" : "#C8102E";
    const iconBg = isSuccess ? "#ECFDF5" : isCancel ? "#FEF2F2" : "#FEE2E2";

    return (
        <View style={styles.bannerWrapper}>
            <TouchableOpacity
                style={styles.bannerCard}
                activeOpacity={0.9}
                onPress={handlePress}
            >
                <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
                    <Ionicons name={iconName} size={22} color={iconColor} />
                </View>

                <View style={styles.textContainer}>
                    <View style={styles.titleRow}>
                        <Text style={styles.badgeLabel}>NOTIFIKASI BARU</Text>
                    </View>
                    <Text style={styles.title} numberOfLines={1}>
                        {toastNotification.title}
                    </Text>
                    <Text style={styles.message} numberOfLines={2}>
                        {toastNotification.message}
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={dismissToast}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="close" size={18} color="#9CA3AF" />
                </TouchableOpacity>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    bannerWrapper: {
        position: "absolute",
        top: Platform.OS === "web" ? 16 : 48,
        left: 16,
        right: 16,
        zIndex: 9999,
        alignItems: "center",
        elevation: 10,
    },
    bannerCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 14,
        width: "100%",
        maxWidth: 520,
        borderWidth: 1,
        borderColor: "#FEE2E2",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 8,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        flexShrink: 0,
    },
    textContainer: {
        flex: 1,
        paddingRight: 6,
    },
    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 2,
    },
    badgeLabel: {
        fontFamily: "Poppins_700Bold",
        fontSize: 10,
        color: "#C8102E",
        letterSpacing: 0.5,
        fontWeight: "700",
    },
    title: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 2,
    },
    message: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#4B5563",
        lineHeight: 16,
    },
    closeBtn: {
        padding: 4,
        marginLeft: 6,
    },
});
