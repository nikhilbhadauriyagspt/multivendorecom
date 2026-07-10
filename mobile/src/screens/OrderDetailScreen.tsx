import React, { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Share,
  Modal,
  TextInput,
  ActivityIndicator
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, CheckCircle, Clock, Truck, ShieldCheck, Share2, Printer, MapPin, AlertCircle, X } from "lucide-react-native";
import { apiRequest } from "../api";
import CustomAlert from "../components/CustomAlert";

export default function OrderDetailScreen({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { order } = route.params;

  const [localStatus, setLocalStatus] = useState(order.status);
  const [cancelling, setCancelling] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportText, setSupportText] = useState("");
  const [submittingSupport, setSubmittingSupport] = useState(false);

  // Custom Alert States
  const [customAlertVisible, setCustomAlertVisible] = useState(false);
  const [customAlertTitle, setCustomAlertTitle] = useState("");
  const [customAlertMessage, setCustomAlertMessage] = useState("");
  const [customAlertType, setCustomAlertType] = useState<"success" | "error" | "info" | "confirm">("info");
  const [customAlertOnConfirm, setCustomAlertOnConfirm] = useState<() => void>(() => {});

  const showCustomAlert = (title: string, message: string, type: "success" | "error" | "info" | "confirm" = "info", onConfirm?: () => void) => {
    setCustomAlertTitle(title);
    setCustomAlertMessage(message);
    setCustomAlertType(type);
    if (onConfirm) setCustomAlertOnConfirm(() => onConfirm);
    else setCustomAlertOnConfirm(() => {});
    setCustomAlertVisible(true);
  };

  const dateStr = useMemo(() => {
    return new Date(order.createdAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }, [order.createdAt]);

  // Stepper helper
  const getStepStatus = (step: number) => {
    if (localStatus === "CANCELLED") return "inactive";

    if (step === 1) {
      return "completed";
    }
    if (step === 2) {
      if (localStatus === "SHIPPED" || localStatus === "DELIVERED") return "completed";
      return "active";
    }
    if (step === 3) {
      if (localStatus === "DELIVERED") return "completed";
      return "inactive";
    }
    return "inactive";
  };

  const handleShareInvoice = async () => {
    try {
      const itemsList = order.items
        .map((item: any) => `${item.productName} (x${item.quantity}) - ₹${parseFloat(item.price) * item.quantity}`)
        .join("\n");
      
      const invoiceText = `
📄 ORDER INVOICE - Order #${order.id}
------------------------------------
Date: ${dateStr}
Status: ${localStatus}

ITEMS ORDERED:
${itemsList}

BILLING DETAILS:
Total Amount Paid: ₹${order.totalAmount}

DELIVERY ADDRESS:
${order.shippingAddress}

Thank you for ordering with us!
      `.trim();

      await Share.share({
        message: invoiceText,
        title: `Invoice Order #${order.id}`
      });
    } catch (err: any) {
      console.error("Failed to share invoice:", err);
    }
  };

  const handleCancelOrder = () => {
    showCustomAlert(
      "Cancel Order",
      "Are you sure you want to cancel this order? This action cannot be undone.",
      "confirm",
      async () => {
        setCancelling(true);
        try {
          const res = await apiRequest("/api/orders", "PUT", {
            orderId: order.id,
            status: "CANCELLED"
          });
          if (res && !res.error) {
            setLocalStatus("CANCELLED");
            showCustomAlert("Order Cancelled", "Your order has been cancelled successfully.", "success");
          } else {
            showCustomAlert("Error", res?.error || "Failed to cancel order.", "error");
          }
        } catch (err) {
          console.error("Cancel Order Error:", err);
          showCustomAlert("Error", "Something went wrong.", "error");
        } finally {
          setCancelling(false);
        }
      }
    );
  };

  const handleSupportSubmit = async () => {
    if (!supportText.trim()) return;
    setSubmittingSupport(true);
    try {
      // Simulate support ticket creation
      await new Promise(resolve => setTimeout(resolve, 1500));
      setSupportModalOpen(false);
      setSupportText("");
      showCustomAlert("Request Submitted", "Our customer support team will contact you within 24 hours.", "success");
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingSupport(false);
    }
  };

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top > 0 ? insets.top : (StatusBar.currentHeight || 24) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <ArrowLeft size={20} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Order Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.orderIdText}>Order #{order.id}</Text>
            <Text style={[styles.statusText, localStatus === "DELIVERED" ? styles.deliveredText : localStatus === "CANCELLED" ? styles.cancelledText : styles.pendingText]}>
              {localStatus}
            </Text>
          </View>
          <Text style={styles.dateText}>Placed on {dateStr}</Text>
        </View>

        {/* Visual Stepper Tracker */}
        <View style={styles.trackerCard}>
          <Text style={styles.cardTitle}>Delivery Status Tracker</Text>

          {localStatus === "CANCELLED" ? (
            <View style={styles.cancelledBanner}>
              <Text style={styles.cancelledBannerText}>This order has been cancelled.</Text>
            </View>
          ) : (
            <View style={styles.stepperContainer}>
              {/* Step 1 */}
              <View style={styles.stepColumn}>
                <View style={[styles.stepCircle, styles.stepCompletedCircle]}>
                  <CheckCircle size={16} color="#fff" />
                </View>
                <Text style={styles.stepLabel}>Ordered</Text>
              </View>

              {/* Line 1 */}
              <View style={[styles.stepLine, getStepStatus(2) === "completed" && styles.stepLineCompleted]} />

              {/* Step 2 */}
              <View style={styles.stepColumn}>
                <View style={[
                  styles.stepCircle, 
                  getStepStatus(2) === "completed" && styles.stepCompletedCircle,
                  getStepStatus(2) === "active" && styles.stepActiveCircle
                ]}>
                  <Truck size={16} color={getStepStatus(2) === "inactive" ? "#cbd5e1" : "#fff"} />
                </View>
                <Text style={styles.stepLabel}>Shipped</Text>
              </View>

              {/* Line 2 */}
              <View style={[styles.stepLine, getStepStatus(3) === "completed" && styles.stepLineCompleted]} />

              {/* Step 3 */}
              <View style={styles.stepColumn}>
                <View style={[
                  styles.stepCircle, 
                  getStepStatus(3) === "completed" && styles.stepCompletedCircle
                ]}>
                  <ShieldCheck size={16} color={getStepStatus(3) === "completed" ? "#fff" : "#cbd5e1"} />
                </View>
                <Text style={styles.stepLabel}>Delivered</Text>
              </View>
            </View>
          )}
        </View>

        {/* Items Section */}
        <View style={styles.itemsCard}>
          <Text style={styles.cardTitle}>Ordered Items</Text>
          {order.items.map((item: any) => (
            <View key={item.id} style={styles.itemRow}>
              <Image source={{ uri: item.productImage }} style={styles.itemImage as any} />
              <View style={styles.itemDetails}>
                <Text style={styles.itemName} numberOfLines={2}>{item.productName}</Text>
                <Text style={styles.itemMeta}>Qty: {item.quantity}  •  ₹{item.price}</Text>
              </View>
              <Text style={styles.itemSubtotal}>₹{parseFloat(item.price) * item.quantity}</Text>
            </View>
          ))}
        </View>

        {/* Delivery Details */}
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <MapPin size={16} color="#007e6f" style={{ marginRight: 6 }} />
            <Text style={styles.cardTitle}>Delivery Address</Text>
          </View>
          <Text style={styles.addressText}>{order.shippingAddress}</Text>
        </View>

        {/* Invoice Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.cardTitle}>Payment Breakdown</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>₹{order.totalAmount}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery Charges</Text>
            <Text style={[styles.summaryValue, { color: "#16a34a" }]}>FREE</Text>
          </View>
          <View style={[styles.summaryRow, styles.grandTotalRow]}>
            <Text style={styles.grandTotalLabel}>Total Paid</Text>
            <Text style={styles.grandTotalValue}>₹{order.totalAmount}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShareInvoice}>
            <Share2 size={16} color="#0f172a" style={{ marginRight: 8 }} />
            <Text style={styles.shareBtnText}>Share Invoice</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.printBtn} onPress={handleShareInvoice}>
            <Printer size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.printBtnText}>Receipt</Text>
          </TouchableOpacity>
        </View>

        {/* Cancel Order Action Button */}
        {localStatus === "PENDING" && (
          <TouchableOpacity 
            style={[styles.cancelOrderBtn, cancelling && styles.cancelOrderBtnDisabled]} 
            onPress={handleCancelOrder}
            disabled={cancelling}
          >
            {cancelling ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <AlertCircle size={16} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.cancelOrderBtnText}>Cancel Order</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* Return & Support Request Button */}
        {localStatus === "DELIVERED" && (
          <TouchableOpacity 
            style={styles.supportBtn} 
            onPress={() => setSupportModalOpen(true)}
          >
            <AlertCircle size={16} color="#007e6f" style={{ marginRight: 8 }} />
            <Text style={styles.supportBtnText}>Need Help / Raise Support Request</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Support Issue Modal */}
      <Modal
        visible={supportModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSupportModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Raise Support Issue</Text>
              <TouchableOpacity onPress={() => setSupportModalOpen(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalInstruction}>
              Please describe your issue (e.g. damaged product, missing item, delivery delay) and our support executive will connect with you:
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Describe your issue in detail here..."
              placeholderTextColor="#94a3b8"
              multiline={true}
              numberOfLines={4}
              value={supportText}
              onChangeText={setSupportText}
            />

            <TouchableOpacity 
              style={[styles.modalSubmitBtn, !supportText.trim() && styles.modalSubmitBtnDisabled]}
              onPress={handleSupportSubmit}
              disabled={submittingSupport || !supportText.trim()}
            >
              {submittingSupport ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.modalSubmitBtnText}>Submit Support Request</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <CustomAlert
        visible={customAlertVisible}
        title={customAlertTitle}
        message={customAlertMessage}
        type={customAlertType}
        onConfirm={customAlertOnConfirm}
        onClose={() => setCustomAlertVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc"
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
  container: {
    padding: 16
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 16
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  orderIdText: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1f2937"
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    textTransform: "uppercase"
  },
  deliveredText: {
    backgroundColor: "#f0fdf4",
    color: "#16a34a"
  },
  pendingText: {
    backgroundColor: "#fef9c3",
    color: "#ca8a04"
  },
  cancelledText: {
    backgroundColor: "#fef2f2",
    color: "#dc2626"
  },
  dateText: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 6,
    fontWeight: "500"
  },
  trackerCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 16
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1e293b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 14
  },
  cancelledBanner: {
    backgroundColor: "#fef2f2",
    borderRadius: 8,
    padding: 12,
    alignItems: "center"
  },
  cancelledBannerText: {
    color: "#dc2626",
    fontSize: 13,
    fontWeight: "700"
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginTop: 8
  },
  stepColumn: {
    alignItems: "center",
    width: 60
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#cbd5e1",
    justifyContent: "center",
    alignItems: "center"
  },
  stepCompletedCircle: {
    backgroundColor: "#007e6f"
  },
  stepActiveCircle: {
    backgroundColor: "#007e6f",
    borderWidth: 2,
    borderColor: "#bbf7d0"
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b",
    marginTop: 8
  },
  stepLine: {
    flex: 1,
    height: 3,
    backgroundColor: "#cbd5e1",
    marginHorizontal: 4,
    marginTop: -16
  },
  stepLineCompleted: {
    backgroundColor: "#007e6f"
  },
  itemsCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 16
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  itemImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    resizeMode: "cover",
    marginRight: 12
  },
  itemDetails: {
    flex: 1
  },
  itemName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b"
  },
  itemMeta: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
    fontWeight: "500"
  },
  itemSubtotal: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1e293b",
    marginLeft: 12
  },
  detailCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 16
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10
  },
  addressText: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 18,
    fontWeight: "500"
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 20
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6
  },
  summaryLabel: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "500"
  },
  summaryValue: {
    fontSize: 13,
    color: "#1e293b",
    fontWeight: "700"
  },
  grandTotalRow: {
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 12,
    marginTop: 6
  },
  grandTotalLabel: {
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "900"
  },
  grandTotalValue: {
    fontSize: 16,
    fontWeight: "900",
    color: "#007e6f"
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16
  },
  shareBtn: {
    width: "48%",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row"
  },
  shareBtnText: {
    color: "#0f172a",
    fontSize: 13,
    fontWeight: "800"
  },
  printBtn: {
    width: "48%",
    backgroundColor: "#007e6f",
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row"
  },
  printBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800"
  },
  cancelOrderBtn: {
    backgroundColor: "#dc2626",
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginBottom: 40,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  cancelOrderBtnDisabled: {
    backgroundColor: "#fca5a5"
  },
  cancelOrderBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800"
  },
  supportBtn: {
    borderWidth: 1.5,
    borderColor: "#007e6f",
    backgroundColor: "#fff",
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginBottom: 40
  },
  supportBtnText: {
    color: "#007e6f",
    fontSize: 13.5,
    fontWeight: "800"
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1e293b"
  },
  modalInstruction: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 18,
    marginBottom: 16
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    color: "#1e293b",
    height: 100,
    textAlignVertical: "top",
    marginBottom: 20,
    backgroundColor: "#f8fafc"
  },
  modalSubmitBtn: {
    backgroundColor: "#007e6f",
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center"
  },
  modalSubmitBtnDisabled: {
    backgroundColor: "#cbd5e1"
  },
  modalSubmitBtnText: {
    color: "#fff",
    fontSize: 13.5,
    fontWeight: "800"
  }
});
