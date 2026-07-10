import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  StatusBar
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import { SavedAddress } from "../types";
import { ArrowLeft, MapPin, Trash2, CheckCircle2, Loader2, CreditCard } from "lucide-react-native";
import CustomAlert from "../components/CustomAlert";

export default function CheckoutScreen({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { discountAmount = 0, couponCode = "" } = route?.params || {};
  const { user, cart, clearCart } = useApp();
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

  // New Address Form State
  const [addressTitle, setAddressTitle] = useState("Home");
  const [recipientName, setRecipientName] = useState(user?.name || "");
  const [recipientPhone, setRecipientPhone] = useState(user?.phone || "");
  const [streetAddress, setStreetAddress] = useState("");
  const [flatNumber, setFlatNumber] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  
  // Loader for pincode lookup
  const [loadingPincode, setLoadingPincode] = useState(false);

  // Google Maps Search States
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

  const [freeDeliveryLimit, setFreeDeliveryLimit] = useState(500);
  const [standardDeliveryCharge, setStandardDeliveryCharge] = useState(40);
  const [platformFeeSetting, setPlatformFeeSetting] = useState(2);
  const [nightChargeSetting, setNightChargeSetting] = useState(15);
  const [multiStoreSurchargeSetting, setMultiStoreSurchargeSetting] = useState(30);

  const isNightTime = useMemo(() => {
    const hours = new Date().getHours();
    return hours >= 21 || hours < 6;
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

  const deliveryFee = subtotal >= freeDeliveryLimit ? 0 : standardDeliveryCharge;
  const nightFee = isNightTime ? nightChargeSetting : 0;
  const platformFee = platformFeeSetting;

  const computedGrandTotal = useMemo(() => {
    return Math.max(0, subtotal + deliveryFee + nightFee + platformFee + multiStoreSurcharge - discountAmount);
  }, [subtotal, deliveryFee, nightFee, platformFee, multiStoreSurcharge, discountAmount]);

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

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE">("COD");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [isCodActive, setIsCodActive] = useState(true);
  const [isOnlineActive, setIsOnlineActive] = useState(false);
  const [siteName, setSiteName] = useState("Gourmet Hub");

  // Online Sub-Methods
  const [onlineSubMethod, setOnlineSubMethod] = useState<"UPI" | "CARD">("UPI");
  const [mockCardNo, setMockCardNo] = useState("");
  const [mockCardExpiry, setMockCardExpiry] = useState("");
  const [mockCardCvv, setMockCardCvv] = useState("");

  // Razorpay Simulation States
  const [rzpModalOpen, setRzpModalOpen] = useState(false);
  const [rzpOrderId, setRzpOrderId] = useState("");
  const [rzpKeyId, setRzpKeyId] = useState("");
  const [rzpAmount, setRzpAmount] = useState(0);
  const [rzpStatusText, setRzpStatusText] = useState("Awaiting Payment...");
  const [rzpProcessing, setRzpProcessing] = useState(false);
  const [pendingOrderPayload, setPendingOrderPayload] = useState<any>(null);

  // Fetch saved addresses & configurations on mount
  useEffect(() => {
    async function loadAddressesAndSettings() {
      if (!user) return;
      try {
        const [list, sysSettings] = await Promise.all([
          apiRequest(`/api/addresses?userId=${user.id}`),
          apiRequest("/api/settings").catch(() => null)
        ]);
        
        setSavedAddresses(list || []);
        if (list && list.length > 0) {
          setSelectedAddressId(list[0].id);
        }

        if (sysSettings) {
          setIsCodActive(sysSettings.isCodActive !== false);
          setIsOnlineActive(sysSettings.isRazorpayActive === true);
          if (sysSettings.siteName) setSiteName(sysSettings.siteName);
          if (sysSettings.minFreeDeliveryValue !== undefined) setFreeDeliveryLimit(sysSettings.minFreeDeliveryValue);
          if (sysSettings.deliveryCharge !== undefined) setStandardDeliveryCharge(sysSettings.deliveryCharge);
          if (sysSettings.platformFee !== undefined) setPlatformFeeSetting(sysSettings.platformFee);
          if (sysSettings.nightCharge !== undefined) setNightChargeSetting(sysSettings.nightCharge);
          if (sysSettings.multiStoreDeliveryCharge !== undefined) setMultiStoreSurchargeSetting(sysSettings.multiStoreDeliveryCharge);

          if (!sysSettings.isCodActive && sysSettings.isRazorpayActive) {
            setPaymentMethod("ONLINE");
          } else {
            setPaymentMethod("COD");
          }
        }
      } catch (err) {
        console.error("Failed to load addresses & settings:", err);
      } finally {
        setLoadingAddresses(false);
      }
    }
    loadAddressesAndSettings();
  }, [user]);

  // Debounced Pincode lookup (Auto-fill city & locality)
  useEffect(() => {
    if (pincode.length === 6) {
      if (isAutofilled.current) {
        isAutofilled.current = false;
        return;
      }
      fetchDetailsFromPincode(pincode);
    }
  }, [pincode]);

  const fetchDetailsFromPincode = async (pin: string) => {
    setLoadingPincode(true);
    setCity("Fetching City...");
    setStreetAddress("Fetching Locality...");

    try {
      // Free India Post Pincode API
      const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const data = await response.json();
      
      if (data && data[0] && data[0].Status === "Success") {
        const postOffice = data[0].PostOffice[0];
        setCity(postOffice.District || postOffice.State);
        setStreetAddress(`${postOffice.Name}, ${postOffice.BranchType}`);
      } else {
        setCity("");
        setStreetAddress("");
      }
    } catch (err) {
      setCity("");
      setStreetAddress("");
    } finally {
      setLoadingPincode(false);
    }
  };

  const handleDeleteAddress = async (id: number) => {
    showCustomAlert(
      "Delete Address",
      "Are you sure you want to remove this saved address?",
      "confirm",
      async () => {
        try {
          await apiRequest(`/api/addresses?id=${id}`, "DELETE");
          setSavedAddresses(prev => prev.filter(addr => addr.id !== id));
          if (selectedAddressId === id) {
            setSelectedAddressId(null);
          }
        } catch (err: any) {
          showCustomAlert("Error", err.message || "Failed to delete address", "error");
        }
      },
      "Delete",
      "Cancel"
    );
  };

  const handlePlaceOrder = async () => {
    if (!user) return;
    setPlacingOrder(true);

    try {
      let shippingAddressString = "";
      
      if (selectedAddressId) {
        const selected = savedAddresses.find(a => a.id === selectedAddressId);
        if (selected) {
          shippingAddressString = `${selected.name} (${selected.phone}) - ${selected.address}, ${selected.city} - ${selected.pincode} [${selected.title}]`;
        }
      } else {
        // Validate form
        if (!recipientName.trim() || !recipientPhone.trim() || !flatNumber.trim() || !streetAddress.trim() || !city.trim() || !pincode.trim()) {
          showCustomAlert("Required Fields", "Please fill in all address details including Flat / House No.", "error");
          setPlacingOrder(false);
          return;
        }
        
        // Save address first
        const combinedAddr = `${flatNumber.trim()} | ${streetAddress.trim()}${landmark.trim() ? ` | Landmark: ${landmark.trim()}` : ""}`;
        const newAddr = await apiRequest("/api/addresses", "POST", {
          userId: user.id,
          title: addressTitle,
          name: recipientName.trim(),
          phone: recipientPhone.trim(),
          address: combinedAddr,
          city: city.trim(),
          pincode: pincode.trim(),
          latitude: 28.6139, // Default New Delhi coords
          longitude: 77.2090
        });

        shippingAddressString = `${recipientName} (${recipientPhone}) - ${flatNumber.trim()}, ${streetAddress.trim()}${landmark.trim() ? ` [Landmark: ${landmark.trim()}]` : ""}, ${city} - ${pincode} [${addressTitle}]`;
      }

      // Calculate total amount
      const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const deliveryFee = subtotal >= freeDeliveryLimit ? 0 : standardDeliveryCharge;
      const nightFee = isNightTime ? nightChargeSetting : 0;
      const platformFee = platformFeeSetting;
      const grandTotal = Math.max(0, subtotal + deliveryFee + nightFee + platformFee - discountAmount);

      // Map cart items to API format
      const itemsPayload = cart.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price.toString(),
        vendorId: item.vendorId
      }));

      const orderPayload = {
        customerId: user.id,
        totalAmount: grandTotal.toString(),
        shippingAddress: shippingAddressString,
        items: itemsPayload,
        paymentMethod,
        transactionId: null as string | null
      };

      if (paymentMethod === "ONLINE") {
        setPlacingOrder(true);
        try {
          const rzpOrder = await apiRequest("/api/razorpay", "POST", { amount: grandTotal });
          if (rzpOrder.error) {
            showCustomAlert("Payment Gateway Error", rzpOrder.error, "error");
            setPlacingOrder(false);
            return;
          }
          setRzpOrderId(rzpOrder.orderId);
          setRzpKeyId(rzpOrder.keyId);
          setRzpAmount(grandTotal);
          setPendingOrderPayload(orderPayload);
          setRzpStatusText("Awaiting Payment...");
          setRzpProcessing(false);
          setRzpModalOpen(true);
        } catch (err: any) {
          showCustomAlert("Payment Failed", err.message || "Failed to initiate Razorpay payment.", "error");
        } finally {
          setPlacingOrder(false);
        }
      } else {
        // Place COD order directly
        const orderResult = await apiRequest("/api/orders", "POST", orderPayload);
        if (orderResult.error) {
          throw new Error(orderResult.error);
        }

        // Success
        clearCart();
        showCustomAlert(
          "Order Successful!",
          "Your gourmet meal order has been placed successfully.",
          "success",
          () => navigation.replace("Orders"),
          "View Orders"
        );

        // Auto-navigate to orders after 2.5 seconds
        setTimeout(() => {
          setCustomAlertVisible(prev => {
            if (prev) {
              navigation.replace("Orders");
            }
            return false;
          });
        }, 2500);
      }
    } catch (err: any) {
      showCustomAlert("Order Failed", err.message || "Something went wrong while placing the order.", "error");
    } finally {
      setPlacingOrder(false);
    }
  };

  const executeRazorpayMockPayment = async () => {
    setRzpProcessing(true);
    setRzpStatusText("Connecting to Razorpay secure server...");
    
    setTimeout(async () => {
      setRzpStatusText("Verifying credentials & processing OTP...");
      
      setTimeout(async () => {
        setRzpStatusText("Payment Authorized! Saving Order...");
        
        try {
          const transactionId = `pay_MOCK_${Date.now().toString().slice(-8)}`;
          const payload = {
            ...pendingOrderPayload,
            transactionId
          };
          
          const orderResult = await apiRequest("/api/orders", "POST", payload);
          if (orderResult.error) {
            throw new Error(orderResult.error);
          }
          
          setRzpStatusText("Order Saved Successfully!");
          setTimeout(() => {
            setRzpModalOpen(false);
            clearCart();
            showCustomAlert(
              "Order Successful!",
              "Online payment verified and order placed successfully.",
              "success",
              () => {
                navigation.navigate("Orders");
              }
            );
          }, 800);
        } catch (err: any) {
          console.error("Order Place Error in Razorpay Callback:", err);
          showCustomAlert("Error", err.message || "Failed to place order after payment.", "error");
          setRzpModalOpen(false);
        } finally {
          setRzpProcessing(false);
        }
      }, 1200);
    }, 1200);
  };

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top > 0 ? insets.top : (StatusBar.currentHeight || 24) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <ArrowLeft size={20} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Delivery & Payment</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.container}>
        {/* Saved Addresses Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Select Delivery Address</Text>
          {loadingAddresses ? (
            <ActivityIndicator size="small" color="#007e6f" style={{ marginVertical: 12 }} />
          ) : savedAddresses.length > 0 ? (
            savedAddresses.map((addr) => {
              const isSelected = selectedAddressId === addr.id;
              return (
                <TouchableOpacity
                  key={addr.id}
                  style={[styles.addressSelector, isSelected && styles.addressSelectorActive]}
                  onPress={() => setSelectedAddressId(addr.id)}
                >
                  <View style={styles.addressLeft}>
                    <MapPin size={16} color={isSelected ? "#007e6f" : "#64748b"} />
                    <View style={styles.addressInfo}>
                      <Text style={styles.addressLabel}>{addr.title} • {addr.name}</Text>
                      <Text style={styles.addressSub}>{(addr.address || "").replace(/ \| /g, ", ")}, {addr.city} - {addr.pincode}</Text>
                      <Text style={styles.addressPhone}>Phone: {addr.phone}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteAddress(addr.id)} style={styles.deleteBtn}>
                    <Trash2 size={15} color="#e11d48" />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })
          ) : (
            <Text style={styles.noAddressText}>No saved addresses found. Please enter a new address below.</Text>
          )}

          {/* Option to create a new one */}
          {selectedAddressId !== null && (
            <TouchableOpacity 
              style={styles.newAddressLink}
              onPress={() => setSelectedAddressId(null)}
            >
              <Text style={styles.newAddressLinkText}>+ Add New Delivery Location</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* New Address Form */}
        {selectedAddressId === null && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>New Delivery Location</Text>

            {/* Google Maps Search Input */}
            <Text style={styles.inputLabel}>Search Locality / Address via Google Maps</Text>
            <View style={styles.searchWrapper}>
              <TextInput
                style={[styles.textInput, { marginBottom: 0 }]}
                placeholder="Search for building, society, street..."
                value={mapQuery}
                onChangeText={handleGooglePlacesSearch}
              />
              {mapLoading && <ActivityIndicator size="small" color="#007e6f" style={styles.spinner} />}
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

            {/* Address Title */}
            <Text style={styles.inputLabel}>Save Address As</Text>
            <View style={styles.pillRow}>
              {["Home", "Office", "Other"].map((title) => (
                <TouchableOpacity
                  key={title}
                  style={[styles.pill, addressTitle === title && styles.pillActive]}
                  onPress={() => setAddressTitle(title)}
                >
                  <Text style={[styles.pillText, addressTitle === title && styles.pillTextActive]}>
                    {title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Recipient Details */}
            <Text style={styles.inputLabel}>Recipient Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. John Doe"
              value={recipientName}
              onChangeText={setRecipientName}
            />

            <Text style={styles.inputLabel}>Contact Phone</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 9876543210"
              keyboardType="phone-pad"
              value={recipientPhone}
              onChangeText={setRecipientPhone}
            />

            {/* Pincode & loaders */}
            <Text style={styles.inputLabel}>Pincode</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 110001"
              keyboardType="number-pad"
              maxLength={6}
              value={pincode}
              onChangeText={setPincode}
            />

            <Text style={styles.inputLabel}>City</Text>
            <View style={styles.loaderInputWrapper}>
              <TextInput
                style={[styles.textInput, { flex: 1, marginBottom: 0 }]}
                placeholder="City Name"
                value={city}
                onChangeText={setCity}
                editable={!loadingPincode}
              />
              {loadingPincode && <ActivityIndicator color="#007e6f" size="small" style={styles.inputSpinner} />}
            </View>

            {/* Flat / House / Building */}
            <Text style={styles.inputLabel}>Flat / House No. / Building Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. Flat 101, Block A, Sunshine Apartments"
              value={flatNumber}
              onChangeText={setFlatNumber}
            />

            {/* Locality Street address */}
            <Text style={styles.inputLabel}>Street / Area / Locality</Text>
            <View style={styles.loaderInputWrapper}>
              <TextInput
                style={[styles.textInput, { flex: 1, marginBottom: 0 }]}
                placeholder="e.g. Sector 4, Vasant Kunj"
                value={streetAddress}
                onChangeText={setStreetAddress}
                editable={!loadingPincode}
              />
              {loadingPincode && <ActivityIndicator color="#007e6f" size="small" style={styles.inputSpinner} />}
            </View>

            {/* Landmark */}
            <Text style={styles.inputLabel}>Landmark (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. Near HDFC Bank"
              value={landmark}
              onChangeText={setLandmark}
            />
          </View>
        )}

        {/* Payment Methods Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Select Payment Method</Text>
          
          {/* COD */}
          {isCodActive && (
            <TouchableOpacity
              style={[styles.paymentSelector, paymentMethod === "COD" && styles.paymentSelectorActive]}
              onPress={() => setPaymentMethod("COD")}
            >
              <View style={styles.paymentLeft}>
                <CheckCircle2 size={16} color={paymentMethod === "COD" ? "#007e6f" : "#cbd5e1"} />
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentName}>Cash on Delivery (COD)</Text>
                  <Text style={styles.paymentDesc}>Pay with cash/UPI at your doorstep.</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}

          {/* ONLINE */}
          {isOnlineActive && (
            <View>
              <TouchableOpacity
                style={[styles.paymentSelector, paymentMethod === "ONLINE" && styles.paymentSelectorActive]}
                onPress={() => setPaymentMethod("ONLINE")}
              >
                <View style={styles.paymentLeft}>
                  <CheckCircle2 size={16} color={paymentMethod === "ONLINE" ? "#007e6f" : "#cbd5e1"} />
                  <View style={styles.paymentInfo}>
                    <Text style={styles.paymentName}>Pay Online</Text>
                    <Text style={styles.paymentDesc}>Instant UPI / Cards transaction.</Text>
                  </View>
                </View>
              </TouchableOpacity>

              {paymentMethod === "ONLINE" && (
                <View style={styles.onlineSubCard}>
                  {/* Tabs */}
                  <View style={styles.onlineTabsRow}>
                    <TouchableOpacity
                      style={[styles.onlineTab, onlineSubMethod === "UPI" && styles.onlineTabActive]}
                      onPress={() => setOnlineSubMethod("UPI")}
                    >
                      <Text style={[styles.onlineTabText, onlineSubMethod === "UPI" && styles.onlineTabTextActive]}>UPI Apps</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.onlineTab, onlineSubMethod === "CARD" && styles.onlineTabActive]}
                      onPress={() => setOnlineSubMethod("CARD")}
                    >
                      <Text style={[styles.onlineTabText, onlineSubMethod === "CARD" && styles.onlineTabTextActive]}>Credit / Debit Cards</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Tab Contents */}
                  {onlineSubMethod === "UPI" ? (
                    <View style={styles.upiAppsContainer}>
                      <Text style={styles.subCardInfoLabel}>Select UPI App to Pay:</Text>
                      <View style={styles.upiGrid}>
                        <TouchableOpacity style={styles.upiAppBtn} activeOpacity={0.7}>
                          <View style={[styles.upiDot, { backgroundColor: "#1e3a8a" }]} />
                          <Text style={styles.upiAppName}>Google Pay</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.upiAppBtn} activeOpacity={0.7}>
                          <View style={[styles.upiDot, { backgroundColor: "#5b21b6" }]} />
                          <Text style={styles.upiAppName}>PhonePe</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.upiAppBtn} activeOpacity={0.7}>
                          <View style={[styles.upiDot, { backgroundColor: "#0284c7" }]} />
                          <Text style={styles.upiAppName}>Paytm UPI</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.cardFormContainer}>
                      <Text style={styles.subCardInfoLabel}>Enter Card Details:</Text>
                      <TextInput
                        style={styles.cardInput}
                        placeholder="Card Number (XXXX XXXX XXXX XXXX)"
                        placeholderTextColor="#94a3b8"
                        keyboardType="numeric"
                        maxLength={19}
                        value={mockCardNo}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/\s?/g, "");
                          let formatted = "";
                          for (let i = 0; i < cleaned.length; i++) {
                            if (i > 0 && i % 4 === 0) formatted += " ";
                            formatted += cleaned[i];
                          }
                          setMockCardNo(formatted);
                        }}
                      />
                      <View style={styles.cardInlineRow}>
                        <TextInput
                          style={[styles.cardInput, { flex: 2, marginRight: 8 }]}
                          placeholder="Expiry (MM/YY)"
                          placeholderTextColor="#94a3b8"
                          keyboardType="numeric"
                          maxLength={5}
                          value={mockCardExpiry}
                          onChangeText={(text) => {
                            const cleaned = text.replace(/\/?/g, "");
                            let formatted = cleaned;
                            if (cleaned.length > 2) {
                              formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`;
                            }
                            setMockCardExpiry(formatted);
                          }}
                        />
                        <TextInput
                          style={[styles.cardInput, { flex: 1 }]}
                          placeholder="CVV"
                          placeholderTextColor="#94a3b8"
                          keyboardType="numeric"
                          secureTextEntry={true}
                          maxLength={3}
                          value={mockCardCvv}
                          onChangeText={setMockCardCvv}
                        />
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {!isCodActive && !isOnlineActive && (
            <Text style={{ color: "#64748b", fontSize: 12 }}>No payment options are enabled currently.</Text>
          )}
        </View>

        {/* Order Summary & Bill Details */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Items Subtotal</Text>
            <Text style={styles.summaryVal}>₹{subtotal}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery Charges</Text>
            <Text style={[styles.summaryVal, deliveryFee === 0 && { color: "#16a34a", fontWeight: "700" }]}>
              {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
            </Text>
          </View>
          {nightFee > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Night Delivery Surcharge</Text>
              <Text style={styles.summaryVal}>₹{nightFee}</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Platform Fee</Text>
            <Text style={styles.summaryVal}>₹{platformFee}</Text>
          </View>
          {multiStoreSurcharge > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Multi-Store Surcharge ({uniqueVendorsCount} outlets)</Text>
              <Text style={styles.summaryVal}>₹{multiStoreSurcharge}</Text>
            </View>
          )}
          {discountAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.discountLabel}>Coupon Discount ({couponCode})</Text>
              <Text style={styles.discountVal}>-₹{discountAmount}</Text>
            </View>
          )}
          <View style={[styles.summaryRow, styles.summaryTotalRow]}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalVal}>₹{computedGrandTotal}</Text>
          </View>
        </View>

        {/* Place Order Button */}
        <TouchableOpacity
          style={styles.orderButton}
          onPress={handlePlaceOrder}
          disabled={placingOrder}
        >
          {placingOrder ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.orderButtonText}>
              Place Order ({paymentMethod === "COD" ? "Cash" : "Online"})
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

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

      {/* Razorpay Simulated Modal Overlay */}
      <Modal
        visible={rzpModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setRzpModalOpen(false);
          showCustomAlert("Payment Cancelled", "Your Razorpay transaction was cancelled.", "error");
        }}
      >
        <View style={styles.rzpOverlay}>
          <View style={styles.rzpCard}>
            {/* Header */}
            <View style={styles.rzpHeader}>
              <View style={styles.rzpHeaderBrandRow}>
                <View style={styles.rzpLogoDot} />
                <Text style={styles.rzpBrandName}>{siteName || "Gourmet Hub"}</Text>
              </View>
              <View style={styles.rzpHeaderAmountRow}>
                <Text style={styles.rzpAmountText}>₹{rzpAmount.toFixed(2)}</Text>
                <Text style={styles.rzpTestBadge}>TEST MODE</Text>
              </View>
            </View>

            {/* Keys Validation Indicator */}
            <View style={styles.rzpKeysCard}>
              <Text style={styles.rzpKeysLabel}>Razorpay Order ID: <Text style={styles.rzpKeysVal}>{rzpOrderId || "Generating..."}</Text></Text>
              <Text style={styles.rzpKeysLabel}>Razorpay Key ID: <Text style={styles.rzpKeysVal}>{rzpKeyId || "Dynamic Admin Key"}</Text></Text>
            </View>

            {/* Simulated Steps Progress */}
            {rzpProcessing ? (
              <View style={styles.rzpLoadingBox}>
                <ActivityIndicator size="large" color="#007e6f" />
                <Text style={styles.rzpLoadingText}>{rzpStatusText}</Text>
              </View>
            ) : (
              <View style={styles.rzpContentBox}>
                <Text style={styles.rzpInstruction}>Choose Simulated Payment Method to authorize transaction:</Text>

                <TouchableOpacity 
                  style={styles.rzpPayBtn}
                  onPress={executeRazorpayMockPayment}
                >
                  <Text style={styles.rzpPayBtnText}>Simulate Success Payment</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.rzpCancelBtn}
                  onPress={() => {
                    setRzpModalOpen(false);
                    showCustomAlert("Payment Cancelled", "Razorpay transaction cancelled by user.", "error");
                  }}
                >
                  <Text style={styles.rzpCancelBtnText}>Cancel Payment</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Footer */}
            <View style={styles.rzpFooter}>
              <Text style={styles.rzpSecuredText}>🔒 Razorpay Secured Payment Checkout</Text>
            </View>
          </View>
        </View>
      </Modal>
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
    flex: 1,
    padding: 16
  },
  sectionCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1e293b",
    marginBottom: 12
  },
  addressSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    padding: 12,
    marginBottom: 10
  },
  addressSelectorActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdfa"
  },
  addressLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 8
  },
  addressInfo: {
    flex: 1
  },
  addressLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1e293b"
  },
  addressSub: {
    fontSize: 10.5,
    color: "#64748b",
    marginTop: 2
  },
  addressPhone: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 2
  },
  deleteBtn: {
    padding: 6
  },
  noAddressText: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 18
  },
  newAddressLink: {
    marginTop: 6,
    alignItems: "center"
  },
  newAddressLinkText: {
    fontSize: 12,
    color: "#007e6f",
    fontWeight: "700"
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 6
  },
  pillRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10
  },
  pill: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5
  },
  pillActive: {
    backgroundColor: "#007e6f",
    borderColor: "#007e6f"
  },
  pillText: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "700"
  },
  pillTextActive: {
    color: "#fff"
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    height: 42,
    paddingHorizontal: 12,
    fontSize: 13,
    color: "#1e293b",
    marginBottom: 12
  },
  loaderInputWrapper: {
    position: "relative",
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center"
  },
  inputSpinner: {
    position: "absolute",
    right: 12
  },
  paymentSelector: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    padding: 12,
    marginBottom: 10
  },
  paymentSelectorActive: {
    borderColor: "#007e6f",
    backgroundColor: "#f0fdfa"
  },
  paymentLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  paymentInfo: {
    flex: 1
  },
  paymentName: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  paymentDesc: {
    fontSize: 10.5,
    color: "#64748b",
    marginTop: 2
  },
  onlineSubCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 12,
    marginBottom: 12,
    marginTop: -4
  },
  onlineTabsRow: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    padding: 2,
    marginBottom: 12
  },
  onlineTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6
  },
  onlineTabActive: {
    backgroundColor: "#ffffff",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1
  },
  onlineTabText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b"
  },
  onlineTabTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  subCardInfoLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#475569",
    marginBottom: 8,
    textTransform: "uppercase"
  },
  upiAppsContainer: {
    paddingVertical: 4
  },
  upiGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  upiAppBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    justifyContent: "center"
  },
  upiDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6
  },
  upiAppName: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  cardFormContainer: {
    gap: 8
  },
  cardInput: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    height: 40,
    paddingHorizontal: 12,
    fontSize: 12,
    color: "#1e293b",
    fontWeight: "600"
  },
  cardInlineRow: {
    flexDirection: "row"
  },
  orderButton: {
    backgroundColor: "#007e6f",
    borderRadius: 8,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
    marginBottom: 40
  },
  orderButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800"
  },
  searchWrapper: {
    position: "relative",
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center"
  },
  suggestionsContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginTop: -8,
    marginBottom: 12,
    maxHeight: 180,
    overflow: "scroll",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    zIndex: 1000
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  suggestionText: {
    fontSize: 12,
    color: "#334155",
    flex: 1
  },
  spinner: {
    position: "absolute",
    right: 12
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8
  },
  summaryLabel: {
    fontSize: 12.5,
    color: "#64748b"
  },
  summaryVal: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1e293b"
  },
  discountLabel: {
    fontSize: 12.5,
    color: "#16a34a",
    fontWeight: "600"
  },
  discountVal: {
    fontSize: 12.5,
    color: "#16a34a",
    fontWeight: "700"
  },
  summaryTotalRow: {
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 8,
    marginTop: 8,
    marginBottom: 0
  },
  totalLabel: {
    fontSize: 13.5,
    fontWeight: "900",
    color: "#1e293b"
  },
  totalVal: {
    fontSize: 14.5,
    fontWeight: "900",
    color: "#007e6f"
  },
  rzpOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end"
  },
  rzpCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40
  },
  rzpHeader: {
    backgroundColor: "#0b203a",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16
  },
  rzpHeaderBrandRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  rzpLogoDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#3b82f6",
    marginRight: 8
  },
  rzpBrandName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#ffffff"
  },
  rzpHeaderAmountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10
  },
  rzpAmountText: {
    fontSize: 22,
    fontWeight: "900",
    color: "#ffffff"
  },
  rzpTestBadge: {
    fontSize: 9,
    fontWeight: "800",
    backgroundColor: "#f59e0b",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  rzpKeysCard: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16
  },
  rzpKeysLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#64748b",
    lineHeight: 16
  },
  rzpKeysVal: {
    color: "#0f172a",
    fontWeight: "800"
  },
  rzpLoadingBox: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  rzpLoadingText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "700",
    marginTop: 14,
    textAlign: "center"
  },
  rzpContentBox: {
    gap: 12
  },
  rzpInstruction: {
    fontSize: 12.5,
    color: "#475569",
    lineHeight: 18,
    marginBottom: 8
  },
  rzpPayBtn: {
    backgroundColor: "#3b82f6",
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  rzpPayBtnText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontWeight: "900"
  },
  rzpCancelBtn: {
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    backgroundColor: "#ffffff",
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  rzpCancelBtnText: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "800"
  },
  rzpFooter: {
    alignItems: "center",
    marginTop: 20
  },
  rzpSecuredText: {
    fontSize: 9.5,
    color: "#94a3b8",
    fontWeight: "700"
  }
});
