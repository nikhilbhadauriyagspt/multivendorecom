import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  RefreshControl
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import { Order } from "../types";
import { ArrowLeft, Clock, CheckCircle, Truck, RefreshCw, XCircle, Package, CreditCard, MapPin } from "lucide-react-native";

export default function OrdersScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadOrders() {
    if (!user) return;
    setLoading(true);
    try {
      const data = await apiRequest(`/api/orders?customerId=${user.id}`);
      setOrders(data || []);
    } catch (err) {
      console.error("Failed to load orders:", err);
    } finally {
      setLoading(false);
    }
  }

  const onRefresh = async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const data = await apiRequest(`/api/orders?customerId=${user.id}`);
      setOrders(data || []);
    } catch (err) {
      console.error("Failed to refresh orders:", err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user]);

  const getStatusStyle = (status: Order["status"]) => {
    switch (status) {
      case "DELIVERED":
        return { bg: "#f0fdf4", border: "#bbf7d0", text: "#16a34a", icon: CheckCircle };
      case "SHIPPED":
        return { bg: "#eff6ff", border: "#bfdbfe", text: "#2563eb", icon: Truck };
      case "CANCELLED":
        return { bg: "#fef2f2", border: "#fecaca", text: "#dc2626", icon: XCircle };
      default:
        return { bg: "#fef9c3", border: "#fef08a", text: "#ca8a04", icon: Clock };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007e6f" />
        <Text style={styles.loadingText}>Fetching order history...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top > 0 ? insets.top : (StatusBar.currentHeight || 24) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate("Home")} style={styles.headerBack}>
          <ArrowLeft size={20} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <TouchableOpacity onPress={loadOrders} style={styles.refreshBtn}>
          <RefreshCw size={16} color="#64748b" />
        </TouchableOpacity>
      </View>

      {orders.length > 0 ? (
        <ScrollView 
          contentContainerStyle={styles.container} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#007e6f"]}
              tintColor="#007e6f"
            />
          }
        >
          {orders.map((order) => {
            const statusConfig = getStatusStyle(order.status);
            const StatusIcon = statusConfig.icon;
            
            const dateStr = new Date(order.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            });

            return (
              <TouchableOpacity 
                key={order.id} 
                style={styles.orderCard}
                onPress={() => navigation.navigate("OrderDetail", { order })}
                activeOpacity={0.9}
              >
                {/* Top status bar */}
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderId}>Order #{order.id}</Text>
                    <Text style={styles.orderDate}>{dateStr}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg, borderColor: statusConfig.border }]}>
                    <StatusIcon size={12} color={statusConfig.text} style={{ marginRight: 4 }} />
                    <Text style={[styles.statusText, { color: statusConfig.text }]}>{order.status}</Text>
                  </View>
                </View>

                {/* Mini Stepper on Card */}
                {order.status !== "CANCELLED" && (
                  <View style={styles.miniStepperRow}>
                    <View style={[styles.miniStepLine, { backgroundColor: "#007e6f" }]} />
                    <View style={[styles.miniStepLine, { backgroundColor: (order.status === "SHIPPED" || order.status === "DELIVERED") ? "#007e6f" : "#cbd5e1" }]} />
                    <View style={[styles.miniStepLine, { backgroundColor: order.status === "DELIVERED" ? "#007e6f" : "#cbd5e1" }]} />
                  </View>
                )}

                {/* Items list */}
                <View style={styles.itemsSection}>
                  {order.items.map((item) => (
                    <View key={item.id} style={styles.itemRow}>
                      <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                        <Package size={14} color="#64748b" style={{ marginRight: 6 }} />
                        <Text style={styles.itemQty}>{item.quantity}x</Text>
                        <Text style={styles.itemName} numberOfLines={1}>{item.productName}</Text>
                      </View>
                      <Text style={styles.itemPrice}>₹{parseFloat(item.price) * item.quantity}</Text>
                    </View>
                  ))}
                </View>

                {/* Total amount */}
                <View style={styles.orderFooter}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <CreditCard size={15} color="#475569" style={{ marginRight: 6 }} />
                    <Text style={styles.totalLabel}>Amount Paid:</Text>
                  </View>
                  <Text style={styles.totalVal}>₹{order.totalAmount}</Text>
                </View>

                {/* Shipping address */}
                <View style={styles.shippingSection}>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                    <MapPin size={14} color="#64748b" style={{ marginRight: 6 }} />
                    <Text style={styles.shippingLabel}>Delivered To:</Text>
                  </View>
                  <Text style={styles.shippingVal} numberOfLines={2}>{order.shippingAddress}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : (
        <ScrollView 
          contentContainerStyle={[styles.container, { flex: 1, justifyContent: "center" }]} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#007e6f"]}
              tintColor="#007e6f"
            />
          }
        >
          <View style={styles.emptyContainer}>
            <Clock size={48} color="#94a3b8" />
            <Text style={styles.emptyTitle}>No Orders Yet</Text>
            <Text style={styles.emptySub}>You haven't placed any food or grocery orders yet.</Text>
            <TouchableOpacity 
              style={styles.exploreBtn}
              onPress={() => navigation.navigate("Home")}
            >
              <Text style={styles.exploreBtnText}>Shop Now</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc"
  },
  miniStepperRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 4,
    marginVertical: 12,
    paddingHorizontal: 2
  },
  miniStepLine: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    marginHorizontal: 3
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff"
  },
  loadingText: {
    fontSize: 14,
    color: "#64748b",
    fontWeight: "600",
    marginTop: 10
  },
  header: {
    height: 56,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16
  },
  headerBack: {
    padding: 4
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1e293b"
  },
  refreshBtn: {
    padding: 4
  },
  container: {
    padding: 16
  },
  orderCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingBottom: 12
  },
  orderId: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  orderDate: {
    fontSize: 10,
    color: "#64748b",
    marginTop: 2
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  itemsSection: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  itemQty: {
    fontSize: 12,
    fontWeight: "800",
    color: "#007e6f",
    width: 28
  },
  itemName: {
    fontSize: 12,
    color: "#334155",
    flex: 1
  },
  itemPrice: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b"
  },
  orderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569"
  },
  totalVal: {
    fontSize: 15,
    fontWeight: "900",
    color: "#007e6f"
  },
  shippingSection: {
    marginTop: 10,
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: "#f1f5f9"
  },
  shippingLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase"
  },
  shippingVal: {
    fontSize: 11,
    color: "#475569",
    marginTop: 2,
    lineHeight: 15
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#475569",
    marginTop: 16
  },
  emptySub: {
    fontSize: 12.5,
    color: "#94a3b8",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20
  },
  exploreBtn: {
    backgroundColor: "#007e6f",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10
  },
  exploreBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13
  }
});
