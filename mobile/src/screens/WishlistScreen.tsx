import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  RefreshControl
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../api";
import { Product } from "../types";
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from "lucide-react-native";
import CustomAlert from "../components/CustomAlert";

export default function WishlistScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { wishlist, toggleWishlist, addToCart, cart } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const list = await apiRequest("/api/products");
      setProducts(list || []);
    } catch (err) {
      console.error("Failed to refresh products in wishlist:", err);
    } finally {
      setRefreshing(false);
    }
  };

  // Custom Alert States
  const [customAlertVisible, setCustomAlertVisible] = useState(false);
  const [customAlertTitle, setCustomAlertTitle] = useState("");
  const [customAlertMessage, setCustomAlertMessage] = useState("");
  const [customAlertType, setCustomAlertType] = useState<"success" | "error" | "info" | "confirm">("info");

  const showCustomAlert = (title: string, message: string, type: "success" | "error" | "info" | "confirm" = "info") => {
    setCustomAlertTitle(title);
    setCustomAlertMessage(message);
    setCustomAlertType(type);
    setCustomAlertVisible(true);
  };

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const list = await apiRequest("/api/products");
        setProducts(list || []);
      } catch (err) {
        console.error("Failed to load products in wishlist screen:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, []);

  // Filter products that are in the global wishlist
  const wishlistedItems = useMemo(() => {
    return products.filter((p) => wishlist.includes(p.id));
  }, [products, wishlist]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007e6f" />
        <Text style={styles.loadingText}>Loading your favorites...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top > 0 ? insets.top : (StatusBar.currentHeight || 24) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <ArrowLeft size={20} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Wishlist ({wishlistedItems.length})</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Cart")} style={styles.cartIconContainer}>
          <ShoppingBag size={20} color="#1e293b" />
          {cart.length > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cart.reduce((sum, item) => sum + item.quantity, 0)}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {wishlistedItems.length > 0 ? (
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
          <View style={styles.grid}>
            {wishlistedItems.map((p) => {
              const discountPct = p.comparePrice
                ? Math.round(((parseFloat(p.comparePrice) - parseFloat(p.price)) / parseFloat(p.comparePrice)) * 100)
                : 0;

              const isItemInCart = cart.some(item => item.productId === p.id);

              return (
                <View key={p.id} style={styles.card}>
                  <TouchableOpacity
                    onPress={() => navigation.navigate("ProductDetail", { product: p })}
                    activeOpacity={0.9}
                    style={styles.cardClickable}
                  >
                    <Image source={{ uri: p.images[0] }} style={styles.image as any} />
                    {discountPct > 0 && (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountBadgeText}>{discountPct}% OFF</Text>
                      </View>
                    )}
                    
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => {
                        toggleWishlist(p.id);
                        showCustomAlert("Removed from Wishlist", `${p.name} has been removed from your favorites.`, "info");
                      }}
                      activeOpacity={0.7}
                    >
                      <Trash2 size={13} color="#dc2626" />
                    </TouchableOpacity>

                    <View style={styles.info}>
                      <Text style={styles.brand} numberOfLines={1}>
                        {p.brandName && p.brandName !== "None" ? p.brandName : "Organic"}
                      </Text>
                      <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
                      <Text style={styles.merchant} numberOfLines={1}>Store: {p.vendorName || "Merchant"}</Text>
                      
                      <View style={styles.priceContainer}>
                        <Text style={styles.price}>₹{p.price}</Text>
                        {p.comparePrice && (
                          <Text style={styles.comparePrice}>₹{p.comparePrice}</Text>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* Add to Cart button */}
                  <TouchableOpacity
                    style={[styles.addBtn, isItemInCart && styles.addedBtn]}
                    onPress={() => {
                      addToCart(p, "Default", parseFloat(p.price));
                      showCustomAlert("Added to Bag", `${p.name} has been added to your shopping bag.`, "success");
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.addBtnText}>{isItemInCart ? "ADD MORE" : "ADD TO BAG"}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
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
            <View style={styles.emptyIconCircle}>
              <Heart size={48} color="#cbd5e1" fill="none" />
            </View>
            <Text style={styles.emptyTitle}>Your Wishlist is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Save your favorite gourmet meals here to order them later!
            </Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate("Home")}
            >
              <Text style={styles.exploreBtnText}>Explore Shop</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      <CustomAlert
        visible={customAlertVisible}
        title={customAlertTitle}
        message={customAlertMessage}
        type={customAlertType}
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
  cartIconContainer: {
    padding: 4,
    position: "relative"
  },
  cartBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#e11d48",
    borderRadius: 8,
    width: 15,
    height: 15,
    justifyContent: "center",
    alignItems: "center"
  },
  cartBadgeText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "900"
  },
  container: {
    padding: 16
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  card: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#f1f5f9",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    justifyContent: "space-between"
  },
  cardClickable: {
    flex: 1
  },
  image: {
    width: "100%",
    height: 120,
    resizeMode: "cover"
  },
  discountBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "#ef4444",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  discountBadgeText: {
    color: "#fff",
    fontSize: 8.5,
    fontWeight: "900"
  },
  removeBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 5,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  info: {
    padding: 10
  },
  brand: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase"
  },
  name: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 2,
    height: 32
  },
  merchant: {
    fontSize: 9.5,
    color: "#64748b",
    marginTop: 2
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6
  },
  price: {
    fontSize: 13,
    fontWeight: "900",
    color: "#007e6f",
    marginRight: 6
  },
  comparePrice: {
    fontSize: 10,
    color: "#94a3b8",
    textDecorationLine: "line-through"
  },
  addBtn: {
    backgroundColor: "#007e6f",
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  addedBtn: {
    backgroundColor: "#0f172a"
  },
  addBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32
  },
  emptyIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1e293b"
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: 20,
    lineHeight: 18
  },
  exploreBtn: {
    backgroundColor: "#007e6f",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  exploreBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800"
  }
});
