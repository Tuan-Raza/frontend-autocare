import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect } from "react";
import {
    ActivityIndicator,
    Image,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function Index() {
    useEffect(() => {
        let isMounted = true;

        const checkSession = async () => {
            try {
                const userData = await AsyncStorage.getItem("autocare_user");
                if (!isMounted) return;

                if (userData) {
                    const parsed = JSON.parse(userData);
                    if (parsed && (parsed.id || parsed.email)) {
<<<<<<< HEAD
                        const role = String(parsed.role || "").trim().toLowerCase();
                        if (role === "admin" || role === "super_admin") {
                            router.replace("/admin/dashboard");
=======
                        const storedRole = String(parsed.role || "").trim().toLowerCase();
                        if (storedRole === "admin" || storedRole === "super_admin") {
                            router.replace("/admin");
>>>>>>> f980b69588fe4901f953a67b2c020b2ecdb94a91
                        } else {
                            router.replace("/home");
                        }
                        return;
                    }
                }
                router.replace("/login");
            } catch (err) {
                if (isMounted) {
                    router.replace("/login");
                }
            }
        };

        const timer = setTimeout(checkSession, 1200);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.logoContainer}>
                <Image
                    source={require("../../assets/images/autocare-logo.png")}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </View>

            <View style={styles.loadingWrapper}>
                <ActivityIndicator size="small" color="#C8102E" />
                <Text style={styles.loadingText}>
                    Memuat AutoCare...
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
    },

    logoContainer: {
        width: 190,
        height: 190,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
    },

    logo: {
        width: 180,
        height: 180,
    },

    loadingWrapper: {
        position: "absolute",
        bottom: 50,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    loadingText: {
        fontFamily: "Poppins_500Medium",
        fontSize: 13,
        fontWeight: "500",
        color: "#666666",
    },
});
