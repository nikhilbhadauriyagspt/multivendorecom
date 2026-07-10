import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Alert,
  Share
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiRequest, BASE_URL } from "../api";
import { useApp } from "../context/AppContext";
import { Product } from "../types";
import CustomAlert from "../components/CustomAlert";
import * as ImagePicker from "expo-image-picker";
import { ArrowLeft, Star, ShoppingBag, Send, Camera, Image as ImageIcon, X, Heart, Share2, Store } from "lucide-react-native";

const { width } = Dimensions.get("window");

const MOCK_REVIEW_IMAGES = [
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&q=80",
  "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=500&q=80",
  "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&q=80",
  "https://images.unsplash.com/photo-1568254183919-78a4f43a2877?w=500&q=80"
];

export default function ProductDetailScreen({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { product } = route.params;
  const { user, cart, addToCart, updateQuantity, toggleWishlist, isProductWishlisted } = useApp();

  const handleShareProduct = async () => {
    try {
      const shareText = `
🍽️ Gourmet Hub: Check out this premium product!
📦 ${product.name}
💰 Price: ₹${product.price}
🏪 Vendor: ${product.vendorName || "Gourmet Foods"}
👉 Order it now on the Gourmet Hub App!
      `.trim();
      await Share.share({
        message: shareText,
        title: product.name
      });
    } catch (err: any) {
      console.error("Failed to share product:", err);
    }
  };

  const [reviews, setReviews] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  // Active Tab matching Web Client (details, specs, reviews)
  const [activeTab, setActiveTab] = useState<"details" | "specs" | "reviews">("details");

  // Review Form States
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState("");
  const [userImageUrl, setUserImageUrl] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Dynamic variants states
  const [selectedVariant, setSelectedVariant] = useState<any>(null);

  const isWishlisted = isProductWishlisted(product.id);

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

  const cartItemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  // Fetch reviews & related products
  useEffect(() => {
    async function loadDetailData() {
      try {
        const [reviewsData, productsData] = await Promise.all([
          apiRequest(`/api/reviews?productId=${product.id}`),
          apiRequest("/api/products")
        ]);
        setReviews(reviewsData || []);
        setAllProducts(productsData || []);
      } catch (err) {
        console.error("Failed to load details resources:", err);
      } finally {
        setLoadingReviews(false);
      }
    }
    loadDetailData();
  }, [product.id]);

  const relatedProducts = useMemo(() => {
    return allProducts
      .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 5);
  }, [allProducts, product.categoryId, product.id]);

  // Parse specifications/attributes matching web client list builder
  const parsedAttributesList = useMemo(() => {
    const list: { label: string; value: string }[] = [];
    if (product.attributes) {
      try {
        const specs = JSON.parse(product.attributes);
        Object.keys(specs).forEach((k) => {
          if (specs[k]) {
            list.push({ label: k, value: specs[k] });
          }
        });
      } catch (e) {}
    }
    return list;
  }, [product.attributes]);

  // Parse size/price variants
  const parsedVariants = useMemo(() => {
    if (!product.variants) return [];
    try {
      const parsed = JSON.parse(product.variants);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
    return [];
  }, [product.variants]);

  // Auto select first variant size on load matching web page state
  useEffect(() => {
    if (parsedVariants.length > 0) {
      setSelectedVariant(parsedVariants[0]);
    }
  }, [parsedVariants]);

  // Determine displayed pricing based on active variant selection
  const activePrice = useMemo(() => {
    if (selectedVariant) {
      return selectedVariant.price;
    }
    return product.price;
  }, [selectedVariant, product.price]);

  const variantLabel = useMemo(() => {
    if (selectedVariant) {
      return selectedVariant.size || selectedVariant.weight || selectedVariant.name || "Default";
    }
    return "Default";
  }, [selectedVariant]);

  // Cart bag match keying on product AND active variant size
  const cartMatch = useMemo(() => {
    return cart.find(
      (item) => item.productId === product.id && item.variantSize === variantLabel
    );
  }, [cart, product.id, variantLabel]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const [uploadingImage, setUploadingImage] = useState(false);

  const handlePickAndUploadPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showCustomAlert("Permission Denied", "Please grant library access permission to upload images.", "error");
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      setUploadingImage(true);
      const pickedUri = result.assets[0].uri;

      const formData = new FormData();
      const filename = pickedUri.split("/").pop() || "upload.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image/jpeg`;

      formData.append("file", {
        uri: pickedUri,
        name: filename,
        type
      } as any);

      const response = await fetch(`${BASE_URL}/api/upload`, {
        method: "POST",
        body: formData,
        headers: {
          "Accept": "application/json"
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }
      setUserImageUrl(data.url);
      showCustomAlert("Photo Attached", "Your photo has been uploaded and attached successfully!", "success");
    } catch (err: any) {
      showCustomAlert("Upload Failed", err.message || "Failed to upload image from local gallery.", "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!user?.id) {
      showCustomAlert("Login Required", "Please log in first to post reviews.", "info");
      return;
    }
    if (userComment.trim().length < 3) {
      showCustomAlert("Comment Required", "Please write a descriptive review comment.", "error");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await apiRequest("/api/reviews", "POST", {
        productId: product.id,
        customerId: user.id,
        rating: userRating,
        comment: userComment.trim(),
        imageUrl: userImageUrl.trim() || null
      });

      if (res.error) {
        showCustomAlert("Error", res.error, "error");
      } else {
        showCustomAlert("Thank You!", "Your product review has been submitted successfully.", "success");
        setUserComment("");
        setUserImageUrl("");
        // Reload reviews list
        const updated = await apiRequest(`/api/reviews?productId=${product.id}`);
        setReviews(updated || []);
      }
    } catch (err: any) {
      showCustomAlert("Error", err.message || "Failed to post review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const discountPercent = product.comparePrice
    ? Math.round(((parseFloat(product.comparePrice) - parseFloat(product.price)) / parseFloat(product.comparePrice)) * 100)
    : 0;

  return (
    <View style={styles.mainLayout}>
      {/* Absolute Back Header */}
      <View style={[styles.floatingHeader, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity 
          style={styles.backCircleBtn}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={22} color="#1e293b" />
        </TouchableOpacity>
        
        <View style={styles.headerRightRow}>
          <TouchableOpacity 
            style={[styles.backCircleBtn, { marginRight: 8 }]}
            onPress={handleShareProduct}
          >
            <Share2 size={20} color="#1e293b" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.backCircleBtn, { marginRight: 8 }]}
            onPress={() => {
              const nextState = !isWishlisted;
              toggleWishlist(product.id);
              showCustomAlert(
                nextState ? "Added to Wishlist" : "Removed from Wishlist",
                nextState 
                  ? `${product.name} is now saved in your favorites.` 
                  : `${product.name} has been removed from your favorites.`,
                nextState ? "success" : "info"
              );
            }}
          >
            <Heart size={20} color={isWishlisted ? "#ef4444" : "#1e293b"} fill={isWishlisted ? "#ef4444" : "none"} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.backCircleBtn}
            onPress={() => navigation.navigate("Cart")}
          >
            <ShoppingBag size={20} color="#1e293b" />
            {cartItemCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartItemCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* Product image */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: product.images[0] }} style={styles.productImage as any} />
        </View>

        {/* Product Details Section */}
        <View style={styles.detailsCard}>
          <View style={styles.badgeRow}>
            <Text style={styles.productBrand}>
              {product.brandName && product.brandName !== "None" ? product.brandName : "Gourmet Selection"}
            </Text>
            {product.offerText && (
              <View style={styles.offerBadge}>
                <Text style={styles.offerBadgeText}>{product.offerText}</Text>
              </View>
            )}
          </View>
          
          <Text style={styles.productTitle}>{product.name}</Text>
          
          <View style={styles.ratingSummaryRow}>
            <View style={styles.ratingPill}>
              <Star size={12} color="#fff" fill="#fff" />
              <Text style={styles.ratingPillText}>{reviews.length > 0 ? averageRating : "N/A"}</Text>
            </View>
            <Text style={styles.reviewsCountText}>
              {reviews.length} Customer Review{reviews.length !== 1 ? "s" : ""}
            </Text>
          </View>

          {/* Pricing Row */}
          <View style={styles.priceSection}>
            <View style={styles.priceRow}>
              <Text style={styles.priceText}>₹{activePrice}</Text>
              {product.comparePrice && (
                <>
                  <Text style={styles.comparePriceText}>₹{product.comparePrice}</Text>
                  <View style={styles.discountBadge}>
                    <Text style={styles.discountBadgeText}>{discountPercent}% OFF</Text>
                  </View>
                </>
              )}
            </View>
            <Text style={styles.taxLabel}>inclusive of all taxes</Text>
          </View>

          {/* Dynamic Variant Selector (Weight / Pack size option) */}
          {parsedVariants.length > 0 && (
            <View style={styles.variantsWrapper}>
              <Text style={styles.variantsLabel}>Available Sizing Options / Weights:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.variantsScroll}>
                {parsedVariants.map((v: any, index: number) => {
                  const isSelected = selectedVariant && (selectedVariant.size === v.size || selectedVariant.weight === v.weight);
                  const label = v.size || v.weight || `Variant ${index + 1}`;
                  return (
                    <TouchableOpacity
                      key={index}
                      style={[styles.variantCard, isSelected && styles.variantCardActive]}
                      onPress={() => setSelectedVariant(v)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.variantCardText, isSelected && styles.variantCardTextActive]}>
                        {label}
                      </Text>
                      <Text style={[styles.variantCardPrice, isSelected && styles.variantCardPriceActive]}>
                        ₹{v.price}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Cart Add / Buy Now / Quantity Selector */}
          <View style={styles.addToCartRow}>
            {cartMatch ? (
              <View style={styles.actionRowContainer}>
                <View style={styles.qtySelector}>
                  <TouchableOpacity 
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(product.id, variantLabel, -1)}
                  >
                    <Text style={styles.qtyBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyValText}>{cartMatch.quantity}</Text>
                  <TouchableOpacity 
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(product.id, variantLabel, 1)}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity
                  style={styles.buyNowButton}
                  onPress={() => navigation.navigate("Checkout")}
                >
                  <Text style={styles.buyNowText}>Buy Now</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.actionRowContainer}>
                <TouchableOpacity
                  style={styles.addToCartButtonSide}
                  onPress={() => addToCart(product, variantLabel, parseFloat(activePrice))}
                >
                  <ShoppingBag size={16} color="#007e6f" style={{ marginRight: 6 }} />
                  <Text style={styles.addToCartTextSide}>Add to Bag</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.buyNowButton}
                  onPress={() => {
                    addToCart(product, variantLabel, parseFloat(activePrice));
                    navigation.navigate("Checkout");
                  }}
                >
                  <Text style={styles.buyNowText}>Buy Now</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* ========================================================== */}
        {/* PREMIUM TAB SELECTOR BAR (details, specs, reviews)         */}
        {/* ========================================================== */}
        <View style={styles.tabsHeaderContainer}>
          {(["details", "specs", "reviews"] as const).map((tab) => {
            const label = tab === "details" ? "Description" : tab === "specs" ? "Specifications" : "Reviews";
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabHeaderItem, isActive && styles.tabHeaderItemActive]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabHeaderItemText, isActive && styles.tabHeaderItemTextActive]}>
                  {label} {tab === "reviews" ? `(${reviews.length})` : ""}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tab 1: Description Content */}
        {activeTab === "details" && (
          <View style={styles.tabContentContainer}>
            <Text style={styles.descriptionText}>
              {product.description || "No description text details provided for this catalog listing. Detailed usage highlights are available on brand guides."}
            </Text>
            
            <View style={styles.badgesGrid}>
              <View style={styles.badgeTagItem}>
                <Text style={styles.badgeTagItemText}>✓ Secure Payment Verified</Text>
              </View>
              <View style={styles.badgeTagItem}>
                <Text style={styles.badgeTagItemText}>⚡ Super Fast Store Delivery</Text>
              </View>
            </View>

            <View style={styles.vendorDivider} />
            
            {/* Sold By Premium Vendor Card */}
            <View style={styles.vendorInfoCard}>
              <View style={styles.vendorCardHeader}>
                <View style={styles.vendorIconCircle}>
                  <Store size={18} color="#007e6f" />
                </View>
                <View style={styles.vendorHeaderInfo}>
                  <Text style={styles.vendorCardLabel}>Sold by</Text>
                  <Text style={styles.vendorCardName}>{product.vendorName || "Certified Merchant Store"}</Text>
                </View>
                <View style={styles.vendorRatingBadge}>
                  <Star size={11} color="#f59e0b" fill="#f59e0b" style={{ marginRight: 2 }} />
                  <Text style={styles.vendorRatingText}>4.8</Text>
                </View>
              </View>
              
              <Text style={styles.vendorCardDesc}>
                Premium partner outlet verified for safety, quality standards, and lightning-fast logistics.
              </Text>
              
              {product.vendorId && (
                <TouchableOpacity 
                  style={styles.vendorCatalogBtn}
                  onPress={() => navigation.navigate("FilterResults", { vendorId: product.vendorId })}
                  activeOpacity={0.8}
                >
                  <Text style={styles.vendorCatalogBtnText}>View Merchant Catalog</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Tab 2: Specifications Table (Attributes) */}
        {activeTab === "specs" && (
          <View style={styles.tabContentContainer}>
            {parsedAttributesList.length > 0 ? (
              <View style={styles.attributesTable}>
                {parsedAttributesList.map((attr, idx) => (
                  <View key={idx} style={[styles.attributeRow, idx % 2 === 0 ? { backgroundColor: "#f8fafc" } : { backgroundColor: "#fff" }]}>
                    <Text style={styles.attributeKey}>{attr.label.replace(/([A-Z])/g, ' $1').trim()}</Text>
                    <Text style={styles.attributeVal}>{attr.value}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyTabWrapper}>
                <Text style={styles.emptyTabText}>No specifications set for this listing.</Text>
              </View>
            )}
          </View>
        )}

        {/* Tab 3: Ratings & Reviews Form and List */}
        {activeTab === "reviews" && (
          <View style={styles.tabContentContainer}>
            {/* Write review form */}
            {user?.id && (
              <View style={styles.writeReviewBox}>
                <Text style={styles.writeReviewTitle}>Rate & Review Product</Text>
                
                {/* Star Picker */}
                <View style={styles.starPickerRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity 
                      key={star} 
                      onPress={() => setUserRating(star)}
                      style={{ marginRight: 8 }}
                      activeOpacity={0.8}
                    >
                      <Star 
                        size={28} 
                        color={star <= userRating ? "#eab308" : "#cbd5e1"} 
                        fill={star <= userRating ? "#eab308" : "transparent"} 
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Comment input */}
                <TextInput
                  style={styles.reviewCommentInput}
                  placeholder="Tell us what you liked or disliked about this product..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  numberOfLines={3}
                  value={userComment}
                  onChangeText={setUserComment}
                />

                {/* Image URLs upload simulator */}
                <View style={styles.imageUploadRow}>
                  <View style={styles.urlInputWrapper}>
                    <ImageIcon size={16} color="#64748b" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.imageUrlInput}
                      placeholder="Paste Image URL (Optional)"
                      placeholderTextColor="#cbd5e1"
                      value={userImageUrl}
                      onChangeText={setUserImageUrl}
                    />
                  </View>
                  <TouchableOpacity 
                    style={styles.simulatePhotoBtn}
                    onPress={handlePickAndUploadPhoto}
                    disabled={uploadingImage}
                    activeOpacity={0.8}
                  >
                    {uploadingImage ? (
                      <ActivityIndicator size="small" color="#007e6f" style={{ marginRight: 6 }} />
                    ) : (
                      <Camera size={14} color="#007e6f" />
                    )}
                    <Text style={styles.simulatePhotoText}>
                      {uploadingImage ? "Uploading..." : "+ Add Photo"}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Photo attached preview */}
                {userImageUrl.trim().length > 0 && (
                  <View style={styles.attachedPreviewContainer}>
                    <Image source={{ uri: userImageUrl }} style={styles.attachedPreviewImg as any} />
                    <TouchableOpacity 
                      style={styles.removeAttachedBtn}
                      onPress={() => setUserImageUrl("")}
                      activeOpacity={0.8}
                    >
                      <X size={12} color="#fff" />
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity 
                  style={styles.submitReviewBtn}
                  onPress={handleSubmitReview}
                  disabled={submittingReview}
                  activeOpacity={0.8}
                >
                  {submittingReview ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.submitReviewBtnText}>Submit Rating</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* List feedback items */}
            <Text style={styles.reviewsHeadingText}>Customer Comments & Ratings</Text>
            {reviews.length > 0 ? (
              reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeaderRow}>
                    <View>
                      <Text style={styles.reviewerName}>{rev.customer?.name || "Verified Customer"}</Text>
                      <View style={styles.reviewStarsRow}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star 
                            key={star} 
                            size={12} 
                            color={star <= rev.rating ? "#eab308" : "#e2e8f0"} 
                            fill={star <= rev.rating ? "#eab308" : "transparent"} 
                            style={{ marginRight: 2 }}
                          />
                        ))}
                      </View>
                    </View>
                    <Text style={styles.reviewDateText}>
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </Text>
                  </View>

                  {rev.comment && <Text style={styles.reviewCommentText}>{rev.comment}</Text>}
                  
                  {rev.imageUrl && (
                    <Image source={{ uri: rev.imageUrl }} style={styles.reviewAttachedImage as any} />
                  )}
                </View>
              ))
            ) : (
              <View style={styles.emptyTabWrapper}>
                <Text style={styles.emptyTabText}>No reviews posted yet. Be the first to review!</Text>
              </View>
            )}
          </View>
        )}

        {/* Related Products Horizontal List */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedSectionContainer}>
            <Text style={styles.relatedSectionTitle}>Related Products to Explore</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedScroll}>
              {relatedProducts.map((p) => (
                <TouchableOpacity 
                  key={p.id} 
                  style={styles.relatedCard}
                  onPress={() => navigation.push("ProductDetail", { product: p })}
                >
                  <Image source={{ uri: p.images[0] }} style={styles.relatedImage as any} />
                  <Text style={styles.relatedName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.relatedPrice}>₹{p.price}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

      </ScrollView>

      {/* 9. Floating Cart Summary Bar */}
      {cartItemCount > 0 && (
        <TouchableOpacity 
          style={styles.floatingCartBanner}
          onPress={() => navigation.navigate("Cart")}
          activeOpacity={0.95}
        >
          <View style={styles.floatingCartLeft}>
            <ShoppingBag size={18} color="#fff" />
            <Text style={styles.floatingCartText}>
              {cartItemCount} Item{cartItemCount !== 1 ? "s" : ""} | ₹{cartTotal}
            </Text>
          </View>
          <Text style={styles.floatingCartBtnText}>View Cart ➔</Text>
        </TouchableOpacity>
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
  mainLayout: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  floatingHeader: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "transparent"
  },
  backCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  imageContainer: {
    width,
    height: 280,
    backgroundColor: "#f8fafc"
  },
  productImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover"
  },
  detailsCard: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 6,
    borderBottomColor: "#f1f5f9"
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  productBrand: {
    fontSize: 11,
    fontWeight: "800",
    color: "#007e6f",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  offerBadge: {
    backgroundColor: "#fff7ed",
    borderWidth: 1,
    borderColor: "#ffedd5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  offerBadgeText: {
    color: "#d97706",
    fontSize: 10,
    fontWeight: "800"
  },
  productTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginTop: 6
  },
  ratingSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#22c55e",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 8
  },
  ratingPillText: {
    color: "#fff",
    fontSize: 10.5,
    fontWeight: "800",
    marginLeft: 3
  },
  reviewsCountText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "600"
  },
  priceSection: {
    marginTop: 18
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  priceText: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0f172a"
  },
  comparePriceText: {
    fontSize: 14,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    fontWeight: "500",
    marginLeft: 8
  },
  discountBadge: {
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 10
  },
  discountBadgeText: {
    color: "#16a34a",
    fontSize: 10,
    fontWeight: "800"
  },
  taxLabel: {
    fontSize: 10.5,
    color: "#94a3b8",
    fontWeight: "500",
    marginTop: 3
  },
  variantsWrapper: {
    marginTop: 20
  },
  variantsLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginBottom: 8
  },
  variantsScroll: {
    gap: 8,
    paddingVertical: 2
  },
  variantCard: {
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
    backgroundColor: "#f8fafc",
    minWidth: 95
  },
  variantCardActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdf4"
  },
  variantCardText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748b"
  },
  variantCardTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  variantCardPrice: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
    marginTop: 2
  },
  variantCardPriceActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  addToCartRow: {
    marginTop: 20
  },
  addToCartButton: {
    height: 48,
    backgroundColor: "#007e6f",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  addToCartText: {
    color: "#fff",
    fontSize: 14.5,
    fontWeight: "800"
  },
  qtySelector: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#007e6f",
    borderRadius: 10,
    height: 48,
    width: "40%",
    overflow: "hidden"
  },
  headerRightRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  cartBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#ef4444",
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10
  },
  cartBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "bold"
  },
  actionRowContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%"
  },
  addToCartButtonSide: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#007e6f",
    borderRadius: 10,
    height: 48,
    backgroundColor: "#ffffff",
    marginRight: 10
  },
  addToCartTextSide: {
    color: "#007e6f",
    fontSize: 14,
    fontWeight: "800"
  },
  buyNowButton: {
    flex: 1.2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    height: 48,
    backgroundColor: "#007e6f"
  },
  buyNowText: {
    color: "#ffffff",
    fontSize: 14.5,
    fontWeight: "800"
  },
  floatingCartBanner: {
    position: "absolute",
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: "#007e6f",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    shadowColor: "#007e6f",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 999
  },
  floatingCartLeft: {
    flexDirection: "row",
    alignItems: "center"
  },
  floatingCartText: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 10,
    fontSize: 14
  },
  floatingCartBtnText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14
  },
  qtyBtn: {
    flex: 1,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
    height: "100%"
  },
  qtyBtnText: {
    color: "#007e6f",
    fontSize: 18,
    fontWeight: "800"
  },
  qtyValText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#007e6f",
    paddingHorizontal: 20
  },
  tabsHeaderContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    backgroundColor: "#fff"
  },
  tabHeaderItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 2.5,
    borderBottomColor: "transparent"
  },
  tabHeaderItemActive: {
    borderBottomColor: "#007e6f"
  },
  tabHeaderItemText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#64748b"
  },
  tabHeaderItemTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  tabContentContainer: {
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 6,
    borderBottomColor: "#f1f5f9"
  },
  descriptionText: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 19,
    fontWeight: "500"
  },
  badgesGrid: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16
  },
  badgeTagItem: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 10,
    borderRadius: 8,
    alignItems: "center"
  },
  badgeTagItemText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569"
  },
  vendorDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 14
  },
  soldByText: {
    fontSize: 11.5,
    color: "#64748b",
    fontWeight: "600"
  },
  vendorInfoCard: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    marginTop: 6
  },
  vendorCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  vendorIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10
  },
  vendorHeaderInfo: {
    flex: 1
  },
  vendorCardLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94a3b8",
    textTransform: "uppercase"
  },
  vendorCardName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f172a"
  },
  vendorRatingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fffdf5",
    borderWidth: 1,
    borderColor: "#fef08a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8
  },
  vendorRatingText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#ca8a04"
  },
  vendorCardDesc: {
    fontSize: 11.5,
    color: "#64748b",
    lineHeight: 17,
    marginBottom: 12
  },
  vendorCatalogBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#007e6f",
    height: 38,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  vendorCatalogBtnText: {
    color: "#007e6f",
    fontSize: 12,
    fontWeight: "800"
  },
  attributesTable: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    overflow: "hidden"
  },
  attributeRow: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0/50"
  },
  attributeKey: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  attributeVal: {
    flex: 2,
    fontSize: 12.5,
    color: "#1e293b",
    fontWeight: "700"
  },
  emptyTabWrapper: {
    alignItems: "center",
    paddingVertical: 30
  },
  emptyTabText: {
    fontSize: 12.5,
    color: "#94a3b8",
    fontWeight: "500"
  },
  writeReviewBox: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    backgroundColor: "#f8fafc",
    marginBottom: 20
  },
  writeReviewTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 12
  },
  starPickerRow: {
    flexDirection: "row",
    marginBottom: 14
  },
  reviewCommentInput: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: "#0f172a",
    backgroundColor: "#fff",
    textAlignVertical: "top",
    marginBottom: 12
  },
  imageUploadRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    marginBottom: 12
  },
  urlInputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    backgroundColor: "#fff"
  },
  imageUrlInput: {
    flex: 1,
    fontSize: 11.5,
    color: "#0f172a",
    height: "100%"
  },
  simulatePhotoBtn: {
    height: 38,
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    backgroundColor: "#fff",
    gap: 4
  },
  simulatePhotoText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#007e6f"
  },
  attachedPreviewContainer: {
    position: "relative",
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1"
  },
  attachedPreviewImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover"
  },
  removeAttachedBtn: {
    position: "absolute",
    top: 2,
    right: 2,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  submitReviewBtn: {
    backgroundColor: "#007e6f",
    borderRadius: 8,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  submitReviewBtnText: {
    color: "#fff",
    fontSize: 12.5,
    fontWeight: "800"
  },
  reviewsHeadingText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 10
  },
  reviewCard: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  reviewHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start"
  },
  reviewerName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1e293b"
  },
  reviewStarsRow: {
    flexDirection: "row",
    marginTop: 2
  },
  reviewDateText: {
    fontSize: 10.5,
    color: "#94a3b8",
    fontWeight: "500"
  },
  reviewCommentText: {
    fontSize: 12.5,
    color: "#475569",
    marginTop: 6,
    lineHeight: 16,
    fontWeight: "500"
  },
  reviewAttachedImage: {
    width: 120,
    height: 90,
    borderRadius: 8,
    marginTop: 10,
    resizeMode: "cover",
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  relatedSectionContainer: {
    paddingHorizontal: 16,
    paddingVertical: 18
  },
  relatedSectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 12
  },
  relatedScroll: {
    gap: 12,
    paddingVertical: 4
  },
  relatedCard: {
    width: 110,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    paddingBottom: 6
  },
  relatedImage: {
    width: "100%",
    height: 80,
    resizeMode: "cover"
  },
  relatedName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 4,
    paddingHorizontal: 6
  },
  relatedPrice: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#0f172a",
    marginTop: 2,
    paddingHorizontal: 6
  }
});
