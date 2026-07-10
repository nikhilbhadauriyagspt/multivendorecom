import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  Modal,
  TouchableWithoutFeedback,
  TextInput,
  Alert,
  Animated,
  Easing,
  RefreshControl
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import CustomAlert from "../components/CustomAlert";
import { Category, Product } from "../types";
import { 
  Search, 
  ShoppingBag, 
  Flame, 
  Sparkles, 
  MapPin, 
  ChevronDown, 
  LogOut, 
  Home, 
  ClipboardList, 
  X, 
  Plus, 
  Mail, 
  Phone,
  Gift,
  PlusCircle,
  Store,
  Heart,
  User,
  Mic,
  Clock
} from "lucide-react-native";

const { width, height } = Dimensions.get("window");

const VOICE_PHRASES = [
  "spicy noodles",
  "fresh strawberries",
  "organic almond milk",
  "dark chocolate",
  "farm fresh eggs"
];

const FALLBACK_BANNERS = [
  {
    id: 1,
    title: "50% OFF",
    subtitle: "MID-WEEK GROCERY DEALS",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"
  },
  {
    id: 2,
    title: "Free Delivery",
    subtitle: "DIRECT FROM LOCAL MERCHANTS",
    image: "https://images.unsplash.com/photo-1506617564039-2f3b650b7010?w=800&q=80"
  },
  {
    id: 3,
    title: "Superfast Speed",
    subtitle: "TO YOUR DOORSTEP IN MINUTES",
    image: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=800&q=80"
  }
];

const CATEGORY_ICONS: { [key: string]: string } = {
  "fruits-vegetables": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200",
  "dairy-bakery": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=200",
  "snacks-beverages": "https://images.unsplash.com/photo-1568254183919-78a4f43a2877?w=200",
  "meat-seafood": "https://images.unsplash.com/photo-1534177616072-ef7414494522?w=200",
  "bakery": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=200",
  "beverages": "https://images.unsplash.com/photo-1527960655-2674472fa145?w=200"
};

const VENDOR_IMAGES = [
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=300",
  "https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=300",
  "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=300",
  "https://images.unsplash.com/photo-1506617564039-2f3b650b7010?w=300"
];

