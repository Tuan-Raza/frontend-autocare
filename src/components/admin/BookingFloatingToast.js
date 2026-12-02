import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from "react-native";

let createPortal = null;
if (Platform.OS === "web") {
    try {
        createPortal = require("react-dom").createPortal;
    } catch (_) {
        createPortal = null;
    }
}

const VARIANT_CONFIG = {
    success: {
        bg: "#0A9663",
        shadow: "#065F46",
        iconColor: "#0A9663",
        iconName: "checkmark",
        defaultTitle: "Berhasil",
    },
    error: {
        bg: "#DC2626",
        shadow: "#991B1B",
        iconColor: "#DC2626",
        iconName: "close",
        defaultTitle: "Gagal",
    },
    info: {
        bg: "#0284C7",
        shadow: "#075985",
        iconColor: "#0284C7",
        iconName: "information",
        defaultTitle: "Informasi!",
    },
};

/**
 * Floating Toast Notification (pojok kanan atas, gaya emerald/red/blue modern)
 * Mendukung type: "success" | "error" | "info"
 */
export default function BookingFloatingToast({
    visible,
    type = "success",
    title,
    message,
    toastKey,
    onDismiss,
    duration = 3500,
}) {
    const { width } = useWindowDimensions();
    const isMobile = width < 640;

    const [shouldRender, setShouldRender] = useState(false);
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const translateYAnim = useRef(new Animated.Value(-24)).current;
    const translateXAnim = useRef(new Animated.Value(24)).current;
    const timerRef = useRef(null);

    const variant = VARIANT_CONFIG[type] || VARIANT_CONFIG.success;
    const resolvedTitle = title || variant.defaultTitle;

    const clearAutoTimer = () => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    const animateOut = (notifyParent = false) => {
        clearAutoTimer();
        Animated.parallel([
            Animated.timing(opacityAnim, {
                toValue: 0,
                duration: 220,
                useNativeDriver: Platform.OS !== "web",
            }),
            Animated.timing(translateYAnim, {
                toValue: -16,
                duration: 220,
                useNativeDriver: Platform.OS !== "web",
            }),
            Animated.timing(translateXAnim, {
                toValue: 16,
                duration: 220,
                useNativeDriver: Platform.OS !== "web",
            }),
        ]).start(({ finished }) => {
            if (finished) {
                setShouldRender(false);
                if (notifyParent && onDismiss) {
                    onDismiss();
                }
            }
        });
    };

    useEffect(() => {
        if (visible && message) {
            clearAutoTimer();
            setShouldRender(true);
            opacityAnim.setValue(0);
            translateYAnim.setValue(-24);
            translateXAnim.setValue(24);

            Animated.parallel([
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 240,
                    useNativeDriver: Platform.OS !== "web",
                }),
                Animated.spring(translateYAnim, {
                    toValue: 0,
                    tension: 90,
                    friction: 12,
                    useNativeDriver: Platform.OS !== "web",
                }),
                Animated.spring(translateXAnim, {
                    toValue: 0,
                    tension: 90,
                    friction: 12,
                    useNativeDriver: Platform.OS !== "web",
                }),
            ]).start();

            timerRef.current = setTimeout(() => {
                animateOut(true);
            }, duration);
        } else if (!visible && shouldRender) {
            animateOut(false);
        }

        return () => clearAutoTimer();
    }, [visible, message, toastKey, duration]);

    if (!shouldRender || !message) return null;

    const toastNode = (
        <View
            style={[
                styles.toastAnchor,
                isMobile ? styles.toastAnchorMobile : styles.toastAnchorDesktop,
            ]}
            pointerEvents="box-none"
        >
            <Animated.View
                style={[
                    styles.toastCard,
                    isMobile && styles.toastCardMobile,
                    {
                        backgroundColor: variant.bg,
                        shadowColor: variant.shadow,
                        opacity: opacityAnim,
                        transform: [
                            { translateY: translateYAnim },
                            { translateX: translateXAnim },
                        ],
                    },
                ]}
                accessibilityRole="alert"
            >
                {/* LEFT STATUS ICON */}
                <View style={styles.iconCircle}>
                    <Ionicons name={variant.iconName} size={14} color={variant.iconColor} />
                </View>

                {/* TITLE & MESSAGE */}
                <View style={styles.textBlock}>
                    <Text style={styles.toastTitle} numberOfLines={1}>
                        {resolvedTitle}
                    </Text>
                    <Text style={styles.toastMessage} numberOfLines={3}>
                        {message}
                    </Text>
                </View>

                {/* TOP-RIGHT CLOSE (X) */}
                <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => animateOut(true)}
                    activeOpacity={0.7}
                    accessibilityLabel="Tutup notifikasi"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Ionicons name="close" size={17} color="rgba(255, 255, 255, 0.9)" />
                </TouchableOpacity>
            </Animated.View>
        </View>
    );

    if (Platform.OS === "web" && createPortal && typeof document !== "undefined" && document.body) {
        return createPortal(toastNode, document.body);
    }

    return toastNode;
}

const styles = StyleSheet.create({
    toastAnchor: {
        position: Platform.OS === "web" ? "fixed" : "absolute",
        top: 20,
        zIndex: 999999,
        elevation: 30,
    },
    toastAnchorDesktop: {
        right: 22,
        alignItems: "flex-end",
    },
    toastAnchorMobile: {
        left: 16,
        right: 16,
        alignItems: "center",
    },
    toastCard: {
        flexDirection: "row",
        alignItems: "flex-start",
        borderRadius: 10,
        paddingVertical: 14,
        paddingHorizontal: 16,
        width: 340,
        maxWidth: "100%",
        gap: 12,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 14,
        elevation: 10,
    },
    toastCardMobile: {
        width: "100%",
        maxWidth: 380,
    },
    iconCircle: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 1,
        flexShrink: 0,
    },
    textBlock: {
        flex: 1,
        minWidth: 0,
    },
    toastTitle: {
        fontFamily: "Poppins_700Bold",
        fontSize: 13.5,
        fontWeight: "700",
        color: "#FFFFFF",
        lineHeight: 19,
        marginBottom: 2,
    },
    toastMessage: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12.5,
        color: "rgba(255, 255, 255, 0.95)",
        lineHeight: 17,
    },
    closeBtn: {
        padding: 2,
        marginTop: -1,
        marginRight: -2,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
    },
});
