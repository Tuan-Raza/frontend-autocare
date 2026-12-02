import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname } from "expo-router";
import { API_URL } from "../config";

const NotificationContext = createContext({
    notifications: [],
    unreadCount: 0,
    loading: false,
    refreshing: false,
    toastNotification: null,
    fetchNotifications: async () => {},
    markAsRead: async () => {},
    markAllAsRead: async () => {},
    deleteNotification: async () => {},
    dismissToast: () => {},
});

export const useNotification = () => useContext(NotificationContext);

export function NotificationProvider({ children }) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [toastNotification, setToastNotification] = useState(null);

    const sseRef = useRef(null);
    const pollIntervalRef = useRef(null);
    const toastTimeoutRef = useRef(null);
    const activeTokenRef = useRef(null);
    const pathname = usePathname();

    // =========================================================
    // FETCH NOTIFICATIONS FROM BACKEND
    // =========================================================
    const fetchNotifications = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) setRefreshing(true);

            const token = await AsyncStorage.getItem("autocare_token");
            if (!token) {
                setNotifications([]);
                setUnreadCount(0);
                setLoading(false);
                setRefreshing(false);
                return;
            }

            const response = await fetch(`${API_URL}/api/notifications`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            if (response.ok) {
                const resData = await response.json();
                if (resData.success && Array.isArray(resData.data)) {
                    setNotifications(resData.data);
                    setUnreadCount(resData.unreadCount || 0);
                }
            }
        } catch (err) {
            console.error("fetchNotifications error:", err.message);
        } finally {
            setLoading(false);
            if (isRefresh) setRefreshing(false);
        }
    }, []);

    // =========================================================
    // FETCH UNREAD COUNT ONLY (LIGHTWEIGHT POLL)
    // =========================================================
    const fetchUnreadCount = useCallback(async () => {
        try {
            const token = await AsyncStorage.getItem("autocare_token");
            if (!token) return;

            const response = await fetch(`${API_URL}/api/notifications/unread-count`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            if (response.ok) {
                const resData = await response.json();
                if (resData.success && typeof resData.unreadCount === "number") {
                    setUnreadCount((prev) => {
                        // If unread count increased from previous, reload list to get new notification
                        if (resData.unreadCount > prev) {
                            fetchNotifications(false);
                        }
                        return resData.unreadCount;
                    });
                }
            }
        } catch (_) {}
    }, [fetchNotifications]);

    // =========================================================
    // MARK SINGLE NOTIFICATION AS READ
    // =========================================================
    const markAsRead = async (id) => {
        try {
            // Optimistic UI update
            setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));

            const token = await AsyncStorage.getItem("autocare_token");
            if (!token) return;

            await fetch(`${API_URL}/api/notifications/${id}/read`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });
        } catch (err) {
            console.error("markAsRead error:", err.message);
        }
    };

    // =========================================================
    // MARK ALL NOTIFICATIONS AS READ
    // =========================================================
    const markAllAsRead = async () => {
        try {
            // Optimistic UI update
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
            setUnreadCount(0);

            const token = await AsyncStorage.getItem("autocare_token");
            if (!token) return;

            await fetch(`${API_URL}/api/notifications/read-all`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });
        } catch (err) {
            console.error("markAllAsRead error:", err.message);
        }
    };

    // =========================================================
    // DELETE NOTIFICATION
    // =========================================================
    const deleteNotification = async (id) => {
        try {
            const target = notifications.find((n) => n.id === id);
            // Optimistic UI update
            setNotifications((prev) => prev.filter((n) => n.id !== id));
            if (target && !target.is_read) {
                setUnreadCount((prev) => Math.max(0, prev - 1));
            }

            const token = await AsyncStorage.getItem("autocare_token");
            if (!token) return;

            await fetch(`${API_URL}/api/notifications/${id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });
        } catch (err) {
            console.error("deleteNotification error:", err.message);
        }
    };

    // =========================================================
    // DISMISS LIVE TOAST
    // =========================================================
    const dismissToast = () => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToastNotification(null);
    };

    // =========================================================
    // SHOW IN-APP TOAST NOTIFICATION
    // =========================================================
    const triggerInAppToast = (notification) => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToastNotification(notification);

        // Auto-dismiss after 6 seconds
        toastTimeoutRef.current = setTimeout(() => {
            setToastNotification(null);
        }, 6000);
    };

    // =========================================================
    // SETUP REAL-TIME SSE STREAM & SMART POLLING
    // =========================================================
    const teardownRealtime = useCallback(() => {
        if (sseRef.current) {
            sseRef.current.close();
            sseRef.current = null;
        }
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }
        activeTokenRef.current = null;
    }, []);

    useEffect(() => {
        let isMounted = true;

        const syncRealtime = async () => {
            const token = await AsyncStorage.getItem("autocare_token");
            if (!isMounted) return;

            if (!token) {
                if (activeTokenRef.current !== null) {
                    teardownRealtime();
                    setNotifications([]);
                    setUnreadCount(0);
                }
                setLoading(false);
                return;
            }

            if (activeTokenRef.current === token) {
                return;
            }

            teardownRealtime();
            activeTokenRef.current = token;

            // 1. Initial full fetch
            fetchNotifications(false);

            // 2. Setup Server-Sent Events (SSE) if running on Web with native EventSource
            if (Platform.OS === "web" && typeof window !== "undefined" && window.EventSource) {
                try {
                    const streamUrl = `${API_URL}/api/notifications/stream?token=${encodeURIComponent(token)}`;
                    const sse = new window.EventSource(streamUrl);
                    sseRef.current = sse;

                    sse.onmessage = (event) => {
                        if (!isMounted) return;
                        try {
                            const data = JSON.parse(event.data);
                            if (data.type === "new_notification" && data.notification) {
                                // Add to list if not already present
                                setNotifications((prev) => {
                                    if (prev.some((n) => n.id === data.notification.id)) return prev;
                                    return [data.notification, ...prev];
                                });
                                setUnreadCount((prev) => prev + 1);

                                // Show interactive floating in-app banner toast
                                triggerInAppToast(data.notification);
                            }
                        } catch (_) {}
                    };

                    sse.onerror = () => {
                        // EventSource will auto-reconnect
                    };
                } catch (e) {
                    console.warn("EventSource setup notice:", e.message);
                }
            }

            // 3. Setup smart polling fallback every 8 seconds
            pollIntervalRef.current = setInterval(() => {
                if (isMounted) {
                    fetchUnreadCount();
                }
            }, 8000);
        };

        syncRealtime();

        return () => {
            isMounted = false;
        };
    }, [pathname, fetchNotifications, fetchUnreadCount, teardownRealtime]);

    useEffect(() => {
        return () => {
            teardownRealtime();
            if (toastTimeoutRef.current) {
                clearTimeout(toastTimeoutRef.current);
            }
        };
    }, [teardownRealtime]);

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadCount,
                loading,
                refreshing,
                toastNotification,
                fetchNotifications,
                markAsRead,
                markAllAsRead,
                deleteNotification,
                dismissToast,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
}
