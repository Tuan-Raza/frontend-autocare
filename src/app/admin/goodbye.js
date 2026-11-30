import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    Easing,
    Image,
    Platform,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function AdminGoodbyeScreen() {
    const [secondsLeft, setSecondsLeft] = useState(4);
    const hasNavigated = useRef(false);

    // Animation values
    const screenFade = useRef(new Animated.Value(0)).current;
    const logoScale = useRef(new Animated.Value(0.6)).current;
    const logoFade = useRef(new Animated.Value(0)).current;
    const titleFade = useRef(new Animated.Value(0)).current;
    const titleSlide = useRef(new Animated.Value(24)).current;
    const textFade = useRef(new Animated.Value(0)).current;
    const textSlide = useRef(new Animated.Value(20)).current;
    const buttonFade = useRef(new Animated.Value(0)).current;
    const pulseScale = useRef(new Animated.Value(1)).current;
    const progressWidth = useRef(new Animated.Value(0)).current;

    // Navigate to login with clean fade-out
    const handleGoToLogin = () => {
        if (hasNavigated.current) return;
        hasNavigated.current = true;

        Animated.timing(screenFade, {
            toValue: 0,
            duration: 350,
            useNativeDriver: true,
        }).start(() => {
            router.replace("/login");
        });
    };

    useEffect(() => {
        // 1. Screen fade-in
        Animated.timing(screenFade, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
        }).start();

        // 2. Logo entrance: scale-up and fade-in
        Animated.parallel([
            Animated.timing(logoFade, {
                toValue: 1,
                duration: 600,
                easing: Easing.out(Easing.back(1.5)),
                useNativeDriver: true,
            }),
            Animated.spring(logoScale, {
                toValue: 1,
                friction: 6,
                tension: 40,
                useNativeDriver: true,
            }),
        ]).start();

        // 3. Title entrance: fade-in and slide-up
        Animated.sequence([
            Animated.delay(250),
            Animated.parallel([
                Animated.timing(titleFade, {
                    toValue: 1,
                    duration: 500,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(titleSlide, {
                    toValue: 0,
                    duration: 500,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
            ]),
        ]).start();

        // 4. Subtext entrance: fade-in and slide-up with subtle delay
        Animated.sequence([
            Animated.delay(450),
            Animated.parallel([
                Animated.timing(textFade, {
                    toValue: 1,
                    duration: 500,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(textSlide, {
                    toValue: 0,
                    duration: 500,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(buttonFade, {
                    toValue: 1,
                    duration: 600,
                    useNativeDriver: true,
                }),
            ]),
        ]).start();

        // 5. Continuous gentle pulse for decorative ring
        const pulseAnim = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseScale, {
                    toValue: 1.08,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseScale, {
                    toValue: 1,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );
        pulseAnim.start();

        // 6. Progress bar animation for 3.5 seconds
        Animated.timing(progressWidth, {
            toValue: 1,
            duration: 3500,
            easing: Easing.linear,
            useNativeDriver: false,
        }).start();

        // 7. Countdown timer
        const timerInterval = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timerInterval);
                    return 0;
                }
                return prev - 1;
            });
        }, 900);

        // 8. Auto redirect after 3.7 seconds
        const redirectTimeout = setTimeout(() => {
            handleGoToLogin();
        }, 3700);

        return () => {
            pulseAnim.stop();
            clearInterval(timerInterval);
            clearTimeout(redirectTimeout);
        };
    }, []);

    const progressInterpolated = progressWidth.interpolate({
        inputRange: [0, 1],
        outputRange: ["0%", "100%"],
    });

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* BACKGROUND DECORATIVE ELEMENTS */}
            <View style={styles.backgroundLayer} pointerEvents="none">
                <Animated.View
                    style={[
                        styles.decorativeCircle1,
                        { transform: [{ scale: pulseScale }] },
                    ]}
                />
                <View style={styles.decorativeCircle2} />
                <View style={styles.decorativeCircle3} />
            </View>

            <Animated.View style={[styles.contentCard, { opacity: screenFade }]}>
                {/* LOGO WITH PULSING RING */}
                <View style={styles.logoContainer}>
                    <Animated.View
                        style={[
                            styles.logoRing,
                            {
                                transform: [{ scale: pulseScale }],
                                opacity: logoFade,
                            },
                        ]}
                    />
                    <Animated.View
                        style={[
                            styles.logoBox,
                            {
                                opacity: logoFade,
                                transform: [{ scale: logoScale }],
                            },
                        ]}
                    >
                        <Image
                            source={require("../../../assets/images/autocare-logo.png")}
                            style={styles.logoImage}
                            resizeMode="contain"
                        />
                    </Animated.View>
                </View>

                {/* HEADING "SAMPAI JUMPA!" */}
                <Animated.View
                    style={{
                        opacity: titleFade,
                        transform: [{ translateY: titleSlide }],
                        alignItems: "center",
                    }}
                >
                    <View style={styles.adminBadge}>
                        <Ionicons name="shield-checkmark" size={13} color="#C8102E" />
                        <Text style={styles.adminBadgeText}>AUTOCARE ADMIN PANEL</Text>
                    </View>

                    <Text style={styles.mainTitle}>SAMPAI JUMPA!</Text>
                </Animated.View>

                {/* SUBTEXT & DESCRIPTION */}
                <Animated.View
                    style={{
                        opacity: textFade,
                        transform: [{ translateY: textSlide }],
                        alignItems: "center",
                    }}
                >
                    <Text style={styles.subTitle}>
                        Terima kasih telah menjadi bagian dari AutoCare.
                    </Text>

                    <View style={styles.messageBox}>
                        <Ionicons
                            name="checkmark-circle-outline"
                            size={18}
                            color="#059669"
                            style={{ marginRight: 6 }}
                        />
                        <Text style={styles.messageText}>
                            Anda telah berhasil keluar dari akun Admin.
                        </Text>
                    </View>
                </Animated.View>

                {/* PROGRESS BAR & REDIRECT INFO */}
                <Animated.View style={[styles.progressSection, { opacity: buttonFade }]}>
                    <View style={styles.progressBarTrack}>
                        <Animated.View
                            style={[
                                styles.progressBarFill,
                                { width: progressInterpolated },
                            ]}
                        />
                    </View>
                    <Text style={styles.redirectText}>
                        Mengalihkan ke halaman login dalam{" "}
                        <Text style={styles.redirectHighlight}>
                            {secondsLeft > 0 ? `${secondsLeft} detik` : "segera"}
                        </Text>
                        ...
                    </Text>
                </Animated.View>

                {/* ALTERNATIVE BUTTON "KEMBALI KE LOGIN" */}
                <Animated.View
                    style={[styles.buttonContainer, { opacity: buttonFade }]}
                >
                    <TouchableOpacity
                        style={styles.loginBtn}
                        onPress={handleGoToLogin}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.loginBtnText}>Kembali ke Login</Text>
                        <Ionicons
                            name="arrow-forward"
                            size={18}
                            color="#FFFFFF"
                            style={{ marginLeft: 6 }}
                        />
                    </TouchableOpacity>
                </Animated.View>

                {/* FOOTER BRANDING */}
                <Text style={styles.footerBrand}>
                    AutoCare Professional Workshop System © {new Date().getFullYear()}
                </Text>
            </Animated.View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    backgroundLayer: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
    },
    decorativeCircle1: {
        position: "absolute",
        width: 440,
        height: 440,
        borderRadius: 220,
        backgroundColor: "rgba(200, 16, 46, 0.035)",
        borderWidth: 1.5,
        borderColor: "rgba(200, 16, 46, 0.08)",
    },
    decorativeCircle2: {
        position: "absolute",
        width: 620,
        height: 620,
        borderRadius: 310,
        backgroundColor: "rgba(200, 16, 46, 0.015)",
        borderWidth: 1,
        borderColor: "rgba(200, 16, 46, 0.04)",
    },
    decorativeCircle3: {
        position: "absolute",
        top: -100,
        right: -100,
        width: 320,
        height: 320,
        borderRadius: 160,
        backgroundColor: "rgba(200, 16, 46, 0.025)",
    },
    contentCard: {
        width: "90%",
        maxWidth: 520,
        alignItems: "center",
        paddingHorizontal: 24,
        paddingVertical: 32,
        zIndex: 10,
    },
    logoContainer: {
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 20,
        position: "relative",
    },
    logoRing: {
        position: "absolute",
        width: 108,
        height: 108,
        borderRadius: 54,
        backgroundColor: "rgba(200, 16, 46, 0.08)",
        borderWidth: 1.5,
        borderColor: "rgba(200, 16, 46, 0.15)",
    },
    logoBox: {
        width: 84,
        height: 84,
        borderRadius: 42,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#C8102E",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
        elevation: 6,
        borderWidth: 2,
        borderColor: "#FEE2E2",
    },
    logoImage: {
        width: 52,
        height: 52,
    },
    adminBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FEE2E2",
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
        marginBottom: 12,
        gap: 6,
    },
    adminBadgeText: {
        fontFamily: "Poppins_700Bold",
        fontSize: 11,
        fontWeight: "700",
        color: "#C8102E",
        letterSpacing: 0.6,
    },
    mainTitle: {
        fontFamily: "Poppins_800ExtraBold",
        fontSize: Platform.OS === "web" ? 34 : 28,
        fontWeight: "800",
        color: "#111827",
        letterSpacing: 1.5,
        textAlign: "center",
        marginBottom: 8,
    },
    subTitle: {
        fontFamily: "Poppins_500Medium",
        fontSize: 15,
        fontWeight: "500",
        color: "#4B5563",
        textAlign: "center",
        marginBottom: 14,
        lineHeight: 24,
    },
    messageBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#ECFDF5",
        borderWidth: 1,
        borderColor: "#A7F3D0",
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        marginBottom: 28,
    },
    messageText: {
        fontFamily: "Poppins_500Medium",
        fontSize: 13,
        fontWeight: "500",
        color: "#065F46",
    },
    progressSection: {
        width: "100%",
        maxWidth: 340,
        alignItems: "center",
        marginBottom: 24,
    },
    progressBarTrack: {
        width: "100%",
        height: 5,
        borderRadius: 3,
        backgroundColor: "#E5E7EB",
        overflow: "hidden",
        marginBottom: 10,
    },
    progressBarFill: {
        height: "100%",
        backgroundColor: "#C8102E",
        borderRadius: 3,
    },
    redirectText: {
        fontFamily: "Poppins_400Regular",
        fontSize: 12,
        color: "#6B7280",
        textAlign: "center",
    },
    redirectHighlight: {
        fontFamily: "Poppins_600SemiBold",
        fontWeight: "600",
        color: "#C8102E",
    },
    buttonContainer: {
        width: "100%",
        maxWidth: 240,
        marginBottom: 28,
    },
    loginBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height: 46,
        borderRadius: 12,
        backgroundColor: "#C8102E",
        shadowColor: "#C8102E",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
    },
    loginBtnText: {
        fontFamily: "Poppins_600SemiBold",
        fontSize: 14,
        fontWeight: "600",
        color: "#FFFFFF",
    },
    footerBrand: {
        fontFamily: "Poppins_400Regular",
        fontSize: 11,
        color: "#9CA3AF",
        textAlign: "center",
    },
});
