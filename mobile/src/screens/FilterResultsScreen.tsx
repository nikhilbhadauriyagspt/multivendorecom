import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  TextInput
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import { Product, Category } from "../types";
import { 
  ArrowLeft, 
  SlidersHorizontal, 
  ChevronDown, 
  Star, 
  ShoppingBag,
  Percent,
  Check,
  RotateCcw,
  Heart
} from "lucide-react-native";
import CustomAlert from "../components/CustomAlert";

export default function FilterResultsScreen({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { searchQuery, categorySlug, vendorId } = route.params || {};
  const { cart, addToCart, updateQuantity, wishlist, toggleWishlist, isProductWishlisted } = useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  // Filters State
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(vendorId || null);
  const [sortBy, setSortBy] = useState<"none" | "price_low_high" | "price_high_low" | "discount">("none");
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);

  // Advanced Filters State
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [minRating, setMinRating] = useState<number>(0);

  // Dropdown menus toggles
  const [activeFilterDropdown, setActiveFilterDropdown] = useState<"none" | "sort" | "category" | "store" | "filters">("none");

  // Dynamic unique brands from catalog
  const uniqueBrands = useMemo(() => {
    const brands = products
      .map(p => p.brandName)
      .filter((b): b is string => typeof b === 'string' && b !== '' && b !== 'None');
    return Array.from(new Set(brands));
  }, [products]);

  // Fetch initial catalog
  useEffect(() => {
    async function loadCatalog() {
      try {
        const [prodData, catData, vendorsData] = await Promise.all([
          apiRequest("/api/products"),
          apiRequest("/api/categories"),
          apiRequest("/api/vendors").catch(() => [])
        ]);
        setProducts(prodData || []);
        setCategories(catData || []);
        setVendors(vendorsData || []);

        if (categorySlug) {
          const matched = (catData || []).find((c: Category) => c.slug === categorySlug);
          if (matched) {
            setSelectedParentId(matched.id);
          }
        }
      } catch (err) {
        console.error("Failed to load catalog for filtering:", err);
      } finally {
        setLoading(false);
      }
    }
    loadCatalog();
  }, [categorySlug]);

  const parentCategories = useMemo(() => {
    return categories.filter(c => c.parentId === null);
  }, [categories]);

  // Main Filter and Sort computation
  const processedProducts = useMemo(() => {
    let result = [...products];

    // 1. Text Search Filter (scans name, brand, vendor)
    if (searchQuery && searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(q) ||
        (p.brandName && p.brandName.toLowerCase().includes(q)) ||
        (p.vendorName && p.vendorName.toLowerCase().includes(q))
      );
    }

    // 2. Category Filter (Parent + Subcategory resolution)
    if (selectedParentId) {
      const childrenIds = categories.filter(c => c.parentId === selectedParentId).map(c => c.id);
      const allowedCategoryIds = [selectedParentId, ...childrenIds];
      result = result.filter(p => allowedCategoryIds.includes(p.categoryId));
    }

    // 3. Vendor / Store Filter
    if (selectedVendorId) {
      result = result.filter(p => p.vendorId === selectedVendorId);
    }

    // 4. Offer / Discount checkbox filter
    if (onlyDiscounted) {
      result = result.filter(p => p.comparePrice && parseFloat(p.comparePrice) > parseFloat(p.price));
    }

    // 4a. Price Range Filters
    if (minPrice.trim()) {
      const min = parseFloat(minPrice);
      if (!isNaN(min)) {
        result = result.filter(p => parseFloat(p.price) >= min);
      }
    }
    if (maxPrice.trim()) {
      const max = parseFloat(maxPrice);
      if (!isNaN(max)) {
        result = result.filter(p => parseFloat(p.price) <= max);
      }
    }

    // 4b. Brand Filter
    if (selectedBrand) {
      result = result.filter(p => p.brandName?.toLowerCase() === selectedBrand.toLowerCase());
    }

    // 4c. Rating Filter
    if (minRating > 0) {
      result = result.filter(p => {
        const rating = (p as any).rating || 4; // fallback to 4 stars
        return rating >= minRating;
      });
    }

    // 5. Sorting Options
    if (sortBy === "price_low_high") {
      result.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sortBy === "price_high_low") {
      result.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    } else if (sortBy === "discount") {
      result.sort((a, b) => {
        const getPct = (p: Product) => p.comparePrice 
          ? ((parseFloat(p.comparePrice) - parseFloat(p.price)) / parseFloat(p.comparePrice)) * 100 
          : 0;
        return getPct(b) - getPct(a);
      });
    }

    return result;
  }, [products, searchQuery, selectedParentId, selectedVendorId, onlyDiscounted, sortBy, categories, minPrice, maxPrice, selectedBrand, minRating]);

  const resetFilters = () => {
    setSelectedParentId(null);
    setSelectedVendorId(null);
    setSortBy("none");
    setOnlyDiscounted(false);
    setMinPrice("");
    setMaxPrice("");
    setSelectedBrand("");
    setMinRating(0);
    setActiveFilterDropdown("none");
  };

  const activeParentCategoryName = useMemo(() => {
    if (!selectedParentId) return "All Categories";
    return categories.find(c => c.id === selectedParentId)?.name || "Category";
  }, [selectedParentId, categories]);

  const activeVendorName = useMemo(() => {
    if (!selectedVendorId) return "All Stores";
    return vendors.find(v => v.id === selectedVendorId)?.storeName || "Merchant";
  }, [selectedVendorId, vendors]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007e6f" />
        <Text style={styles.loadingText}>Applying filters...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={22} color="#1e293b" />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {searchQuery ? `Search: "${searchQuery}"` : "Filter Catalog"}
          </Text>
          <Text style={styles.headerSubtitle}>
            {processedProducts.length} gourmet item{processedProducts.length !== 1 ? "s" : ""} found
          </Text>
        </View>
        
        <TouchableOpacity onPress={resetFilters} style={styles.resetBtn}>
          <RotateCcw size={15} color="#dc2626" />
          <Text style={styles.resetBtnText}>Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal Premium Filter Pills Row */}
      <View style={styles.filtersBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersBarScroll}>
          
          {/* Sort Pill */}
          <TouchableOpacity 
            style={[styles.filterPill, sortBy !== "none" && styles.filterPillActive]}
            onPress={() => setActiveFilterDropdown(activeFilterDropdown === "sort" ? "none" : "sort")}
          >
            <Text style={[styles.filterPillText, sortBy !== "none" && styles.filterPillTextActive]}>
              Sort: {sortBy === "price_low_high" ? "Price Low-High" : sortBy === "price_high_low" ? "Price High-Low" : sortBy === "discount" ? "Biggest Offer" : "Default"}
            </Text>
            <ChevronDown size={12} color={sortBy !== "none" ? "#007e6f" : "#64748b"} />
          </TouchableOpacity>

          {/* Category Pill */}
          <TouchableOpacity 
            style={[styles.filterPill, selectedParentId !== null && styles.filterPillActive]}
            onPress={() => setActiveFilterDropdown(activeFilterDropdown === "category" ? "none" : "category")}
          >
            <Text style={[styles.filterPillText, selectedParentId !== null && styles.filterPillTextActive]}>
              Category: {activeParentCategoryName}
            </Text>
            <ChevronDown size={12} color={selectedParentId !== null ? "#007e6f" : "#64748b"} />
          </TouchableOpacity>

          {/* Store / Vendor Pill */}
          {vendors.length > 0 && (
            <TouchableOpacity 
              style={[styles.filterPill, selectedVendorId !== null && styles.filterPillActive]}
              onPress={() => setActiveFilterDropdown(activeFilterDropdown === "store" ? "none" : "store")}
            >
              <Text style={[styles.filterPillText, selectedVendorId !== null && styles.filterPillTextActive]}>
                Outlet: {activeVendorName}
              </Text>
              <ChevronDown size={12} color={selectedVendorId !== null ? "#007e6f" : "#64748b"} />
            </TouchableOpacity>
          )}

          {/* Discount Mode Checkbox Pill */}
          <TouchableOpacity 
            style={[styles.filterPill, onlyDiscounted && styles.filterPillActive]}
            onPress={() => setOnlyDiscounted(!onlyDiscounted)}
          >
            <Percent size={12} color={onlyDiscounted ? "#007e6f" : "#64748b"} style={{ marginRight: 4 }} />
            <Text style={[styles.filterPillText, onlyDiscounted && styles.filterPillTextActive]}>
              Offered Items
            </Text>
          </TouchableOpacity>

          {/* Advanced Filters Pill */}
          <TouchableOpacity 
            style={[
              styles.filterPill, 
              (minPrice !== "" || maxPrice !== "" || selectedBrand !== "" || minRating > 0) && styles.filterPillActive
            ]}
            onPress={() => setActiveFilterDropdown(activeFilterDropdown === "filters" ? "none" : "filters")}
          >
            <SlidersHorizontal size={12} color={(minPrice !== "" || maxPrice !== "" || selectedBrand !== "" || minRating > 0) ? "#007e6f" : "#64748b"} style={{ marginRight: 4 }} />
            <Text style={[
              styles.filterPillText, 
              (minPrice !== "" || maxPrice !== "" || selectedBrand !== "" || minRating > 0) && styles.filterPillTextActive
            ]}>
              More Filters
            </Text>
            <ChevronDown size={12} color={(minPrice !== "" || maxPrice !== "" || selectedBrand !== "" || minRating > 0) ? "#007e6f" : "#64748b"} />
          </TouchableOpacity>

        </ScrollView>
      </View>

      {/* FILTER DROPDOWN CONTENT DRAWER */}
      {activeFilterDropdown !== "none" && (
        <View style={styles.dropdownOverlay}>
          <View style={styles.dropdownCard}>
            
            {/* 1. Sort Options Selection */}
            {activeFilterDropdown === "sort" && (
              <View style={styles.dropdownContent}>
                <Text style={styles.dropdownTitle}>Sort Products By</Text>
                {[
                  { key: "none", val: "Default / Relevance" },
                  { key: "price_low_high", val: "Price: Low to High" },
                  { key: "price_high_low", val: "Price: High to Low" },
                  { key: "discount", val: "Top Deals & Discounts" }
                ].map((item: any) => (
                  <TouchableOpacity
                    key={item.key}
                    style={styles.dropdownRow}
                    onPress={() => {
                      setSortBy(item.key);
                      setActiveFilterDropdown("none");
                    }}
                  >
                    <Text style={[styles.dropdownRowText, sortBy === item.key && styles.dropdownRowTextActive]}>
                      {item.val}
                    </Text>
                    {sortBy === item.key && <Check size={16} color="#007e6f" />}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* 2. Category Selection */}
            {activeFilterDropdown === "category" && (
              <ScrollView style={styles.dropdownScrollArea}>
                <Text style={styles.dropdownTitle}>Select Category</Text>
                <TouchableOpacity
                  style={styles.dropdownRow}
                  onPress={() => {
                    setSelectedParentId(null);
                    setActiveFilterDropdown("none");
                  }}
                >
                  <Text style={[styles.dropdownRowText, selectedParentId === null && styles.dropdownRowTextActive]}>
                    All Categories
                  </Text>
                  {selectedParentId === null && <Check size={16} color="#007e6f" />}
                </TouchableOpacity>
                
                {parentCategories.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.dropdownRow}
                    onPress={() => {
                      setSelectedParentId(c.id);
                      setActiveFilterDropdown("none");
                    }}
                  >
                    <Text style={[styles.dropdownRowText, selectedParentId === c.id && styles.dropdownRowTextActive]}>
                      {c.name}
                    </Text>
                    {selectedParentId === c.id && <Check size={16} color="#007e6f" />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* 3. Vendor / Store Selection */}
            {activeFilterDropdown === "store" && (
              <ScrollView style={styles.dropdownScrollArea}>
                <Text style={styles.dropdownTitle}>Select Merchant Outlet</Text>
                <TouchableOpacity
                  style={styles.dropdownRow}
                  onPress={() => {
                    setSelectedVendorId(null);
                    setActiveFilterDropdown("none");
                  }}
                >
                  <Text style={[styles.dropdownRowText, selectedVendorId === null && styles.dropdownRowTextActive]}>
                    All Merchant Stores
                  </Text>
                  {selectedVendorId === null && <Check size={16} color="#007e6f" />}
                </TouchableOpacity>

                {vendors.map((v) => (
                  <TouchableOpacity
                    key={v.id}
                    style={styles.dropdownRow}
                    onPress={() => {
                      setSelectedVendorId(v.id);
                      setActiveFilterDropdown("none");
                    }}
                  >
                    <Text style={[styles.dropdownRowText, selectedVendorId === v.id && styles.dropdownRowTextActive]}>
                      {v.storeName}
                    </Text>
                    {selectedVendorId === v.id && <Check size={16} color="#007e6f" />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* 4. Advanced Filters Panel */}
            {activeFilterDropdown === "filters" && (
              <ScrollView style={styles.dropdownScrollArea} keyboardShouldPersistTaps="handled">
                <Text style={styles.dropdownTitle}>Advanced Filters</Text>

                {/* Price Range */}
                <Text style={styles.filterSectionSubTitle}>Price Range (₹)</Text>
                <View style={styles.priceInputsRow}>
                  <TextInput
                    style={styles.priceFilterInput}
                    placeholder="Min"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={minPrice}
                    onChangeText={setMinPrice}
                  />
                  <Text style={styles.priceSeparator}>to</Text>
                  <TextInput
                    style={styles.priceFilterInput}
                    placeholder="Max"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={maxPrice}
                    onChangeText={setMaxPrice}
                  />
                </View>

                {/* Brand Selection */}
                {uniqueBrands.length > 0 && (
                  <View>
                    <Text style={styles.filterSectionSubTitle}>Select Brand</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.brandsScrollContainer}>
                      <TouchableOpacity
                        style={[styles.brandPill, selectedBrand === "" && styles.brandPillActive]}
                        onPress={() => setSelectedBrand("")}
                      >
                        <Text style={[styles.brandPillText, selectedBrand === "" && styles.brandPillTextActive]}>All Brands</Text>
                      </TouchableOpacity>
                      {uniqueBrands.map((brand) => (
                        <TouchableOpacity
                          key={brand}
                          style={[styles.brandPill, selectedBrand === brand && styles.brandPillActive]}
                          onPress={() => setSelectedBrand(brand)}
                        >
                          <Text style={[styles.brandPillText, selectedBrand === brand && styles.brandPillTextActive]}>{brand}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Rating Filter */}
                <Text style={styles.filterSectionSubTitle}>Customer Ratings</Text>
                <View style={styles.ratingsFilterRow}>
                  {[0, 3, 4, 4.5].map((rating) => {
                    const label = rating === 0 ? "All" : `${rating}★ & Up`;
                    const isActive = minRating === rating;
                    return (
                      <TouchableOpacity
                        key={rating}
                        style={[styles.ratingFilterBtn, isActive && styles.ratingFilterBtnActive]}
                        onPress={() => setMinRating(rating)}
                      >
                        <Text style={[styles.ratingFilterText, isActive && styles.ratingFilterTextActive]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Apply Button */}
                <TouchableOpacity
                  style={styles.applyFilterBtn}
                  onPress={() => setActiveFilterDropdown("none")}
                >
                  <Text style={styles.applyFilterBtnText}>Apply Filters</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

          </View>
        </View>
      )}

      {/* Grid of Results */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.resultsScrollContainer}>
        {processedProducts.length > 0 ? (
          <View style={styles.productsGrid}>
            {processedProducts.map((p) => {
              const cartMatch = cart.find(item => item.productId === p.id);
              const discountPct = p.comparePrice
                ? Math.round(((parseFloat(p.comparePrice) - parseFloat(p.price)) / parseFloat(p.comparePrice)) * 100)
                : 0;

              return (
                <TouchableOpacity
                  key={p.id}
                  style={styles.productCard}
                  onPress={() => navigation.navigate("ProductDetail", { product: p })}
                  activeOpacity={0.95}
                >
                  <Image source={{ uri: p.images[0] }} style={styles.productImage as any} />
                  {discountPct > 0 && (
                    <View style={styles.discountTag}>
                      <Text style={styles.discountTagText}>{discountPct}% OFF</Text>
                    </View>
                  )}
                  {cartMatch && (
                    <View style={styles.imgCartBadge}>
                      <Text style={styles.imgCartBadgeText}>{cartMatch.quantity} in Bag</Text>
                    </View>
                  )}
                  <TouchableOpacity
                    style={styles.cardWishlistBtn}
                    onPress={() => {
                      const nextState = !isProductWishlisted(p.id);
                      toggleWishlist(p.id);
                      showCustomAlert(
                        nextState ? "Added to Wishlist" : "Removed from Wishlist",
                        nextState 
                          ? `${p.name} is now saved in your favorites.` 
                          : `${p.name} has been removed from your favorites.`,
                        nextState ? "success" : "info"
                      );
                    }}
                    activeOpacity={0.8}
                  >
                    <Heart 
                      size={14} 
                      color={isProductWishlisted(p.id) ? "#ef4444" : "#64748b"} 
                      fill={isProductWishlisted(p.id) ? "#ef4444" : "none"} 
                    />
                  </TouchableOpacity>
                  
                  <View style={styles.productDetails}>
                    <Text style={styles.brandText} numberOfLines={1}>
                      {p.brandName && p.brandName !== "None" ? p.brandName : "Organic"}
                    </Text>
                    <Text style={styles.nameText} numberOfLines={2}>{p.name}</Text>
                    <Text style={styles.merchantText} numberOfLines={1}>Store: {p.vendorName || "Merchant"}</Text>
                    
                    <View style={styles.cardFooter}>
                      <View>
                        <Text style={styles.priceVal}>₹{p.price}</Text>
                        {p.comparePrice && (
                          <Text style={styles.comparePriceVal}>₹{p.comparePrice}</Text>
                        )}
                      </View>

                      {/* Add Button */}
                      {cartMatch ? (
                        <View style={styles.qtyBox}>
                          <TouchableOpacity 
                            onPress={() => updateQuantity(p.id, "Default", -1)} 
                            style={styles.qtyBoxBtn}
                          >
                            <Text style={styles.qtyBoxBtnText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.qtyValText}>{cartMatch.quantity}</Text>
                          <TouchableOpacity 
                            onPress={() => updateQuantity(p.id, "Default", 1)} 
                            style={styles.qtyBoxBtn}
                          >
                            <Text style={styles.qtyBoxBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.addCardBtn}
                          onPress={() => addToCart(p, "Default", parseFloat(p.price))}
                        >
                          <Text style={styles.addCardBtnText}>ADD</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <SlidersHorizontal size={40} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No matching items found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your filter tags or search text.</Text>
          </View>
        )}
      </ScrollView>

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
    backgroundColor: "#ffffff"
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  loadingText: {
    fontSize: 12.5,
    color: "#64748b",
    marginTop: 8,
    fontWeight: "600"
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  backBtn: {
    padding: 6,
    marginRight: 8
  },
  headerInfo: {
    flex: 1
  },
  headerTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  headerSubtitle: {
    fontSize: 10.5,
    color: "#64748b",
    fontWeight: "500",
    marginTop: 1
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 6,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 6,
    backgroundColor: "#fef2f2"
  },
  resetBtnText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#dc2626"
  },
  filtersBar: {
    paddingVertical: 10,
    backgroundColor: "#f8fafc",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  filtersBarScroll: {
    paddingHorizontal: 12,
    gap: 8
  },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4
  },
  filterPillActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdf4"
  },
  filterPillText: {
    fontSize: 11.5,
    color: "#475569",
    fontWeight: "600"
  },
  filterPillTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  dropdownOverlay: {
    position: "absolute",
    top: 112,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15,23,42,0.4)",
    zIndex: 99
  },
  dropdownCard: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5
  },
  dropdownContent: {
    gap: 4
  },
  dropdownScrollArea: {
    maxHeight: 250
  },
  dropdownTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 8
  },
  filterSectionSubTitle: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#1e293b",
    textTransform: "uppercase",
    marginTop: 14,
    marginBottom: 8
  },
  priceInputsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10
  },
  priceFilterInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    height: 38,
    paddingHorizontal: 12,
    fontSize: 12,
    color: "#334155",
    backgroundColor: "#f8fafc",
    fontWeight: "600"
  },
  priceSeparator: {
    paddingHorizontal: 10,
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600"
  },
  brandsScrollContainer: {
    paddingVertical: 4,
    gap: 8
  },
  brandPill: {
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginRight: 6
  },
  brandPillActive: {
    backgroundColor: "#f0fdf4",
    borderColor: "#007e6f"
  },
  brandPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569"
  },
  brandPillTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  ratingsFilterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16
  },
  ratingFilterBtn: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  ratingFilterBtnActive: {
    backgroundColor: "#f0fdf4",
    borderColor: "#007e6f"
  },
  ratingFilterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569"
  },
  ratingFilterTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  applyFilterBtn: {
    backgroundColor: "#007e6f",
    borderRadius: 10,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
    marginBottom: 10
  },
  applyFilterBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800"
  },
  dropdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  dropdownRowText: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "600"
  },
  dropdownRowTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  resultsScrollContainer: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingBottom: 40
  },
  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12
  },
  productCard: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
    marginBottom: 4,
    position: "relative"
  },
  productImage: {
    width: "100%",
    height: 120,
    resizeMode: "cover"
  },
  discountTag: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "#ef4444",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 2
  },
  discountTagText: {
    color: "#fff",
    fontSize: 8.5,
    fontWeight: "900"
  },
  productDetails: {
    padding: 10
  },
  brandText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase"
  },
  nameText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 2,
    height: 32,
    lineHeight: 16
  },
  merchantText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#007e6f",
    marginTop: 2
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10
  },
  priceVal: {
    fontSize: 13.5,
    fontWeight: "900",
    color: "#1e293b"
  },
  comparePriceVal: {
    fontSize: 9.5,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    fontWeight: "500",
    marginTop: 1
  },
  qtyBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 6,
    height: 28,
    width: 65,
    overflow: "hidden"
  },
  qtyBoxBtn: {
    flex: 1,
    height: "100%",
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center"
  },
  qtyBoxBtnText: {
    color: "#007e6f",
    fontSize: 13,
    fontWeight: "800"
  },
  qtyValText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#dc2626"
  },
  addCardBtn: {
    height: 28,
    width: 60,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center"
  },
  addCardBtnText: {
    color: "#007e6f",
    fontSize: 10.5,
    fontWeight: "800"
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 120,
    gap: 8
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  emptySubtitle: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
    textAlign: "center"
  },
  imgCartBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "#e11d48",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 5,
  },
  cardWishlistBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2
  },
  imgCartBadgeText: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "900",
  }
});
