import React, { useState, useEffect, useCallback } from "react";
import { 
  StyleSheet, 
  Text, 
  View, 
  Switch, 
  TouchableOpacity, 
  SafeAreaView, 
  ScrollView,
  StatusBar,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Linking,
  Platform
} from "react-native";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../api";
import { DeliveryOrder } from "../types";
import { 
  LogOut, 
  Truck, 
  User, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  MapPin,
  RefreshCw,
  Navigation,
  Check,
  AlertCircle
} from "lucide-react-native";

export default function DashboardScreen() {
  const { user, setUser } = useApp();
  const [isOnline, setIsOnline] = useState(user?.isActive || false);
  const [stats, setStats] = useState({ completedCount: 0, earnings: "0.00", activeCount: 0 });
  
  const [assignedOrders, setAssignedOrders] = useState<DeliveryOrder[]>([]);
  const [availableOrders, setAvailableOrders] = useState<DeliveryOrder[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load stats, assigned and available orders
  const loadDashboardData = useCallback(async (showIndicator = false) => {
    if (!user) return;
    
    setErrorMsg(null);
    if (showIndicator) setLoading(true);

    try {
      // 1. Fetch stats
      const statsRes = await apiRequest(`/api/delivery/stats?userId=${user.id}`, "GET");
      if (statsRes.data && statsRes.data.success) {
        setStats({
          completedCount: statsRes.data.completedCount,
          earnings: statsRes.data.earnings,
          activeCount: statsRes.data.activeCount
        });
      }

      if (isOnline) {
        // 2. Fetch assigned orders
        const assignedRes = await apiRequest(`/api/delivery/orders/assigned?userId=${user.id}`, "GET");
        if (assignedRes.data && assignedRes.data.success) {
          // Filter to only show active ones (SHIPPED status means out for delivery)
          setAssignedOrders(
            assignedRes.data.orders.filter((o: any) => o.status === "SHIPPED")
          );
        }

        // 3. Fetch available orders (pool)
        const availableRes = await apiRequest("/api/delivery/orders/available", "GET");
        if (availableRes.data && availableRes.data.success) {
          setAvailableOrders(availableRes.data.orders);
        }
      } else {
        setAssignedOrders([]);
        setAvailableOrders([]);
      }
    } catch (err) {
      setErrorMsg("Failed to load delivery data. Please refresh.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, isOnline]);

  useEffect(() => {
    loadDashboardData(true);
  }, [loadDashboardData, isOnline]);

  // Pull-to-refresh handler
  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData(false);
  };

  // Toggle Online/Offline status
  const toggleStatus = () => {
    const nextStatus = !isOnline;
    setIsOnline(nextStatus);
  };

  // Logout Handler
  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to log out from the Partner Portal?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", style: "destructive", onPress: () => setUser(null) }
      ]
    );
  };

  // Accept Order Handler
  const handleAcceptOrder = async (orderId: number) => {
    if (!user) return;
    
    Alert.alert(
      "Accept Order",
      `Are you sure you want to accept Order #ORD-${10000 + orderId}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            setLoading(true);
            try {
              const res = await apiRequest("/api/delivery/orders/accept", "POST", {
                orderId,
                deliveryBoyId: user.id
              });
              if (res.error) {
                Alert.alert("Error", res.error);
              } else {
                Alert.alert("Order Accepted", "Order has been assigned to you. Head over to the store!");
                loadDashboardData(false);
              }
            } catch (err) {
              Alert.alert("Error", "Could not connect to server.");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  // Complete Delivery Handler
  const handleCompleteOrder = async (orderId: number) => {
    Alert.alert(
      "Confirm Delivery",
      "Have you successfully dropped off this shipment to the customer?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm Delivered",
          onPress: async () => {
            setLoading(true);
            try {
              const res = await apiRequest("/api/delivery/orders/complete", "POST", { orderId });
              if (res.error) {
                Alert.alert("Error", res.error);
              } else {
                Alert.alert("Success", "Delivery marked as completed. Earnings added!");
                loadDashboardData(false);
              }
            } catch (err) {
              Alert.alert("Error", "Could not connect to server.");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  // Open Google Maps for Navigation
  const handleNavigate = (address: string) => {
    // Split the address by "|" to remove Customer Name and Phone details
    let cleanAddress = address;
    const parts = address.split("|");
    if (parts.length > 2) {
      // The actual address details start from index 2 onwards
      cleanAddress = parts.slice(2).join(",").trim();
    } else {
      // Fallback: take the last part
      cleanAddress = parts[parts.length - 1].trim();
    }

    // Replace any remaining pipe symbols with commas
    cleanAddress = cleanAddress.replace(/\|/g, ",").trim();

    const query = encodeURIComponent(cleanAddress);
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
    });

    if (url) {
      Linking.canOpenURL(url).then(supported => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
        }
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.riderName}>{user?.name || "Delivery Partner"}</Text>
        </View>
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <LogOut size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>

      {errorMsg && (
        <View style={styles.errorBanner}>
          <AlertCircle size={14} color="#DC2626" />
          <Text style={styles.errorBannerText}>{errorMsg}</Text>
        </View>
      )}

      {loading && !refreshing && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color="#4F46E5" size="large" />
        </View>
      )}

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#4F46E5"]} />
        }
      >
        
        {/* Status Toggle Card */}
        <View style={[styles.card, isOnline ? styles.onlineCard : styles.offlineCard]}>
          <View style={styles.statusInfo}>
            <Text style={[styles.statusTitle, isOnline ? styles.onlineText : styles.offlineText]}>
              {isOnline ? "You are Online" : "You are Offline"}
            </Text>
            <Text style={styles.statusDesc}>
              {isOnline ? "Ready to receive nearby delivery requests" : "Turn online to start accepting orders"}
            </Text>
          </View>
          <Switch
            trackColor={{ false: "#D1D5DB", true: "#C7D2FE" }}
            thumbColor={isOnline ? "#4F46E5" : "#F3F4F6"}
            onValueChange={toggleStatus}
            value={isOnline}
          />
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {/* Earnings */}
          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: "#EEF2F6" }]}>
              <DollarSign size={16} color="#4F46E5" />
            </View>
            <Text style={styles.statValue}>₹{parseFloat(stats.earnings).toFixed(2)}</Text>
            <Text style={styles.statLabel}>Today's Pay</Text>
          </View>

          {/* Delivered */}
          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: "#ECFDF5" }]}>
              <CheckCircle2 size={16} color="#10B981" />
            </View>
            <Text style={styles.statValue}>{stats.completedCount}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        {/* Active Deliveries assigned to this rider */}
        {isOnline && assignedOrders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Your Active Deliveries ({assignedOrders.length})</Text>
            {assignedOrders.map((order) => (
              <View key={order.id} style={styles.activeOrderCard}>
                <View style={styles.orderHeaderRow}>
                  <Text style={styles.orderIdText}>Order #ORD-{10000 + order.id}</Text>
                  <View style={styles.assignedBadge}>
                    <Text style={styles.assignedBadgeText}>Assigned</Text>
                  </View>
                </View>

                {/* Shipping Details */}
                <View style={styles.detailRow}>
                  <MapPin size={15} color="#6B7280" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addressLabel}>Customer Drop Location:</Text>
                    <Text style={styles.addressText}>{order.shippingAddress}</Text>
                  </View>
                </View>

                <View style={styles.detailDivider} />

                {/* Client / Customer */}
                <View style={styles.detailRow}>
                  <User size={15} color="#6B7280" />
                  <View>
                    <Text style={styles.addressLabel}>Customer Contact:</Text>
                    <Text style={styles.addressText}>{order.customerName} {order.customerPhone ? `(${order.customerPhone})` : ""}</Text>
                  </View>
                </View>

                {/* Buttons */}
                <View style={styles.actionRow}>
                  <TouchableOpacity 
                    style={styles.navigateBtn}
                    onPress={() => handleNavigate(order.shippingAddress)}
                  >
                    <Navigation size={14} color="#374151" />
                    <Text style={styles.navigateBtnText}>Navigate</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.completeBtn}
                    onPress={() => handleCompleteOrder(order.id)}
                  >
                    <Check size={14} color="#FFFFFF" />
                    <Text style={styles.completeBtnText}>Delivered</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Available Job Board / Pool */}
        {isOnline && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Available Deliveries Pool ({availableOrders.length})</Text>
            {availableOrders.length > 0 ? (
              availableOrders.map((order) => (
                <View key={order.id} style={styles.poolCard}>
                  <View style={styles.poolHeader}>
                    <Text style={styles.poolOrderId}>#ORD-{10000 + order.id}</Text>
                    <Text style={styles.poolAmount}>₹{parseFloat(order.totalAmount).toFixed(2)}</Text>
                  </View>

                  <View style={styles.poolAddressRow}>
                    <MapPin size={13} color="#9CA3AF" />
                    <Text style={styles.poolAddressText} numberOfLines={2}>{order.shippingAddress}</Text>
                  </View>

                  <TouchableOpacity 
                    style={styles.acceptButton}
                    onPress={() => handleAcceptOrder(order.id)}
                  >
                    <Truck size={14} color="#FFFFFF" />
                    <Text style={styles.acceptButtonText}>Accept Delivery</Text>
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Clock size={24} color="#9CA3AF" />
                <Text style={styles.emptyText}>No available orders right now</Text>
                <Text style={styles.emptySub}>Riders will receive alerts when new payments complete.</Text>
              </View>
            )}
          </View>
        )}

        {/* Offline View Placeholder */}
        {!isOnline && (
          <View style={styles.offlinePlaceholder}>
            <Clock size={40} color="#9CA3AF" />
            <Text style={styles.offlinePlaceholderText}>You are Offline</Text>
            <Text style={styles.offlinePlaceholderSub}>
              Switch online to view assigned deliveries and find available pickup tasks in your area.
            </Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderColor: "#F3F4F6",
  },
  welcomeText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  riderName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1F2937",
    marginTop: 2,
  },
  logoutButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    padding: 10,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: "#FEE2E2",
  },
  errorBannerText: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "600",
  },
  loadingOverlay: {
    position: "absolute",
    top: 150,
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    padding: 20,
    gap: 20,
    paddingBottom: 40,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  onlineCard: {
    backgroundColor: "#EEF2FF",
    borderColor: "#E0E7FF",
  },
  offlineCard: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
  },
  statusInfo: {
    flex: 1,
    paddingRight: 10,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: "bold",
  },
  onlineText: {
    color: "#4F46E5",
  },
  offlineText: {
    color: "#4B5563",
  },
  statusDesc: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
    lineHeight: 15,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    alignItems: "center",
  },
  statIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1F2937",
  },
  statLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
    fontWeight: "500",
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  activeOrderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  orderHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderIdText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F2937",
  },
  detailRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  addressLabel: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#9CA3AF",
    textTransform: "uppercase",
  },
  addressText: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "600",
    marginTop: 2,
    lineHeight: 18,
  },
  detailDivider: {
    height: 1,
    backgroundColor: "#F3F4F6",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  navigateBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  navigateBtnText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "bold",
  },
  completeBtn: {
    flex: 1.3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: 8,
    backgroundColor: "#10B981",
  },
  completeBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  poolCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    padding: 16,
    gap: 10,
  },
  poolHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  poolOrderId: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1F2937",
  },
  poolAmount: {
    fontSize: 15,
    fontWeight: "800",
    color: "#4F46E5",
  },
  poolAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  poolAddressText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
    flex: 1,
  },
  acceptButton: {
    backgroundColor: "#4F46E5",
    height: 40,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    marginTop: 4,
  },
  acceptButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#4B5563",
    marginTop: 4,
  },
  emptySub: {
    fontSize: 10,
    color: "#9CA3AF",
    textAlign: "center",
    paddingHorizontal: 30,
    lineHeight: 14,
  },
  offlinePlaceholder: {
    paddingVertical: 50,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  offlinePlaceholderText: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#4B5563",
  },
  offlinePlaceholderSub: {
    fontSize: 11,
    color: "#9CA3AF",
    textAlign: "center",
    paddingHorizontal: 28,
    lineHeight: 16,
  },
  assignedBadge: {
    backgroundColor: "#EEF2FF",
    borderColor: "#E0E7FF",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  assignedBadgeText: {
    color: "#4F46E5",
    fontWeight: "800",
    fontSize: 10,
    textTransform: "uppercase",
  },
});
