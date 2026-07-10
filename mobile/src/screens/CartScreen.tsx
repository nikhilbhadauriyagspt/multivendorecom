import React, { useMemo, useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  Alert,
  ActivityIndicator,
  StatusBar
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../api";
import { ArrowLeft, Trash2, ShoppingBag, CreditCard, ChevronRight, X } from "lucide-react-native";
import CustomAlert from "../components/CustomAlert";

const FALLBACK_COUPONS = [
  { code: "FREESHIP", description: "Free Delivery on orders above ₹200", minCartValue: 200, discountType: "DELIVERY", discountValue: 40 },
  { code: "GOURMET10", description: "Get 10% OFF on all gourmet selections", minCartValue: 300, discountType: "PERCENT", discountValue: 10 },
  { code: "SAVE50", description: "Flat ₹50 OFF on orders above ₹400", minCartValue: 400, discountType: "FLAT", discountValue: 50 },
  { code: "SUPERDELUXE", description: "Flat ₹100 OFF on orders above ₹800", minCartValue: 800, discountType: "FLAT", discountValue: 100 }
];

export default function CartScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { cart, updateQuantity, clearCart } = useApp();
  const [selectedCoupon, setSelectedCoupon] = useState<any>(null);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>(FALLBACK_COUPONS);
  const [loadingCoupons, setLoadingCoupons] = useState(false);

  // Custom Alert States
  const [customAlertVisible, setCustomAlertVisible] = useState(false);
  const [customAlertTitle, setCustomAlertTitle] = useState("");
  const [customAlertMessage, setCustomAlertMessage] = useState("");
  const [customAlertType, setCustomAlertType] = useState<"success" | "error" | "info" | "confirm">("info");
  const [customAlertOnConfirm, setCustomAlertOnConfirm] = useState<(() => void) | undefined>(undefined);
  const [customAlertConfirmText, setCustomAlertConfirmText] = useState("Okay");
  const [customAlertCancelText, setCustomAlertCancelText] = useState("Cancel");

  const showCustomAlert = (
    title: string,
    message: string,
    type: "success" | "error" | "info" | "confirm" = "info",
    onConfirm?: () => void,
    confirmText = "Okay",
    cancelText = "Cancel"
  ) => {
    setCustomAlertTitle(title);
    setCustomAlertMessage(message);
    setCustomAlertType(type);
    setCustomAlertOnConfirm(() => onConfirm);
    setCustomAlertConfirmText(confirmText);
    setCustomAlertCancelText(cancelText);
    setCustomAlertVisible(true);
  };

  const [minOrderLimit, setMinOrderLimit] = useState(150);
  const [freeDeliveryLimit, setFreeDeliveryLimit] = useState(500);
  const [standardDeliveryCharge, setStandardDeliveryCharge] = useState(40);
  const [multiStoreSurchargeSetting, setMultiStoreSurchargeSetting] = useState(30);

  useEffect(() => {
    async function loadSettings() {
      try {
        const settings = await apiRequest("/api/settings");
        if (settings) {
          if (settings.minOrderValue !== undefined) setMinOrderLimit(settings.minOrderValue);
          if (settings.minFreeDeliveryValue !== undefined) setFreeDeliveryLimit(settings.minFreeDeliveryValue);
          if (settings.deliveryCharge !== undefined) setStandardDeliveryCharge(settings.deliveryCharge);
          if (settings.multiStoreDeliveryCharge !== undefined) setMultiStoreSurchargeSetting(settings.multiStoreDeliveryCharge);
        }
      } catch (err) {
        console.error("Failed to load settings in CartScreen:", err);
      }
    }
    loadSettings();
  }, []);

  useEffect(() => {
    async function loadCoupons() {
      setLoadingCoupons(true);
      try {
        const list = await apiRequest("/api/coupons");
        if (Array.isArray(list) && list.length > 0) {
          setAvailableCoupons(list);
        }
      } catch (err) {
        console.error("Failed to load coupons from API:", err);
      } finally {
        setLoadingCoupons(false);
      }
    }
    loadCoupons();
  }, []);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const uniqueVendorsCount = useMemo(() => {
    const ids = cart.map(item => item.vendorId).filter(Boolean);
    return new Set(ids).size;
  }, [cart]);

  const multiStoreSurcharge = useMemo(() => {
    if (uniqueVendorsCount <= 1) return 0;
    return (uniqueVendorsCount - 1) * multiStoreSurchargeSetting;
  }, [uniqueVendorsCount, multiStoreSurchargeSetting]);

  const deliveryFee = subtotal > 0 ? (subtotal >= freeDeliveryLimit ? 0 : standardDeliveryCharge) : 0;

  const couponDiscount = useMemo(() => {
    if (!selectedCoupon) return 0;
    if (subtotal < selectedCoupon.minCartValue) return 0;
    
    const type = selectedCoupon.discountType || selectedCoupon.type;
    const value = selectedCoupon.discountValue !== undefined ? selectedCoupon.discountValue : selectedCoupon.value;

    if (type === "DELIVERY") {
      return deliveryFee;
    }
    if (type === "PERCENT") {
      return Math.round(subtotal * (value / 100));
    }
    if (type === "FLAT") {
      return value;
    }
    return 0;
  }, [selectedCoupon, subtotal, deliveryFee]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotal + deliveryFee + multiStoreSurcharge - couponDiscount);
  }, [subtotal, deliveryFee, multiStoreSurcharge, couponDiscount]);

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top > 0 ? insets.top : (StatusBar.currentHeight || 24) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <ArrowLeft size={20} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shopping Bag</Text>
        {cart.length > 0 ? (
          <TouchableOpacity onPress={clearCart} style={styles.clearBtn}>
            <Trash2 size={16} color="#64748b" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
      </View>

      {cart.length > 0 ? (
        <View style={styles.flexContainer}>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.cartList}>
            {cart.map((item) => (
              <View key={`${item.productId}-${item.variantSize}`} style={styles.cartItemCard}>
                <Image source={{ uri: item.image }} style={styles.itemImage} />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.itemSize}>Size: {item.variantSize}</Text>
                  <Text style={styles.itemVendor}>Merchant: {item.vendorName}</Text>
                  <Text style={styles.itemPrice}>₹{item.price}</Text>
                </View>

                {/* Qty Controls */}
                <View style={styles.qtyContainer}>
                  <TouchableOpacity 
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.productId, item.variantSize, -1)}
                  >
                    <Text style={styles.qtyText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyVal}>{item.quantity}</Text>
                  <TouchableOpacity 
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.productId, item.variantSize, 1)}
                  >
                    <Text style={styles.qtyText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Coupon / Offers Section */}
            <View style={styles.couponSectionCard}>
              <View style={styles.couponHeaderRow}>
                <View style={styles.couponLeftInfo}>
                  <CreditCard size={18} color="#007e6f" />
                  <Text style={styles.couponTitleText}>
                    {selectedCoupon ? `Coupon Applied: ${selectedCoupon.code}` : "Apply Offers & Coupons"}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setCouponModalOpen(true)}
                  style={styles.applyCouponBtn}
                >
                  <Text style={styles.applyCouponBtnText}>
                    {selectedCoupon ? "Change" : "Select Offers"}
                  </Text>
                </TouchableOpacity>
              </View>
              {selectedCoupon && (
                <View style={styles.couponAppliedRow}>
                  <Text style={styles.couponAppliedSubtext}>
                    {selectedCoupon.description} (Saved ₹{couponDiscount})
                  </Text>
                  <TouchableOpacity onPress={() => setSelectedCoupon(null)}>
                    <Text style={styles.removeCouponText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Bill Details */}
            <View style={styles.billContainer}>
              <Text style={styles.billTitle}>Bill Breakdown</Text>
              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Basket Subtotal</Text>
                <Text style={styles.billValue}>₹{subtotal}</Text>
              </View>
              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Delivery Charges</Text>
                <Text style={[styles.billValue, deliveryFee === 0 && { color: "#16a34a", fontWeight: "700" }]}>
                  {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                </Text>
              </View>
              {couponDiscount > 0 && (
                <View style={styles.billRow}>
                  <Text style={styles.couponDiscountLabel}>Coupon Discount</Text>
                  <Text style={styles.couponDiscountValue}>-₹{couponDiscount}</Text>
                </View>
              )}
              {multiStoreSurcharge > 0 && (
                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>Multi-Store Surcharge ({uniqueVendorsCount} outlets)</Text>
                  <Text style={styles.billValue}>+₹{multiStoreSurcharge}</Text>
                </View>
              )}
              {subtotal < freeDeliveryLimit && (
                <Text style={styles.freeDeliveryAlert}>
                  Add ₹{freeDeliveryLimit - subtotal} more to unlock FREE shipping!
                </Text>
              )}
              <View style={[styles.billRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Grand Total</Text>
                <Text style={styles.totalValue}>₹{grandTotal}</Text>
              </View>
            </View>
          </ScrollView>

          {/* Minimum Order Warning Alert */}
          {subtotal < minOrderLimit && (
            <View style={styles.minOrderWarningBar}>
              <Text style={styles.minOrderWarningText}>
                ⚠️ Minimum order amount is ₹{minOrderLimit}. Add ₹{minOrderLimit - subtotal} more to checkout.
              </Text>
            </View>
          )}

          {/* Multi-Store Warning Alert */}
          {multiStoreSurcharge > 0 && (
            <View style={[styles.minOrderWarningBar, { backgroundColor: "#fef3c7", borderTopWidth: 1, borderTopColor: "#fde68a" }]}>
              <Text style={[styles.minOrderWarningText, { color: "#b45309" }]}>
                📍 Multi-Store Order: Items are coming from {uniqueVendorsCount} stores. An extra delivery surcharge of ₹{multiStoreSurcharge} applies.
              </Text>
            </View>
          )}

          {/* Checkout Button Bar */}
          <View style={styles.checkoutBar}>
            <View>
              <Text style={styles.checkoutLabel}>Total Amount</Text>
              <Text style={styles.checkoutPrice}>₹{grandTotal}</Text>
            </View>
            <TouchableOpacity
              style={[styles.checkoutButton, subtotal < minOrderLimit && styles.checkoutButtonDisabled]}
              disabled={subtotal < minOrderLimit}
              onPress={() => navigation.navigate("Checkout", { discountAmount: couponDiscount, couponCode: selectedCoupon?.code })}
            >
              <Text style={styles.checkoutBtnText}>Checkout</Text>
              <ChevronRight size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Coupon Selector Modal */}
          <Modal
            visible={couponModalOpen}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setCouponModalOpen(false)}
          >
            <TouchableWithoutFeedback onPress={() => setCouponModalOpen(false)}>
              <View style={styles.modalBackdrop}>
                <TouchableWithoutFeedback>
                  <View style={styles.couponModalContentCard}>
                    <View style={styles.modalHeaderRow}>
                      <Text style={styles.modalTitle}>Available Coupons</Text>
                      <TouchableOpacity onPress={() => setCouponModalOpen(false)}>
                        <X size={20} color="#64748b" />
                      </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.couponList} showsVerticalScrollIndicator={false}>
                      {availableCoupons.map((coupon) => {
                        const isApplicable = subtotal >= coupon.minCartValue;
                        const isSelected = selectedCoupon?.code === coupon.code;
                        const desc = coupon.description || (coupon.discountType === "PERCENT" ? `Get ${coupon.discountValue}% OFF on all orders` : coupon.discountType === "FLAT" ? `Flat ₹${coupon.discountValue} OFF on your order` : "Get Free Delivery on your order");
                        return (
                          <TouchableOpacity
                            key={coupon.code}
                            style={[
                              styles.couponCard,
                              isSelected && styles.couponCardActive,
                              !isApplicable && styles.couponCardDisabled
                            ]}
                            disabled={!isApplicable}
                            onPress={() => {
                              setSelectedCoupon(coupon);
                              setCouponModalOpen(false);
                              showCustomAlert("Success", `Coupon ${coupon.code} applied successfully!`, "success");
                            }}
                          >
                            <View style={styles.couponBadgeRow}>
                              <Text style={[styles.couponCodeBadge, isSelected && styles.couponCodeBadgeActive]}>
                                {coupon.code}
                              </Text>
                              {!isApplicable && (
                                <Text style={styles.notApplicableText}>
                                  Add ₹{coupon.minCartValue - subtotal} more
                                </Text>
                              )}
                            </View>
                            <Text style={styles.couponDescText}>{desc}</Text>
                            <Text style={styles.couponMinText}>Min Cart Value: ₹{coupon.minCartValue}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </TouchableWithoutFeedback>
              </View>
            </TouchableWithoutFeedback>
          </Modal>
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <ShoppingBag size={48} color="#94a3b8" />
          <Text style={styles.emptyTitle}>Your Bag is Empty</Text>
          <Text style={styles.emptySub}>Add premium gourmet items from our catalog to get started.</Text>
          <TouchableOpacity 
            style={styles.exploreBtn}
            onPress={() => navigation.navigate("Home")}
          >
            <Text style={styles.exploreBtnText}>Browse Shop</Text>
          </TouchableOpacity>
        </View>
      )}
      <CustomAlert
        visible={customAlertVisible}
        title={customAlertTitle}
        message={customAlertMessage}
        type={customAlertType}
        onClose={() => setCustomAlertVisible(false)}
        onConfirm={() => {
          setCustomAlertVisible(false);
          if (customAlertOnConfirm) customAlertOnConfirm();
        }}
        confirmText={customAlertConfirmText}
        cancelText={customAlertCancelText}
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
  clearBtn: {
    padding: 4
  },
  flexContainer: {
    flex: 1
  },
  cartList: {
    flex: 1,
    padding: 16
  },
  cartItemCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12
  },
  itemImage: {
    width: 65,
    height: 65,
    borderRadius: 6,
    resizeMode: "cover"
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center"
  },
  itemName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b"
  },
  itemSize: {
    fontSize: 10,
    color: "#64748b",
    marginTop: 1
  },
  itemVendor: {
    fontSize: 9,
    color: "#94a3b8",
    marginTop: 1
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f172a",
    marginTop: 3
  },
  qtyContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
    overflow: "hidden",
    height: 28
  },
  qtyBtn: {
    width: 26,
    height: "100%",
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center"
  },
  qtyText: {
    color: "#007e6f",
    fontWeight: "900",
    fontSize: 14
  },
  qtyVal: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1e293b",
    paddingHorizontal: 8,
    textAlign: "center"
  },
  billContainer: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginTop: 8,
    marginBottom: 40
  },
  billTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1e293b",
    marginBottom: 12
  },
  billRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10
  },
  billLabel: {
    fontSize: 12.5,
    color: "#64748b"
  },
  billValue: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1e293b"
  },
  freeDeliveryAlert: {
    fontSize: 9.5,
    color: "#007e6f",
    fontWeight: "700",
    backgroundColor: "#f0fdfa",
    padding: 6,
    borderRadius: 4,
    textAlign: "center",
    marginVertical: 4
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
    marginTop: 4,
    marginBottom: 0
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1e293b"
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "900",
    color: "#007e6f"
  },
  checkoutBar: {
    height: 72,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16
  },
  checkoutLabel: {
    fontSize: 10,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  checkoutPrice: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1e293b"
  },
  checkoutButton: {
    backgroundColor: "#007e6f",
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  checkoutButtonDisabled: {
    backgroundColor: "#cbd5e1"
  },
  minOrderWarningBar: {
    backgroundColor: "#fef2f2",
    borderTopWidth: 1,
    borderTopColor: "#fee2e2",
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  minOrderWarningText: {
    color: "#dc2626",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center"
  },
  checkoutBtnText: {
    color: "#fff",
    fontSize: 13.5,
    fontWeight: "800"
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
    marginBottom: 20,
    paddingHorizontal: 20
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
  },
  couponSectionCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    marginTop: 8,
    marginBottom: 8
  },
  couponHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  couponLeftInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  couponTitleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b",
    marginLeft: 8,
    flex: 1
  },
  applyCouponBtn: {
    backgroundColor: "#f0fdf4",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#bbf7d0"
  },
  applyCouponBtnText: {
    color: "#007e6f",
    fontSize: 11.5,
    fontWeight: "800"
  },
  couponAppliedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 8
  },
  couponAppliedSubtext: {
    fontSize: 11,
    color: "#16a34a",
    fontWeight: "600",
    flex: 1,
    marginRight: 8
  },
  removeCouponText: {
    color: "#e11d48",
    fontSize: 11,
    fontWeight: "700"
  },
  couponDiscountLabel: {
    fontSize: 12.5,
    color: "#16a34a",
    fontWeight: "600"
  },
  couponDiscountValue: {
    fontSize: 12.5,
    color: "#16a34a",
    fontWeight: "700"
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end"
  },
  couponModalContentCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "75%"
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#0f172a"
  },
  couponList: {
    marginBottom: 10
  },
  couponCard: {
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: "#f8fafc"
  },
  couponCardActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdf4"
  },
  couponCardDisabled: {
    opacity: 0.6,
    backgroundColor: "#f1f5f9"
  },
  couponBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  couponCodeBadge: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#475569",
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: "hidden"
  },
  couponCodeBadgeActive: {
    color: "#007e6f",
    backgroundColor: "#bbf7d0"
  },
  notApplicableText: {
    fontSize: 10,
    color: "#ef4444",
    fontWeight: "700"
  },
  couponDescText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 4
  },
  couponMinText: {
    fontSize: 10,
    color: "#94a3b8"
  }
});
