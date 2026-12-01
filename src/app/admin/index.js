import { router } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { adminApi } from "../../services/adminApi";

export default function AdminIndex() {
    useEffect(() => {
        let isMounted = true;
        const check = async () => {
<<<<<<< HEAD
            try {
                const admin = await adminApi.getStoredAdmin();
                if (!isMounted) return;

                if (admin && (admin.role === "admin" || admin.role === "super_admin")) {
                    router.replace("/admin/dashboard");
                    return;
                }

                // Jika akun yang login adalah role user, tolak akses dan arahkan kembali ke Home User
                const rawUser = await AsyncStorage.getItem("autocare_user");
                if (rawUser) {
                    try {
                        const parsedUser = JSON.parse(rawUser);
                        if (parsedUser && parsedUser.role !== "admin" && parsedUser.role !== "super_admin") {
                            router.replace("/home");
                            return;
                        }
                    } catch (_) {}
                }

=======
            const admin = await adminApi.getStoredAdmin();
            if (!isMounted) return;
            const adminRole = String(admin?.role || "").trim().toLowerCase();
            if (admin && (adminRole === "admin" || adminRole === "super_admin")) {
                router.replace("/admin/dashboard");
            } else {
>>>>>>> f980b69588fe4901f953a67b2c020b2ecdb94a91
                router.replace("/login");
            } catch (_) {
                if (isMounted) router.replace("/login");
            }
        };
        check();
        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#C8102E" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F9FAFB",
    },
});
