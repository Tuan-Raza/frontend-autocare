import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import {
    ActivityIndicator,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";

export default function AdminConfirmModal({
    visible = false,
    title = "Konfirmasi",
    message = "Apakah Anda yakin ingin melanjutkan tindakan ini?",
    confirmText = "Ya, Lanjutkan",
    cancelText = "Batal",
    confirmColor = "#C8102E",
    icon = "alert-circle-outline",
    iconColor = "#C8102E",
    iconBg = "#FEE2E2",
    loading = false,
    onConfirm,
    onCancel,
}) {
    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={loading ? undefined : onCancel}
        >
            <TouchableWithoutFeedback onPress={loading ? undefined : onCancel}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.card}>
                            {/* ICON HEADER */}
                            <View style={[styles.iconWrapper, { backgroundColor: iconBg }]}>
                                <Ionicons name={icon} size={28} color={iconColor} />
                            </View>

                            {/* TITLE & MESSAGE */}
                            <Text style={styles.title}>{title}</Text>
                            <Text style={styles.message}>{message}</Text>

                            {/* ACTION BUTTONS */}
                            <View style={styles.buttonRow}>
                                <TouchableOpacity
                                    style={[styles.button, styles.cancelBtn]}
                                    onPress={onCancel}
                                    disabled={loading}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.cancelText}>{cancelText}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.button,
                                        styles.confirmBtn,
                                        { backgroundColor: confirmColor },
                                        loading && styles.btnDisabled,
                                    ]}
                                    onPress={onConfirm}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    {loading ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <Text style={styles.confirmText}>{confirmText}</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(17, 24, 39, 0.6)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    card: {
        width: "100%",
        maxWidth: 420,
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 24,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 8,
    },
    iconWrapper: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    title: {
        fontFamily: "Poppins_700Bold",
        fontSize: 18,
        fontWeight: "700",
        color: "#111827",
        textAlign: "center",
        marginBottom: 8,
    },
    message: {
        fontFamily: "Poppins_400Regular",
        fontSize: 14,
        color: "#4B5563",
        textAlign: "center",
        lineHeight: 22,
        marginBottom: 24,
    },
    buttonRow: {
        flexDirection: "row",
        gap: 12,
        width: "100%",
    },
    button: {
        flex: 1,
        height: 44,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 16,
    },
    cancelBtn: {
        backgroundColor: "#F3F4F6",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    cancelText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 14,
        fontWeight: "600",
        color: "#374151",
    },
    confirmBtn: {
        shadowColor: "#C8102E",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 3,
    },
    confirmText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 14,
        fontWeight: "600",
        color: "#FFFFFF",
    },
    btnDisabled: {
        opacity: 0.7,
    },
});