export default function HomeScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { user, setUser, cart, addToCart, updateQuantity, wishlist, toggleWishlist, isProductWishlisted } = useApp();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [dbBanners, setDbBanners] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [isMultiVendor, setIsMultiVendor] = useState(true);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const [catData, prodData, bannersData, vendorsData, settingsData] = await Promise.all([
        apiRequest("/api/categories"),
        apiRequest("/api/products"),
        apiRequest("/api/banners").catch(() => []),
        apiRequest("/api/vendors").catch(() => []),
        apiRequest("/api/settings").catch(() => null)
      ]);
      
      setCategories(catData || []);
      setProducts(prodData || []);
      setVendors(vendorsData || []);
      
      if (settingsData) {
        setIsMultiVendor(settingsData.isMultiVendor !== false);
      }

      if (Array.isArray(bannersData) && bannersData.length > 0) {
        setDbBanners(bannersData);
      }

      if (user?.id) {
        const addrData = await apiRequest(`/api/addresses?userId=${user.id}`).catch(() => []);
        if (Array.isArray(addrData) && addrData.length > 0) {
          setAddresses(addrData);
        }
      }
    } catch (err) {
      console.error("Failed to refresh home catalog:", err);
    } finally {
      setRefreshing(false);
    }
  };
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<number | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null);

  // Address picker states
  const [activeAddress, setActiveAddress] = useState<any>(null);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  
  // Profile side-drawer states
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // New Address Adding States
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddressTitle, setNewAddressTitle] = useState("Home");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [flatNumber, setFlatNumber] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [savingAddress, setSavingAddress] = useState(false);
  const [loadingPincode, setLoadingPincode] = useState(false);

  // Google Maps Search States inside HomeScreen Address modal
  const [mapQuery, setMapQuery] = useState("");
  const [mapSuggestions, setMapSuggestions] = useState<any[]>([]);
  const [mapLoading, setMapLoading] = useState(false);
  const isAutofilled = useRef(false);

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

  const handleGooglePlacesSearch = async (text: string) => {
    setMapQuery(text);
    if (text.trim().length < 3) {
      setMapSuggestions([]);
      return;
    }
    setMapLoading(true);
    try {
      const apiKey = "AIzaSyAWnFjD1hsIsyYB7nQs_fAUd2BVuziu0xE";
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(text)}&key=${apiKey}&components=country:in`
      );
      const data = await res.json();
      if (data.status === "OK") {
        setMapSuggestions(data.predictions || []);
      } else {
        setMapSuggestions([]);
      }
    } catch (err) {
      console.error("Google Autocomplete Error:", err);
    } finally {
      setMapLoading(false);
    }
  };

  const handleSelectPlace = async (placeId: string, description: string) => {
    setMapQuery(description);
    setMapSuggestions([]);
    isAutofilled.current = true;
    
    // Parse baseline directly from description first (guarantees instant UI fill!)
    const parts = description.split(",").map(p => p.trim());
    
    let baselinePin = "";
    let baselineCity = "";
    let baselineLocality = "";

    const pinMatch = description.match(/\b\d{6}\b/);
    if (pinMatch) {
      baselinePin = pinMatch[0];
    }

    if (parts.length >= 3) {
      baselineCity = parts[parts.length - 3];
      if (baselineCity === "India" || baselineCity.match(/\b\d{6}\b/)) {
        baselineCity = parts[parts.length - 4] || "";
      }
      
      const cityIndex = parts.indexOf(baselineCity);
      if (cityIndex > 0) {
        baselineLocality = parts.slice(0, cityIndex).join(", ");
      } else {
        baselineLocality = parts.slice(0, parts.length - 2).join(", ");
      }
    } else if (parts.length === 2) {
      baselineCity = parts[1];
      baselineLocality = parts[0];
    } else {
      baselineCity = description;
      baselineLocality = description;
    }

    baselineCity = baselineCity.replace(/\b\d{6}\b/g, "").replace(/Delhi/g, "New Delhi").trim();
    if (!baselineCity || baselineCity.toLowerCase() === "india") {
      baselineCity = "Delhi";
    }

    setPincode(baselinePin);
    setCity(baselineCity);
    setStreetAddress(baselineLocality);

    setMapLoading(true);
    try {
      const apiKey = "AIzaSyAWnFjD1hsIsyYB7nQs_fAUd2BVuziu0xE";
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=address_components&key=${apiKey}`
      );
      const data = await res.json();
      
      if (data.status === "OK" && data.result) {
        const comps = data.result.address_components;
        let apiPin = "";
        let apiCity = "";
        let apiSubLoc = "";
        let apiRoute = "";
        let apiNeighborhood = "";

        for (const c of comps) {
          if (c.types.includes("postal_code")) {
            apiPin = c.long_name;
          }
          if (c.types.includes("locality")) {
            apiCity = c.long_name;
          } else if (!apiCity && (c.types.includes("administrative_area_level_2") || c.types.includes("administrative_area_level_3"))) {
            apiCity = c.long_name;
          }
          if (c.types.includes("sublocality") || c.types.includes("sublocality_level_1")) {
            apiSubLoc = c.long_name;
          }
          if (c.types.includes("route")) {
            apiRoute = c.long_name;
          }
          if (c.types.includes("neighborhood")) {
            apiNeighborhood = c.long_name;
          }
        }

        if (apiPin) setPincode(apiPin);
        if (apiCity) setCity(apiCity.replace(/Delhi/g, "New Delhi"));
        
        let apiLocality = [apiNeighborhood, apiSubLoc, apiRoute].filter(Boolean).join(", ");
        if (apiLocality) {
          setStreetAddress(apiLocality);
        }
      }
    } catch (err) {
      console.error("Google Place Details Error:", err);
    } finally {
      setMapLoading(false);
    }
  };

  // Voice Search States
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<"Listening..." | "Recognizing..." | "Done">("Listening...");
  const [simulatedVoiceText, setSimulatedVoiceText] = useState("");

  // Voice Pulse Animations
  const voicePulseValue = useRef(new Animated.Value(1)).current;
  const voiceOpacityValue = useRef(new Animated.Value(0.6)).current;

  // Pulse animation loop when listening
  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;
    if (isListening) {
      voicePulseValue.setValue(1);
      voiceOpacityValue.setValue(0.6);
      
      anim = Animated.loop(
        Animated.parallel([
          Animated.timing(voicePulseValue, {
            toValue: 2.2,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(voiceOpacityValue, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      anim.start();
    } else {
      voicePulseValue.stopAnimation();
      voiceOpacityValue.stopAnimation();
    }
    return () => {
      if (anim) anim.stop();
    };
  }, [isListening]);

  // Voice Search simulation timer
  useEffect(() => {
    let t1: any, t2: any, t3: any;
    if (isListening) {
      setVoiceStatus("Listening...");
      setSimulatedVoiceText("");
      
      // Stage 1: Transition to Recognizing after 1.8s
      t1 = setTimeout(() => {
        setVoiceStatus((prevStatus) => {
          if (prevStatus !== "Listening...") return prevStatus;
          
          const randomPhrase = VOICE_PHRASES[Math.floor(Math.random() * VOICE_PHRASES.length)];
          setSimulatedVoiceText(randomPhrase);
          
          // Stage 2: Finish and search after 1.2s
          t2 = setTimeout(() => {
            setVoiceStatus((status) => {
              if (status !== "Recognizing...") return status;
              
              t3 = setTimeout(() => {
                setIsListening(false);
                navigation.navigate("FilterResults", { searchQuery: randomPhrase });
              }, 600);
              return "Done";
            });
          }, 1200);

          return "Recognizing...";
        });
      }, 1800);
    }
    
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isListening]);

  const startVoiceSearch = () => {
    setIsListening(true);
  };

  const handleSelectVoiceSuggestion = (phrase: string) => {
    setVoiceStatus("Done");
    setSimulatedVoiceText(phrase);
    setTimeout(() => {
      setIsListening(false);
      navigation.navigate("FilterResults", { searchQuery: phrase });
    }, 600);
  };

  // Debounced Pincode lookup for new address
  useEffect(() => {
    if (pincode.length === 6) {
      if (isAutofilled.current) {
        isAutofilled.current = false;
        return;
      }
      const fetchLocality = async () => {
        setLoadingPincode(true);
        setCity("Fetching City...");
        setStreetAddress("Fetching Locality...");
        try {
          const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
          const data = await response.json();
          if (data && data[0] && data[0].Status === "Success") {
            const postOffice = data[0].PostOffice[0];
            setCity(postOffice.District || postOffice.State);
            setStreetAddress(`${postOffice.Name}, ${postOffice.BranchType}`);
          } else {
            setCity("");
            setStreetAddress("");
          }
        } catch (e) {
          setCity("");
          setStreetAddress("");
        } finally {
          setLoadingPincode(false);
        }
      };
      fetchLocality();
    }
  }, [pincode]);

  // Handler to submit address
  const handleSaveNewAddress = async () => {
    if (!user?.id) {
      showCustomAlert("Authentication Required", "Please login first to save addresses.", "info");
      return;
    }
    if (!recipientName.trim() || !recipientPhone.trim() || !flatNumber.trim() || !streetAddress.trim() || !city.trim() || !pincode.trim()) {
      showCustomAlert("Required Fields", "Please fill in all address details including Flat / House No.", "error");
      return;
    }
    setSavingAddress(true);
    const combinedAddr = `${flatNumber.trim()} | ${streetAddress.trim()}${landmark.trim() ? ` | Landmark: ${landmark.trim()}` : ""}`;
    try {
      const res = await apiRequest("/api/addresses", "POST", {
        userId: user.id,
        title: newAddressTitle,
        name: recipientName.trim(),
        phone: recipientPhone.trim(),
        address: combinedAddr,
        city: city.trim(),
        pincode: pincode.trim(),
        latitude: 28.6139,
        longitude: 77.2090
      });
      if (res.error) {
        showCustomAlert("Error", res.error, "error");
      } else {
        // Refresh address list
        const updated = await apiRequest(`/api/addresses?userId=${user.id}`).catch(() => []);
        setAddresses(updated || []);
        if (updated && updated.length > 0) {
          const newlyAdded = updated.find((a: any) => a.name === recipientName.trim() && a.address === combinedAddr) || updated[0];
          setActiveAddress(newlyAdded);
        }
        showCustomAlert("Success", "Delivery location saved successfully.", "success");
        // Clear fields
        setRecipientName("");
        setRecipientPhone("");
        setFlatNumber("");
        setStreetAddress("");
        setLandmark("");
        setCity("");
        setPincode("");
        setMapQuery("");
        setIsAddingAddress(false);
      }
    } catch (err: any) {
      showCustomAlert("Error", err.message || "Failed to save address.", "error");
    } finally {
      setSavingAddress(false);
    }
  };

  // Fetch categories, products, vendors, addresses, and banners on mount
  useEffect(() => {
    async function loadData() {
      try {
        const [catData, prodData, bannersData, vendorsData, settingsData] = await Promise.all([
          apiRequest("/api/categories"),
          apiRequest("/api/products"),
          apiRequest("/api/banners").catch(() => []),
          apiRequest("/api/vendors").catch(() => []),
          apiRequest("/api/settings").catch(() => null)
        ]);
        
        setCategories(catData || []);
        setProducts(prodData || []);
        setVendors(vendorsData || []);
        
        if (settingsData) {
          setIsMultiVendor(settingsData.isMultiVendor !== false);
        }

        if (Array.isArray(bannersData) && bannersData.length > 0) {
          setDbBanners(bannersData);
        }

        if (user?.id) {
          const addrData = await apiRequest(`/api/addresses?userId=${user.id}`).catch(() => []);
          if (Array.isArray(addrData) && addrData.length > 0) {
            setAddresses(addrData);
            setActiveAddress(addrData[0]); // default fallback
          }
        }
      } catch (err) {
        console.error("Failed to load catalog/user data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user?.id]);

  // Fetch live current GPS location coordinates on mount
  useEffect(() => {
    async function getLiveLocation() {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.log("GPS location permission was denied");
          return;
        }

        let loc = await Location.getCurrentPositionAsync({});
        let reverse = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude
        });

        if (reverse && reverse.length > 0) {
          const rawAddr = reverse[0];
          const calculatedLocality = rawAddr.name || rawAddr.street || "Current Location";
          const calculatedCity = rawAddr.district || rawAddr.subregion || rawAddr.city || "";
          
          setActiveAddress({
            label: "Current GPS Location",
            locality: calculatedLocality,
            city: calculatedCity,
            pincode: rawAddr.postalCode || ""
          });
        }
      } catch (err) {
        console.log("Error retrieving coordinates reverse geocode:", err);
      }
    }
    getLiveLocation();
  }, []);

  // Reset subcategory filter whenever parent category filters change
  useEffect(() => {
    setSelectedSubcategoryId(null);
  }, [selectedCategorySlug]);

  const topLevelCategories = useMemo(() => {
    return categories.filter((c) => c.parentId === null);
  }, [categories]);

  // Find active parent category subcategories
  const activeSubcategories = useMemo(() => {
    if (!selectedCategorySlug) return [];
    const activeParent = categories.find(c => c.slug === selectedCategorySlug);
    if (!activeParent) return [];
    return categories.filter(c => c.parentId === activeParent.id);
  }, [categories, selectedCategorySlug]);

  // Filter products based on category slug, subcategory id, and selected vendor id
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      let matchesCategory = true;
      if (selectedSubcategoryId) {
        matchesCategory = p.categoryId === selectedSubcategoryId;
      } else if (selectedCategorySlug) {
        const selectedCat = categories.find(c => c.slug === selectedCategorySlug);
        if (selectedCat) {
          const subCategoryIds = categories.filter(c => c.parentId === selectedCat.id).map(c => c.id);
          const allowedIds = [selectedCat.id, ...subCategoryIds];
          matchesCategory = allowedIds.includes(p.categoryId);
        }
      }

      let matchesVendor = true;
      if (selectedVendorId) {
        matchesVendor = p.vendorId === selectedVendorId;
      }

      return matchesCategory && matchesVendor;
    });
  }, [products, selectedCategorySlug, selectedSubcategoryId, selectedVendorId, categories]);

  // Sections matching website: Trending & New Arrivals
  const trendingProducts = useMemo(() => {
    return products.filter(p => p.isTrending).slice(0, 6);
  }, [products]);

  const newArrivals = useMemo(() => {
    return products.filter(p => p.isNewArrival).slice(0, 6);
  }, [products]);

  // Group hot discount products
  const hotDiscounts = useMemo(() => {
    return products.filter(p => {
      const priceNum = parseFloat(p.price);
      const comparePriceNum = p.comparePrice ? parseFloat(p.comparePrice) : 0;
      return comparePriceNum > priceNum;
    }).slice(0, 5);
  }, [products]);

  // Calculate cart stats
  const cartItemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  // Merge dynamic banners from DB or use fallbacks
  const activeBanners = useMemo(() => {
    return dbBanners.length > 0 ? dbBanners : FALLBACK_BANNERS;
  }, [dbBanners]);

  const getCategoryIcon = (cat: Category) => {
    return cat.image || CATEGORY_ICONS[cat.slug] || "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200";
  };

  const getVendorImage = (index: number) => {
    return VENDOR_IMAGES[index % VENDOR_IMAGES.length];
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007e6f" />
        <Text style={styles.loadingText}>Loading gourmet catalog...</Text>
      </View>
    );
  }

  return (
    <View style={styles.mainLayout}>
      <StatusBar barStyle="dark-content" translucent={true} backgroundColor="transparent" />
      
      {/* Sticky Top Premium Header */}
      <View style={[styles.stickyHeader, { paddingTop: insets.top + 6 }]}>
        <TouchableOpacity 
          style={styles.headerLeft}
          onPress={() => setAddressModalOpen(true)}
          activeOpacity={0.7}
        >
          <View style={styles.pinWrapperWhite}>
            <MapPin size={18} color="#007e6f" />
          </View>
          <View style={styles.locationWrapper}>
            <View style={styles.locationTitleRow}>
              <Text style={styles.locationLabelWhite} numberOfLines={1}>
                {activeAddress ? `Deliver to - ${activeAddress.label || "Home"}` : "Select Location"}
              </Text>
              <ChevronDown size={12} color="#0f172a" style={{ marginLeft: 2 }} />
            </View>
            <Text style={styles.addressTextWhite} numberOfLines={1}>
              {activeAddress 
                ? `${activeAddress.locality || (activeAddress.address || "").split(" | ")[1] || (activeAddress.address || "").split(" | ")[0] || ""}, ${activeAddress.city}` 
                : "Choose delivery address"}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Right Shortcuts Icons Row */}
        <View style={styles.headerIconsRow}>
          {/* Wishlist Shortcut with Dynamic Favorited Count Badge */}
          <TouchableOpacity 
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate("Wishlist")}
            activeOpacity={0.7}
          >
            <Heart size={20} color={wishlist.length > 0 ? "#ef4444" : "#334155"} fill={wishlist.length > 0 ? "#ef4444" : "none"} />
            {wishlist.length > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{wishlist.length}</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Cart Shortcut with Dynamic Item Count Badge */}
          <TouchableOpacity 
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate("Cart")}
            activeOpacity={0.7}
          >
            <ShoppingBag size={20} color="#334155" />
            {cartItemCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartItemCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Profile Shortcut */}
          <TouchableOpacity 
            style={styles.avatarCircleWhite}
            onPress={() => setProfileModalOpen(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.avatarTextWhite}>
              {(user?.name || "C").charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#007e6f"]}
            tintColor="#007e6f"
          />
        }
      >
        
        {/* Search Bar Container with Voice mic option */}
        <View style={styles.searchBarOuterWrapper}>
          <TouchableOpacity 
            style={styles.premiumSearchBox}
            onPress={() => navigation.navigate("Search")}
            activeOpacity={0.9}
          >
            <Search size={18} color="#64748b" style={styles.searchIcon} />
            <Text style={styles.searchPlaceholderText}>
              Search fresh groceries, meals, merchant stores...
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={startVoiceSearch} style={styles.micSearchBtn}>
            <Mic size={18} color="#007e6f" />
          </TouchableOpacity>
        </View>

        {/* 1. HERO BANNER SLIDER */}
        {activeBanners.length > 0 && (
          <View style={styles.carouselContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              pagingEnabled
              snapToInterval={width - 32}
              decelerationRate="fast"
              bounces={false}
              contentContainerStyle={{ paddingHorizontal: 16 }}
            >
              {activeBanners.slice(0, 3).map((banner: any) => (
                <View key={banner.id} style={styles.carouselSlide}>
                  <Image source={{ uri: banner.image }} style={styles.carouselImage as any} />
                  <View style={styles.carouselOverlay} />
                  <View style={styles.carouselContent}>
                    <Text style={styles.carouselTag}>HOT DEAL</Text>
                    <Text style={styles.carouselTitle} numberOfLines={1}>
                      {banner.title || "Gourmet Hub Fresh Deals"}
                    </Text>
                    <Text style={styles.carouselSubtitle} numberOfLines={1}>
                      {banner.subtitle || "Directly from certified local merchants"}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* 2. Image-Based Premium Categories Carousel - Tapping goes directly to Shop (FilterResults) page */}
        <View style={styles.categoryContainer}>
          <View style={styles.sectionHeaderRow}>
            <Sparkles size={16} color="#007e6f" />
            <Text style={styles.sectionTitle}>What are you looking for?</Text>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
            {/* All Category circle */}
            <TouchableOpacity 
              style={styles.categoryItem} 
              onPress={() => navigation.navigate("FilterResults", {})}
              activeOpacity={0.8}
            >
              <View style={styles.categoryCircle}>
                <Image 
                  source={{ uri: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200" }} 
                  style={styles.categoryCircleImg as any} 
                />
              </View>
              <Text style={styles.categoryLabelText}>All Items</Text>
            </TouchableOpacity>

            {/* Loop categories */}
            {topLevelCategories.map((cat) => {
              return (
                <TouchableOpacity 
                  key={cat.id}
                  style={styles.categoryItem} 
                  onPress={() => navigation.navigate("FilterResults", { categorySlug: cat.slug })}
                  activeOpacity={0.8}
                >
                  <View style={styles.categoryCircle}>
                    <Image 
                      source={{ uri: getCategoryIcon(cat) }} 
                      style={styles.categoryCircleImg as any} 
                    />
                  </View>
                  <Text style={styles.categoryLabelText} numberOfLines={1}>{cat.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Mid-Page Promotional Banner Card */}
        {activeBanners.length > 1 && (
          <View style={styles.midPromoBannerWrapper}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => navigation.navigate("FilterResults", { onlyDiscounted: true })}
            >
              <Image 
                source={{ uri: activeBanners[1].image }} 
                style={styles.midPromoBannerImg as any} 
              />
              <View style={styles.midPromoBannerOverlay}>
                <Text style={styles.midPromoBannerTag}>SPECIAL BANNER</Text>
                <Text style={styles.midPromoBannerTitle}>
                  {activeBanners[1].title}
                </Text>
                <Text style={styles.midPromoBannerSubtitle}>
                  {activeBanners[1].subtitle || "Exclusive Online Discount Offers"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* 4. Sub-Categories Horizontal Pills Container (renders underneath category when selected) */}
        {selectedCategorySlug && activeSubcategories.length > 0 && (
          <View style={styles.subCategoryPillsWrapper}>
            <Text style={styles.subCategoryTitle}>Filter by Subcategory:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subCategoryPillsScroll}>
              <TouchableOpacity
                style={[styles.subCategoryPill, selectedSubcategoryId === null && styles.subCategoryPillActive]}
                onPress={() => setSelectedSubcategoryId(null)}
                activeOpacity={0.8}
              >
                <Text style={[styles.subCategoryPillText, selectedSubcategoryId === null && styles.subCategoryPillTextActive]}>
                  All
                </Text>
              </TouchableOpacity>
              {activeSubcategories.map((sub) => {
                const isSubActive = selectedSubcategoryId === sub.id;
                return (
                  <TouchableOpacity
                    key={sub.id}
                    style={[styles.subCategoryPill, isSubActive && styles.subCategoryPillActive]}
                    onPress={() => setSelectedSubcategoryId(sub.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.subCategoryPillText, isSubActive && styles.subCategoryPillTextActive]}>
                      {sub.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 5. Hot Discounts ScrollView */}
        {!selectedCategorySlug && hotDiscounts.length > 0 && (
          <View style={styles.discountContainer}>
            <View style={styles.sectionHeaderRow}>
              <Flame size={16} color="#ef4444" />
              <Text style={[styles.sectionTitle, { color: "#ef4444" }]}>Today's Hot Discounts</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.discountScroll}>
              {hotDiscounts.map((p) => {
                const discountPct = p.comparePrice
                  ? Math.round(((parseFloat(p.comparePrice) - parseFloat(p.price)) / parseFloat(p.comparePrice)) * 100)
                  : 0;
                
                const cartMatch = cart.find(item => item.productId === p.id);

                return (
                  <TouchableOpacity 
                    key={p.id} 
                    style={styles.discountCard}
                    onPress={() => navigation.navigate("ProductDetail", { product: p })}
                    activeOpacity={0.95}
                  >
                    <Image source={{ uri: p.images[0] }} style={styles.discountImage as any} />
                    {discountPct > 0 && (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountBadgeText}>{discountPct}% OFF</Text>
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
                    <View style={styles.discountInfo}>
                      <Text style={styles.productName} numberOfLines={1}>{p.name}</Text>
                      <Text style={styles.vendorNameText} numberOfLines={1}>Store: {p.vendorName || "Merchant"}</Text>
                      <View style={styles.priceRow}>
                        <Text style={styles.priceText}>₹{p.price}</Text>
                        {p.comparePrice && (
                          <Text style={styles.comparePriceText}>₹{p.comparePrice}</Text>
                        )}
                      </View>
                      
                      {/* Cart Add Button */}
                      {cartMatch ? (
                        <View style={styles.qtyBtnRow}>
                          <TouchableOpacity 
                            style={styles.qtyMiniBtn}
                            onPress={() => updateQuantity(p.id, "Default", -1)}
                          >
                            <Text style={styles.qtyMiniBtnText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.qtyTextVal}>{cartMatch.quantity}</Text>
                          <TouchableOpacity 
                            style={styles.qtyMiniBtn}
                            onPress={() => updateQuantity(p.id, "Default", 1)}
                          >
                            <Text style={styles.qtyMiniBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.productAddBtn}
                          onPress={() => addToCart(p, "Default", parseFloat(p.price))}
                        >
                          <Text style={styles.productAddBtnText}>ADD</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 6. Section: Trending Gourmet Picks */}
        {!selectedCategorySlug && trendingProducts.length > 0 && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Flame size={16} color="#007e6f" />
              <Text style={styles.sectionTitle}>Trending Gourmet Picks</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalProductsScroll}>
              {trendingProducts.map((p) => {
                const cartMatch = cart.find(item => item.productId === p.id);
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.horizontalProductCard}
                    onPress={() => navigation.navigate("ProductDetail", { product: p })}
                    activeOpacity={0.9}
                  >
                    <Image source={{ uri: p.images[0] }} style={styles.horizontalProductImg as any} />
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
                    <Text style={styles.horizontalProductName} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.horizontalProductVendor} numberOfLines={1}>{p.vendorName || "Merchant"}</Text>
                    <View style={styles.horizontalProductPriceRow}>
                      <Text style={styles.horizontalProductPrice}>₹{p.price}</Text>
                      {cartMatch ? (
                        <View style={styles.horizontalQtyRow}>
                          <TouchableOpacity onPress={() => updateQuantity(p.id, "Default", -1)} style={styles.horizontalQtyBtn}>
                            <Text style={styles.horizontalQtyText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.horizontalQtyVal}>{cartMatch.quantity}</Text>
                          <TouchableOpacity onPress={() => updateQuantity(p.id, "Default", 1)} style={styles.horizontalQtyBtn}>
                            <Text style={styles.horizontalQtyText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity 
                          onPress={() => addToCart(p, "Default", parseFloat(p.price))}
                          style={styles.horizontalAddBtn}
                        >
                          <Text style={styles.horizontalAddBtnText}>ADD</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 7. Section: New Arrivals */}
        {!selectedCategorySlug && newArrivals.length > 0 && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Gift size={16} color="#007e6f" />
              <Text style={styles.sectionTitle}>New Arrivals in Kitchen</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalProductsScroll}>
              {newArrivals.map((p) => {
                const cartMatch = cart.find(item => item.productId === p.id);
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.horizontalProductCard}
                    onPress={() => navigation.navigate("ProductDetail", { product: p })}
                    activeOpacity={0.9}
                  >
                    <Image source={{ uri: p.images[0] }} style={styles.horizontalProductImg as any} />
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
                    <Text style={styles.horizontalProductName} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.horizontalProductVendor} numberOfLines={1}>{p.vendorName || "Merchant"}</Text>
                    <View style={styles.horizontalProductPriceRow}>
                      <Text style={styles.horizontalProductPrice}>₹{p.price}</Text>
                      {cartMatch ? (
                        <View style={styles.horizontalQtyRow}>
                          <TouchableOpacity onPress={() => updateQuantity(p.id, "Default", -1)} style={styles.horizontalQtyBtn}>
                            <Text style={styles.horizontalQtyText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.horizontalQtyVal}>{cartMatch.quantity}</Text>
                          <TouchableOpacity onPress={() => updateQuantity(p.id, "Default", 1)} style={styles.horizontalQtyBtn}>
                            <Text style={styles.horizontalQtyText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity 
                          onPress={() => addToCart(p, "Default", parseFloat(p.price))}
                          style={styles.horizontalAddBtn}
                        >
                          <Text style={styles.horizontalAddBtnText}>ADD</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 8. Partner Stores Section (Moved to the bottom, conditional on isMultiVendor setting) */}
        {isMultiVendor && vendors.length > 0 && (
          <View style={styles.storesSectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Store size={16} color="#007e6f" />
              <Text style={styles.sectionTitle}>Explore Partner Merchant Stores</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storesScroll}>
              {vendors.map((v, index) => {
                const isActive = selectedVendorId === v.id;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.storeCard, isActive && styles.storeCardActive]}
                    onPress={() => {
                      navigation.navigate("FilterResults", { vendorId: v.id });
                    }}
                    activeOpacity={0.8}
                  >
                    <Image source={{ uri: v.logo || getVendorImage(index) }} style={styles.storeLogo as any} />
                    <View style={styles.storeInfo}>
                      <Text style={[styles.storeName, isActive && { color: "#007e6f" }]} numberOfLines={1}>
                        {v.storeName}
                      </Text>
                      <Text style={styles.storeDetails} numberOfLines={1}>
                        {v.description || "Premium Merchant Store"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 9. Main Grid Product List */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Sparkles size={16} color="#007e6f" />
            <Text style={styles.sectionTitle}>
              {selectedCategorySlug 
                ? `${selectedCategorySlug.replace(/-/g, " ")} selection` 
                : "All Recommended Items"}
            </Text>
          </View>

          {filteredProducts.length > 0 ? (
            <View style={styles.productsGrid}>
              {filteredProducts.map((p) => {
                const cartMatch = cart.find(item => item.productId === p.id);
                return (
                  <TouchableOpacity 
                    key={p.id} 
                    style={styles.gridCard}
                    onPress={() => navigation.navigate("ProductDetail", { product: p })}
                    activeOpacity={0.95}
                  >
                    <Image source={{ uri: p.images[0] }} style={styles.gridImage as any} />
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
                    <View style={styles.gridInfo}>
                      <Text style={styles.gridBrand} numberOfLines={1}>
                        {p.brandName && p.brandName !== "None" ? p.brandName : "Organic"}
                      </Text>
                      <Text style={styles.gridName} numberOfLines={2}>{p.name}</Text>
                      <Text style={styles.gridVendorLabel} numberOfLines={1}>Store: {p.vendorName || "Merchant"}</Text>
                      
                      <View style={styles.gridPriceContainer}>
                        <View>
                          <Text style={styles.gridPrice}>₹{p.price}</Text>
                          {p.comparePrice && (
                            <Text style={styles.gridComparePrice}>₹{p.comparePrice}</Text>
                          )}
                        </View>

                        {/* Add or count controller */}
                        {cartMatch ? (
                          <View style={styles.gridQtyRow}>
                            <TouchableOpacity 
                              style={styles.gridQtyBtn}
                              onPress={() => updateQuantity(p.id, "Default", -1)}
                            >
                              <Text style={styles.gridQtyBtnText}>-</Text>
                            </TouchableOpacity>
                            <Text style={styles.gridQtyText}>{cartMatch.quantity}</Text>
                            <TouchableOpacity 
                              style={styles.gridQtyBtn}
                              onPress={() => updateQuantity(p.id, "Default", 1)}
                            >
                              <Text style={styles.gridQtyBtnText}>+</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.gridAddBtn}
                            onPress={() => addToCart(p, "Default", parseFloat(p.price))}
                          >
                            <Text style={styles.gridAddBtnText}>ADD</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyProducts}>
              <Text style={styles.emptyProductsText}>No items found in this section.</Text>
            </View>
          )}
        </View>

      </ScrollView>

      {/* Floating Bottom Cart Notification Banner (Zepto Style) */}
      {cartItemCount > 0 && (
        <TouchableOpacity 
          style={styles.floatingCartBanner}
          onPress={() => navigation.navigate("Cart")}
          activeOpacity={0.9}
        >
          <View style={styles.floatingCartLeft}>
            <Text style={styles.floatingCartQty}>{cartItemCount} Item{cartItemCount > 1 ? "s" : ""}</Text>
            <Text style={styles.floatingCartTotal}>₹{cartTotal} plus taxes</Text>
          </View>
          <View style={styles.floatingCartRight}>
            <Text style={styles.floatingCartAction}>View Cart</Text>
            <ShoppingBag size={15} color="#fff" style={{ marginLeft: 6 }} />
          </View>
        </TouchableOpacity>
      )}

      {/* 10. Beautiful Premium Iconized Bottom Tab bar (Floating style) */}
      <View style={[styles.tabBar, { bottom: insets.bottom + 10 }]}>
        <TouchableOpacity style={styles.tabItem} onPress={() => {}}>
          <View style={styles.tabIconWrapperActive}>
            <Home size={18} color="#007e6f" />
          </View>
          <Text style={[styles.tabText, styles.tabTextActive]}>Home</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("Cart")}>
          <View style={{ position: "relative" }}>
            <ShoppingBag size={18} color="#64748b" />
            {cartItemCount > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{cartItemCount}</Text>
              </View>
            )}
          </View>
          <Text style={styles.tabText}>Cart</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => navigation.navigate("Orders")}>
          <ClipboardList size={18} color="#64748b" />
          <Text style={styles.tabText}>Orders</Text>
        </TouchableOpacity>
      </View>

      {/* ========================================================== */}
      {/* 11. ADDRESS PICKER BOTTOM DRAWER MODAL */}
      {/* ========================================================== */}
      <Modal
        visible={addressModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setAddressModalOpen(false);
          setIsAddingAddress(false);
        }}
      >
        <TouchableWithoutFeedback onPress={() => {
          setAddressModalOpen(false);
          setIsAddingAddress(false);
        }}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalContentCard, isAddingAddress && { maxHeight: '85%', height: 600 }]}>
                
                {isAddingAddress ? (
                  // Add Address Form inside Modal (Exactly like web fields)
                  <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
                    <View style={styles.modalHeaderRow}>
                      <Text style={styles.modalTitle}>Add New Address</Text>
                      <TouchableOpacity onPress={() => setIsAddingAddress(false)}>
                        <X size={20} color="#64748b" />
                      </TouchableOpacity>
                    </View>

                    {/* Google Maps Search Input */}
                    <Text style={styles.formInputLabel}>Search Locality / Address via Google Maps</Text>
                    <View style={styles.formInputWrapper}>
                      <TextInput
                        style={[styles.formTextInput, { flex: 1, marginBottom: 0 }]}
                        placeholder="Search for building, society, street..."
                        placeholderTextColor="#94a3b8"
                        value={mapQuery}
                        onChangeText={handleGooglePlacesSearch}
                      />
                      {mapLoading && <ActivityIndicator color="#007e6f" size="small" style={styles.spinnerIcon} />}
                    </View>

                    {/* Google Suggestions List */}
                    {mapSuggestions.length > 0 && (
                      <ScrollView style={styles.suggestionsContainer} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
                        {mapSuggestions.map((item) => (
                          <TouchableOpacity
                            key={item.place_id}
                            style={styles.suggestionRow}
                            onPress={() => handleSelectPlace(item.place_id, item.description)}
                          >
                            <MapPin size={14} color="#64748b" style={{ marginRight: 8 }} />
                            <Text style={styles.suggestionText} numberOfLines={2}>{item.description}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}

                    {/* Address Type Title Selector */}
                    <Text style={styles.formInputLabel}>Address Type (Label)</Text>
                    <View style={styles.formPillRow}>
                      {["Home", "Office", "Other"].map((title) => (
                        <TouchableOpacity
                          key={title}
                          style={[styles.formPill, newAddressTitle === title && styles.formPillActive]}
                          onPress={() => setNewAddressTitle(title)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.formPillText, newAddressTitle === title && styles.formPillTextActive]}>
                            {title}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    {/* Recipient Name */}
                    <Text style={styles.formInputLabel}>Receiver Name</Text>
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="e.g. John Doe"
                      placeholderTextColor="#94a3b8"
                      value={recipientName}
                      onChangeText={setRecipientName}
                    />

                    {/* Recipient Contact Phone */}
                    <Text style={styles.formInputLabel}>Receiver Contact Phone</Text>
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="e.g. 9876543210"
                      placeholderTextColor="#94a3b8"
                      keyboardType="phone-pad"
                      value={recipientPhone}
                      onChangeText={setRecipientPhone}
                    />

                    {/* Pincode Lookup field */}
                    <Text style={styles.formInputLabel}>Pincode</Text>
                    <View style={styles.formInputWrapper}>
                      <TextInput
                        style={[styles.formTextInput, { flex: 1, marginBottom: 0 }]}
                        placeholder="e.g. 110001"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={pincode}
                        onChangeText={setPincode}
                      />
                      {loadingPincode && <ActivityIndicator color="#007e6f" size="small" style={styles.spinnerIcon} />}
                    </View>

                    {/* City field */}
                    <Text style={styles.formInputLabel}>City</Text>
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="City Name"
                      placeholderTextColor="#94a3b8"
                      value={city}
                      onChangeText={setCity}
                      editable={!loadingPincode}
                    />

                    {/* Flat / House / Building */}
                    <Text style={styles.formInputLabel}>Flat / House No. / Building Name</Text>
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="e.g. Flat 101, Block A, Sunshine Apartments"
                      placeholderTextColor="#94a3b8"
                      value={flatNumber}
                      onChangeText={setFlatNumber}
                    />

                    {/* Locality Street address */}
                    <Text style={styles.formInputLabel}>Street / Area / Locality</Text>
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="e.g. Sector 4, Vasant Kunj"
                      placeholderTextColor="#94a3b8"
                      value={streetAddress}
                      onChangeText={setStreetAddress}
                      editable={!loadingPincode}
                    />

                    {/* Landmark */}
                    <Text style={styles.formInputLabel}>Landmark (Optional)</Text>
                    <TextInput
                      style={styles.formTextInput}
                      placeholder="e.g. Near HDFC Bank"
                      placeholderTextColor="#94a3b8"
                      value={landmark}
                      onChangeText={setLandmark}
                    />

                    {/* Save Address Button */}
                    <TouchableOpacity
                      style={styles.saveAddressModalBtn}
                      onPress={handleSaveNewAddress}
                      disabled={savingAddress}
                      activeOpacity={0.8}
                    >
                      {savingAddress ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.saveAddressModalBtnText}>Save Delivery Address</Text>
                      )}
                    </TouchableOpacity>

                    {/* Cancel Button */}
                    <TouchableOpacity
                      style={styles.cancelAddressBtn}
                      onPress={() => setIsAddingAddress(false)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.cancelAddressBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  </ScrollView>
                ) : (
                  // Choose location listing view
                  <View style={{ flex: 1 }}>
                    <View style={styles.modalHeaderRow}>
                      <Text style={styles.modalTitle}>Choose Delivery Location</Text>
                      <TouchableOpacity onPress={() => setAddressModalOpen(false)}>
                        <X size={20} color="#64748b" />
                      </TouchableOpacity>
                    </View>

                    {addresses.length > 0 ? (
                      <ScrollView style={styles.addressListContainer} showsVerticalScrollIndicator={false}>
                        {addresses.map((item) => (
                          <TouchableOpacity
                            key={item.id}
                            style={[
                              styles.addressRowItem,
                              activeAddress?.id === item.id && styles.addressRowItemActive
                            ]}
                            onPress={() => {
                              setActiveAddress(item);
                              setAddressModalOpen(false);
                            }}
                          >
                            <MapPin size={18} color={activeAddress?.id === item.id ? "#007e6f" : "#64748b"} style={{ marginRight: 10 }} />
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.addressItemLabel, activeAddress?.id === item.id && { color: "#007e6f" }]}>
                                {item.label || "Home"}
                              </Text>
                              <Text style={styles.addressItemDetails} numberOfLines={2}>
                                {(item.locality || item.address || "").replace(/ \| /g, ", ")}, {item.city} - {item.pincode}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    ) : (
                      <View style={styles.emptyAddresses}>
                        <Text style={styles.emptyAddressesText}>No saved addresses found.</Text>
                        <Text style={styles.emptyAddressesSubtext}>Add a new delivery address below to start ordering.</Text>
                      </View>
                    )}

                    <TouchableOpacity 
                      style={styles.addAddressModalBtn}
                      onPress={() => setIsAddingAddress(true)}
                      activeOpacity={0.8}
                    >
                      <Plus size={16} color="#fff" style={{ marginRight: 6 }} />
                      <Text style={styles.addAddressModalBtnText}>Add New Delivery Location</Text>
                    </TouchableOpacity>
                  </View>
                )}

              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Voice Search Animated Modal Overlay */}
      <Modal
        visible={isListening}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsListening(false)}
      >
        <View style={styles.voiceModalContainer}>
          <Text style={styles.voiceListeningText}>{voiceStatus}</Text>
          <Text style={styles.voiceSubText}>
            {voiceStatus === "Listening..." 
              ? "Try saying: 'fresh strawberries' or 'spicy noodles'"
              : "Processing audio waves..."}
          </Text>

          {/* Pulsing Visual Effect */}
          <View style={styles.voiceWaveContainer}>
            <View style={styles.micPulseWrapper}>
              {voiceStatus === "Listening..." && (
                <Animated.View style={[
                  styles.micPulseRing,
                  {
                    transform: [{ scale: voicePulseValue }],
                    opacity: voiceOpacityValue
                  }
                ]} />
              )}
              <View style={styles.micButtonInsideModal}>
                <Mic size={32} color="#ffffff" />
              </View>
            </View>
          </View>

          {/* Recognized Text Display & Input */}
          <View style={styles.recognizedTextContainer}>
            <View style={styles.voiceInputWrapper}>
              <TextInput
                style={styles.voiceTextInput}
                placeholder="Speak or type query here..."
                placeholderTextColor="rgba(255, 255, 255, 0.4)"
                value={simulatedVoiceText}
                onChangeText={(text) => {
                  // User is manually typing, clear and stop simulation
                  setVoiceStatus("Done");
                  setSimulatedVoiceText(text);
                }}
                onSubmitEditing={() => {
                  if (simulatedVoiceText.trim()) {
                    setIsListening(false);
                    navigation.navigate("FilterResults", { searchQuery: simulatedVoiceText.trim() });
                  }
                }}
              />
              {simulatedVoiceText.trim().length > 0 && (
                <TouchableOpacity
                  style={styles.voiceSearchBtnInline}
                  onPress={() => {
                    setIsListening(false);
                    navigation.navigate("FilterResults", { searchQuery: simulatedVoiceText.trim() });
                  }}
                >
                  <Text style={styles.voiceSearchBtnInlineText}>Search</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Quick Tap Helper Suggestions */}
          <Text style={styles.voiceSuggestionsTitle}>Tap to Simulate Voice Query</Text>
          <View style={styles.voiceSuggestionsGrid}>
            {VOICE_PHRASES.map((phrase) => (
              <TouchableOpacity
                key={phrase}
                style={styles.voiceSuggestionPill}
                onPress={() => handleSelectVoiceSuggestion(phrase)}
              >
                <Text style={styles.voiceSuggestionPillText}>{phrase}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Pro Tip Info */}
          <View style={styles.proTipContainer}>
            <Text style={styles.proTipText}>
              💡 Pro Tip: For 100% accurate speech-to-text typing, tap the input field above and press your mobile keyboard's built-in Microphone key!
            </Text>
          </View>

          {/* Close Button */}
          <TouchableOpacity 
            style={styles.voiceCloseBtn}
            onPress={() => setIsListening(false)}
          >
            <Text style={styles.voiceCloseBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* ========================================================== */}
      {/* 12. PROFILE OPTIONS SCREEN MODAL */}
      {/* ========================================================== */}
      <Modal
        visible={profileModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setProfileModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setProfileModalOpen(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.profileModalCard}>
                
                {/* Profile Header Card */}
                <View style={styles.profileHeaderSection}>
                  <View style={styles.profileHeaderAvatar}>
                    <Text style={styles.profileAvatarText}>
                      {(user?.name || "C").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.profileHeaderInfo}>
                    <Text style={styles.profileNameText}>{user?.name || "Premium User"}</Text>
                    <Text style={styles.profileRoleBadge}>CUSTOMER ACCOUNT</Text>
                  </View>
                  <TouchableOpacity 
                    onPress={() => setProfileModalOpen(false)}
                    style={styles.closeProfileBtn}
                  >
                    <X size={18} color="#64748b" />
                  </TouchableOpacity>
                </View>

                {/* Profile Content List */}
                <View style={styles.profileDetailsList}>
                  
                  {/* Phone Info */}
                  <View style={styles.profileDetailRow}>
                    <Phone size={16} color="#64748b" style={{ marginRight: 10 }} />
                    <View>
                      <Text style={styles.profileDetailLabel}>Mobile Number</Text>
                      <Text style={styles.profileDetailValue}>{user?.phone || "+91 98765 43210"}</Text>
                    </View>
                  </View>

                  {/* Email Info */}
                  <View style={styles.profileDetailRow}>
                    <Mail size={16} color="#64748b" style={{ marginRight: 10 }} />
                    <View>
                      <Text style={styles.profileDetailLabel}>Email Address</Text>
                      <Text style={styles.profileDetailValue}>{user?.email || "customer@aestheticmarketplace.com"}</Text>
                    </View>
                  </View>

                </View>

                {/* Profile Navigation Links */}
                <View style={styles.profileNavLinks}>
                  
                  {/* My Orders link */}
                  <TouchableOpacity 
                    style={styles.profileNavLinkBtn}
                    onPress={() => {
                      setProfileModalOpen(false);
                      navigation.navigate("Orders");
                    }}
                  >
                    <ClipboardList size={16} color="#1e293b" style={{ marginRight: 10 }} />
                    <Text style={styles.profileNavLinkText}>Track My Orders</Text>
                  </TouchableOpacity>

                  {/* View Cart link */}
                  <TouchableOpacity 
                    style={styles.profileNavLinkBtn}
                    onPress={() => {
                      setProfileModalOpen(false);
                      navigation.navigate("Cart");
                    }}
                  >
                    <ShoppingBag size={16} color="#1e293b" style={{ marginRight: 10 }} />
                    <Text style={styles.profileNavLinkText}>Go to Shopping Cart</Text>
                  </TouchableOpacity>

                </View>

                {/* Logout Button */}
                <TouchableOpacity 
                  style={styles.profileLogoutBtn}
                  onPress={() => {
                    setProfileModalOpen(false);
                    setUser(null); // Perform actual log out
                  }}
                >
                  <LogOut size={16} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={styles.profileLogoutBtnText}>Log Out Account</Text>
                </TouchableOpacity>

              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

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
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff"
  },
  loadingText: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 8,
    fontWeight: "600"
  },
  stickyHeader: {
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    zIndex: 100,
  },
  headerIconsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  headerIconBtn: {
    padding: 4,
    position: "relative",
  },
  cartBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#e11d48",
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  cartBadgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "900",
  },
  searchBarOuterWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#ffffff",
  },
  premiumSearchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  micSearchBtn: {
    padding: 8,
    marginLeft: 8,
    borderRadius: 10,
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  carouselContainer: {
    marginVertical: 10,
    width: "100%",
  },
  carouselSlide: {
    width: width - 40,
    height: 170,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    marginRight: 10,
  },
  carouselImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  carouselOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  carouselContent: {
    position: "absolute",
    bottom: 16,
    left: 16,
    right: 16,
  },
  carouselTag: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "900",
    backgroundColor: "#007e6f",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  carouselTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  carouselSubtitle: {
    color: "rgba(255, 255, 255, 0.85)",
    fontSize: 10,
    fontWeight: "500",
    marginTop: 2,
  },
  midPromoBannerWrapper: {
    paddingHorizontal: 16,
    marginVertical: 14,
    width: "100%",
  },
  midPromoBannerImg: {
    width: "100%",
    height: 120,
    borderRadius: 12,
    resizeMode: "cover",
  },
  midPromoBannerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    borderRadius: 12,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  midPromoBannerTag: {
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "800",
    backgroundColor: "#ea580c",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginBottom: 4,
  },
  midPromoBannerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800",
  },
  midPromoBannerSubtitle: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 11,
    marginTop: 2,
  },
  formInputLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 12,
    marginBottom: 6,
  },
  formPillRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  formPill: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  formPillActive: {
    backgroundColor: "#007e6f",
    borderColor: "#007e6f",
  },
  formPillText: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "700",
  },
  formPillTextActive: {
    color: "#ffffff",
  },
  formTextInput: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    height: 42,
    paddingHorizontal: 12,
    fontSize: 13,
    color: "#1e293b",
    marginBottom: 12,
    backgroundColor: "#f8fafc",
  },
  formInputWrapper: {
    position: "relative",
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  spinnerIcon: {
    position: "absolute",
    right: 12,
  },
  saveAddressModalBtn: {
    backgroundColor: "#007e6f",
    borderRadius: 8,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  saveAddressModalBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  cancelAddressBtn: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
    backgroundColor: "#ffffff",
  },
  cancelAddressBtnText: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "700",
  },
  voiceModalContainer: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  voiceListeningText: {
    fontSize: 22,
    fontWeight: "900",
    color: "#ffffff",
    marginTop: 20,
  },
  voiceSubText: {
    fontSize: 12.5,
    color: "#94a3b8",
    marginTop: 6,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  voiceWaveContainer: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 30,
    width: "100%",
  },
  micPulseWrapper: {
    width: 100,
    height: 100,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  micPulseRing: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(0, 126, 111, 0.4)",
    borderWidth: 2,
    borderColor: "#007e6f",
  },
  micButtonInsideModal: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#007e6f",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  recognizedTextContainer: {
    minHeight: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    width: "100%",
    paddingHorizontal: 16
  },
  voiceInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    width: "100%",
    maxWidth: 320
  },
  voiceTextInput: {
    flex: 1,
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    padding: 0
  },
  voiceSearchBtnInline: {
    backgroundColor: "#007e6f",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8
  },
  voiceSearchBtnInlineText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800"
  },
  recognizedText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#10b981",
    textAlign: "center",
    fontStyle: "italic",
  },
  voiceSuggestionsTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 12,
  },
  proTipContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    padding: 12,
    marginTop: 20,
    width: "100%",
    maxWidth: 320,
    alignItems: "center"
  },
  proTipText: {
    color: "#94a3b8",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 16,
    fontWeight: "600"
  },
  voiceSuggestionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    maxWidth: 320,
  },
  voiceSuggestionPill: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  voiceSuggestionPillText: {
    color: "#cbd5e1",
    fontSize: 11.5,
    fontWeight: "600",
  },
  voiceCloseBtn: {
    marginTop: 35,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  voiceCloseBtnText: {
    color: "#94a3b8",
    fontSize: 12.5,
    fontWeight: "700",
  },
  headerWhite: {
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12
  },
  pinWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8
  },
  pinWrapperWhite: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8
  },
  locationWrapper: {
    flex: 1,
    justifyContent: "center"
  },
  locationTitleRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  locationLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3
  },
  locationLabelWhite: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  addressText: {
    fontSize: 10,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
    marginTop: 1,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3
  },
  addressTextWhite: {
    fontSize: 10.5,
    color: "#64748b",
    fontWeight: "500",
    marginTop: 1
  },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#fff"
  },
  avatarCircleWhite: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#cbd5e1"
  },
  avatarText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#fff"
  },
  avatarTextWhite: {
    fontSize: 12,
    fontWeight: "800",
    color: "#007e6f"
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff"
  },
  searchSection: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  searchIcon: {
    marginRight: 8
  },
  searchPlaceholderText: {
    fontSize: 12.5,
    color: "#94a3b8",
    fontWeight: "500"
  },
  bannerSlide: {
    width,
    height: 200,
    position: "relative"
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover"
  },
  bannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)"
  },
  bannerContent: {
    position: "absolute",
    bottom: 16,
    left: 20,
    right: 20
  },
  bannerTag: {
    color: "#fff",
    fontSize: 7.5,
    fontWeight: "800",
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    textTransform: "uppercase",
    marginBottom: 6
  },
  bannerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.2
  },
  bannerSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 10.5,
    fontWeight: "600",
    marginTop: 2
  },
  categoryContainer: {
    paddingHorizontal: 16,
    marginTop: 14
  },
  categoryScroll: {
    paddingVertical: 8,
    gap: 14
  },
  categoryItem: {
    alignItems: "center",
    width: 72
  },
  categoryCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center"
  },
  categoryCircleActive: {
    borderColor: "#007e6f",
    borderWidth: 2.5
  },
  categoryCircleImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover"
  },
  categoryLabelText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#64748b",
    marginTop: 6,
    textAlign: "center"
  },
  categoryLabelTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  subCategoryPillsWrapper: {
    paddingHorizontal: 16,
    marginTop: 12
  },
  subCategoryTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748b",
    marginBottom: 8
  },
  subCategoryPillsScroll: {
    gap: 8,
    paddingVertical: 2
  },
  subCategoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#cbd5e1"
  },
  subCategoryPillActive: {
    backgroundColor: "#007e6f",
    borderColor: "#007e6f"
  },
  subCategoryPillText: {
    fontSize: 11.5,
    color: "#475569",
    fontWeight: "600"
  },
  subCategoryPillTextActive: {
    color: "#fff",
    fontWeight: "800"
  },
  storesSectionContainer: {
    paddingHorizontal: 16,
    marginTop: 24,
    paddingBottom: 4
  },
  storesScroll: {
    paddingVertical: 8,
    gap: 12
  },
  storeCard: {
    width: 140,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    overflow: "hidden",
    paddingBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1
  },
  storeCardActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdf4"
  },
  storeLogo: {
    width: "100%",
    height: 75,
    resizeMode: "cover"
  },
  storeInfo: {
    paddingHorizontal: 8,
    paddingTop: 6
  },
  storeName: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#1f2937"
  },
  storeDetails: {
    fontSize: 9,
    color: "#64748b",
    fontWeight: "500",
    marginTop: 2
  },
  sectionContainer: {
    paddingHorizontal: 16,
    marginTop: 22
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 4
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1e293b",
    letterSpacing: -0.2
  },
  discountContainer: {
    backgroundColor: "#fff5f5",
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginTop: 20
  },
  discountScroll: {
    paddingVertical: 4,
    gap: 12
  },
  discountCard: {
    width: 140,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fee2e2",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1
  },
  discountImage: {
    width: "100%",
    height: 100,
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
  discountInfo: {
    padding: 10
  },
  productName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b"
  },
  vendorNameText: {
    fontSize: 9.5,
    color: "#007e6f",
    fontWeight: "800",
    marginTop: 2
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4
  },
  priceText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1e293b"
  },
  comparePriceText: {
    fontSize: 10,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    fontWeight: "500"
  },
  qtyBtnRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 6,
    height: 28,
    marginTop: 8,
    overflow: "hidden"
  },
  qtyMiniBtn: {
    width: 28,
    height: "100%",
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center"
  },
  qtyMiniBtnText: {
    color: "#007e6f",
    fontSize: 14,
    fontWeight: "800"
  },
  qtyTextVal: {
    fontSize: 12,
    fontWeight: "800",
    color: "#dc2626"
  },
  productAddBtn: {
    height: 28,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8
  },
  productAddBtnText: {
    color: "#007e6f",
    fontSize: 11,
    fontWeight: "800"
  },
  horizontalProductsScroll: {
    gap: 12,
    paddingVertical: 4
  },
  horizontalProductCard: {
    width: 130,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 8,
    overflow: "hidden"
  },
  horizontalProductImg: {
    width: "100%",
    height: 85,
    borderRadius: 8,
    resizeMode: "cover"
  },
  horizontalProductName: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 6
  },
  horizontalProductVendor: {
    fontSize: 9,
    color: "#007e6f",
    fontWeight: "800",
    marginTop: 1
  },
  horizontalProductPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8
  },
  horizontalProductPrice: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1e293b"
  },
  horizontalAddBtn: {
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: "#fff"
  },
  horizontalAddBtnText: {
    color: "#007e6f",
    fontSize: 9.5,
    fontWeight: "800"
  },
  horizontalQtyRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 5,
    height: 20,
    overflow: "hidden"
  },
  horizontalQtyBtn: {
    paddingHorizontal: 6,
    backgroundColor: "#f0fdf4"
  },
  horizontalQtyText: {
    color: "#007e6f",
    fontSize: 11,
    fontWeight: "900"
  },
  horizontalQtyVal: {
    fontSize: 10,
    color: "#dc2626",
    fontWeight: "800",
    paddingHorizontal: 4
  },
  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12
  },
  gridCard: {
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
    marginBottom: 4
  },
  gridImage: {
    width: "100%",
    height: 120,
    resizeMode: "cover"
  },
  gridInfo: {
    padding: 10
  },
  gridBrand: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  gridName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 2,
    height: 32,
    lineHeight: 16
  },
  gridVendorLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#007e6f",
    marginTop: 2
  },
  gridPriceContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8
  },
  gridPrice: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  gridComparePrice: {
    fontSize: 9.5,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    fontWeight: "500",
    marginTop: 1
  },
  gridQtyRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 6,
    height: 28,
    width: 70,
    overflow: "hidden"
  },
  gridQtyBtn: {
    flex: 1,
    height: "100%",
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center"
  },
  gridQtyBtnText: {
    color: "#007e6f",
    fontSize: 13,
    fontWeight: "800"
  },
  gridQtyText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#dc2626",
    paddingHorizontal: 4
  },
  gridAddBtn: {
    height: 28,
    width: 65,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center"
  },
  gridAddBtnText: {
    color: "#007e6f",
    fontSize: 11,
    fontWeight: "800"
  },
  emptyProducts: {
    paddingVertical: 40,
    alignItems: "center"
  },
  emptyProductsText: {
    color: "#64748b",
    fontSize: 12.5,
    fontWeight: "500"
  },
  floatingCartBanner: {
    position: "absolute",
    bottom: 88,
    left: 16,
    right: 16,
    height: 50,
    backgroundColor: "#007e6f",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
    zIndex: 99
  },
  floatingCartLeft: {
    justifyContent: "center"
  },
  floatingCartQty: {
    color: "#fff",
    fontSize: 11.5,
    fontWeight: "800"
  },
  floatingCartTotal: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 9.5,
    fontWeight: "600",
    marginTop: 1
  },
  floatingCartRight: {
    flexDirection: "row",
    alignItems: "center"
  },
  floatingCartAction: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  tabBar: {
    position: "absolute",
    left: 16,
    right: 16,
    height: 64,
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderRadius: 24,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "rgba(226, 232, 240, 0.8)",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
    alignItems: "center",
    zIndex: 90
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  tabIconWrapperActive: {
    backgroundColor: "#f0fdf4",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 2
  },
  tabText: {
    fontSize: 10,
    color: "#64748b",
    fontWeight: "600",
    marginTop: 2
  },
  tabTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  tabBadge: {
    position: "absolute",
    top: -5,
    right: -8,
    backgroundColor: "#ef4444",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4
  },
  tabBadgeText: {
    color: "#fff",
    fontSize: 8.5,
    fontWeight: "900"
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end"
  },
  modalContentCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: height * 0.6,
    minHeight: 300,
    justifyContent: "space-between"
  },
  modalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: -0.2
  },
  addressListContainer: {
    flex: 1,
    marginBottom: 16
  },
  addressRowItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: "#f8fafc"
  },
  addressRowItemActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdf4"
  },
  addressItemLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1e293b"
  },
  addressItemDetails: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "500",
    marginTop: 2
  },
  emptyAddresses: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40
  },
  emptyAddressesText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1e293b"
  },
  emptyAddressesSubtext: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
    fontWeight: "500"
  },
  addAddressModalBtn: {
    height: 48,
    backgroundColor: "#007e6f",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  addAddressModalBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800"
  },
  profileModalCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    justifyContent: "space-between"
  },
  profileHeaderSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20
  },
  profileHeaderAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#007e6f",
    marginRight: 12
  },
  profileAvatarText: {
    fontSize: 18,
    fontWeight: "900",
    color: "#007e6f"
  },
  profileHeaderInfo: {
    flex: 1
  },
  profileNameText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a"
  },
  profileRoleBadge: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#007e6f",
    backgroundColor: "#f0fdf4",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginTop: 3
  },
  closeProfileBtn: {
    padding: 4,
    backgroundColor: "#f1f5f9",
    borderRadius: 6
  },
  profileDetailsList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#f1f5f9",
    paddingVertical: 16,
    gap: 16
  },
  profileDetailRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  profileDetailLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  profileDetailValue: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#1e293b",
    marginTop: 1
  },
  profileNavLinks: {
    paddingVertical: 16,
    gap: 12
  },
  profileNavLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#f1f5f9"
  },
  profileNavLinkText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1e293b"
  },
  profileLogoutBtn: {
    height: 48,
    backgroundColor: "#ef4444",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10
  },
  profileLogoutBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800"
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
  },
  suggestionsContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginTop: 4,
    marginBottom: 12,
    maxHeight: 180,
    overflow: "scroll",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    zIndex: 1000,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  suggestionText: {
    fontSize: 12,
    color: "#334155",
    flex: 1,
  }
});
