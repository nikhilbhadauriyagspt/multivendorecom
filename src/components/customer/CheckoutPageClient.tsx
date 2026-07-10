"use client";

import React, { useState, useEffect, useMemo, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  ShoppingBag, 
  MapPin, 
  CreditCard, 
  Check, 
  Loader2, 
  ArrowRight, 
  Ticket, 
  Lock, 
  Sparkles, 
  Smartphone,
  ShieldCheck,
  Mail,
  User,
  AlertCircle,
  Plus,
  X,
  Compass,
  Trash2
} from "lucide-react";
import CustomerHeader from "./CustomerHeader";
import { createOrderAction, createRazorpayOrderAction } from "@/actions/order";
import { verifyCouponAction } from "@/actions/coupon";
import { userLogin, userRegister, sendOtp } from "@/actions/auth";
import { createUserAddressAction, deleteUserAddressAction } from "@/actions/address";

interface Category {
  id: number;
  name: string;
  image?: string | null;
}

interface Vendor {
  id: number;
  storeName: string;
}

interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: string;
  comparePrice: string | null;
  sku: string;
  stock: number;
  status: string;
  images: string[];
  categoryId: number;
  categoryName: string;
  brandName: string;
  vendorName: string;
  offerText: string | null;
  isFlashSale: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  vendorId?: number | null;
}

interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface SystemSettings {
  id: number;
  isMultiVendor: boolean;
  siteName: string;
  isCodActive: boolean;
  isRazorpayActive: boolean;
  razorpayKeyId: string | null;
  razorpayKeySecret: string | null;
}

interface SavedAddress {
  id: number;
  userId: number;
  title: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
}

interface CheckoutPageClientProps {
  session: SessionUser | null;
  categories: Category[];
  vendors: Vendor[];
  products: Product[];
  settings: SystemSettings;
  savedAddresses?: SavedAddress[];
}

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variantSize: string;
  vendorName?: string;
  vendorId?: number | null;
}

export default function CheckoutPageClient({
  session,
  categories,
  vendors,
  products,
  settings,
  savedAddresses = []
}: CheckoutPageClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  // Local storage cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  // Split shippingAddress helper
  const parseAddress = (fullAddr: string) => {
    if (!fullAddr) return { flat: "", street: "", landmark: "" };
    const parts = fullAddr.split(" | ");
    return {
      flat: parts[0] || "",
      street: parts[1] || "",
      landmark: parts[2] ? parts[2].replace("Landmark: ", "") : ""
    };
  };

  // Address Details Form
  const firstAddress = savedAddresses.length > 0 ? savedAddresses[0] : null;
  const initialAddr = firstAddress ? parseAddress(firstAddress.address) : { flat: "", street: "", landmark: "" };

  const [shippingName, setShippingName] = useState(firstAddress ? firstAddress.name : (session?.name || ""));
  const [shippingPhone, setShippingPhone] = useState(firstAddress ? firstAddress.phone : "");
  
  // E-commerce detailed address fields
  const [shippingFlat, setShippingFlat] = useState(initialAddr.flat);
  const [shippingStreet, setShippingStreet] = useState(initialAddr.street);
  const [shippingLandmark, setShippingLandmark] = useState(initialAddr.landmark);

  const [shippingCity, setShippingCity] = useState(firstAddress ? firstAddress.city : "");
  const [shippingPincode, setShippingPincode] = useState(firstAddress ? firstAddress.pincode : "");

  // Saved Addresses State
  const [addresses, setAddresses] = useState<SavedAddress[]>(savedAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    firstAddress ? firstAddress.id : null
  );
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(false);
  const [addressTitle, setAddressTitle] = useState("Home"); // Home, Work, Other

  // Map Picker Modal & Refs
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapLat, setMapLat] = useState<number | null>(firstAddress ? firstAddress.latitude : null);
  const [mapLng, setMapLng] = useState<number | null>(firstAddress ? firstAddress.longitude : null);
  const [geoAddress, setGeoAddress] = useState("");
  const [geoCity, setGeoCity] = useState("");
  const [geoPincode, setGeoPincode] = useState("");
  
  // Map Search input states
  const [mapSearchQuery, setMapSearchQuery] = useState("");
  const [searchingMap, setSearchingMap] = useState(false);
  const [mapSearchResults, setMapSearchResults] = useState<any[]>([]);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [loadingPincode, setLoadingPincode] = useState(false);
  const skipSearchRef = useRef(false);

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setShippingName(addr.name);
    setShippingPhone(addr.phone);
    
    const parsed = parseAddress(addr.address);
    setShippingFlat(parsed.flat);
    setShippingStreet(parsed.street);
    setShippingLandmark(parsed.landmark);

    setShippingCity(addr.city);
    setShippingPincode(addr.pincode);
    setMapLat(addr.latitude);
    setMapLng(addr.longitude);
  };

  const handleSelectNewAddress = () => {
    setSelectedAddressId(null);
    setShippingName(session?.name || "");
    setShippingPhone("");
    setShippingFlat("");
    setShippingStreet("");
    setShippingLandmark("");
    setShippingCity("");
    setShippingPincode("");
    setMapLat(null);
    setMapLng(null);
  };

  const handleDeleteAddress = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this saved location?")) {
      try {
        const res = await deleteUserAddressAction(id);
        if (res.success) {
          setAddresses(prev => prev.filter(addr => addr.id !== id));
          if (selectedAddressId === id) {
            handleSelectNewAddress();
          }
        } else {
          alert(res.error || "Failed to delete address.");
        }
      } catch (err) {
        console.error("Error deleting address:", err);
        alert("An error occurred while deleting the address.");
      }
    }
  };

  // Fetch city, locality and coordinates from Pincode
  const fetchDetailsFromPincode = async (pincode: string) => {
    if (!/^[0-9]{6}$/.test(pincode.trim())) return;
    setLoadingPincode(true);
    
    if (googleMapsApiKey && typeof window !== "undefined" && (window as any).google) {
      try {
        const google = (window as any).google;
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ address: pincode, componentRestrictions: { country: "in" } }, (results: any, status: any) => {
          if (status === "OK" && results && results[0]) {
            const result = results[0];
            const loc = result.geometry.location;
            const lat = loc.lat();
            const lng = loc.lng();
            
            // Set coordinates
            setMapLat(lat);
            setMapLng(lng);
            
            // Extract details
            let city = "";
            let locality = "";
            if (result.address_components) {
              for (const comp of result.address_components) {
                if (comp.types.includes("locality") || comp.types.includes("administrative_area_level_2")) {
                  city = comp.long_name;
                }
                if (comp.types.includes("sublocality") || comp.types.includes("neighborhood") || comp.types.includes("sublocality_level_1")) {
                  locality = comp.long_name;
                }
              }
            }
            if (city) {
              setShippingCity(city);
            }
            if (locality) {
              setShippingStreet(prev => prev.trim() ? prev : locality);
            }
            
            // Update geoAddress if map was loaded or for fallback
            const display = result.formatted_address || "";
            setGeoAddress(display.split(",").slice(0, 3).join(","));
            setGeoCity(city);
            setGeoPincode(pincode);
          }
          setLoadingPincode(false);
        });
      } catch (e) {
        console.error("Google Pincode Geocode failed", e);
        setLoadingPincode(false);
      }
      return;
    }

    // Fallback: India Post Pin Code API
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode.trim()}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data[0] && data[0].Status === "Success" && data[0].PostOffice && data[0].PostOffice[0]) {
          const po = data[0].PostOffice[0];
          const calculatedCity = po.District || po.Division || po.Circle || "";
          setShippingCity(calculatedCity);
          
          const locality = po.Name || "";
          setShippingStreet(prev => prev.trim() ? prev : locality);
          
          setGeoCity(calculatedCity);
          setGeoPincode(pincode);
          setGeoAddress(`${locality}, ${calculatedCity}`);

          // Try to get coordinates using Nominatim
          const osmRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&postalcode=${pincode}&countrycodes=in&limit=1`);
          if (osmRes.ok) {
            const osmData = await osmRes.json();
            if (osmData && osmData[0]) {
              setMapLat(parseFloat(osmData[0].lat));
              setMapLng(parseFloat(osmData[0].lon));
            }
          }
        }
      }
    } catch (e) {
      console.error("Pincode fallback lookup failed", e);
    } finally {
      setLoadingPincode(false);
    }
  };

  // Automatically fetch city & locality and update map when pincode changes
  useEffect(() => {
    const pin = shippingPincode.trim();
    if (selectedAddressId === null && /^[0-9]{6}$/.test(pin)) {
      const delayDebounceFn = setTimeout(() => {
        fetchDetailsFromPincode(pin);
      }, 600); // 600ms debounce
      return () => clearTimeout(delayDebounceFn);
    }
  }, [shippingPincode, selectedAddressId]);

  // Coupon System State
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Payment Selection State
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE">(
    settings.isCodActive ? "COD" : "ONLINE"
  );
  
  // Card Inputs
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  // UPI Animation & Status State
  const [upiPaymentStatus, setUpiPaymentStatus] = useState<"idle" | "verifying" | "success" | "error">("idle");

  // Auth Panel States (for logged out users)
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authOtp, setAuthOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);

  // Checkout Placement Stages
  const [checkoutStep, setCheckoutStep] = useState<"billing" | "processing" | "completed">("billing");
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Load cart from LocalStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem("gourmet_hub_cart");
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        // Map products in cart to make sure vendor ID matches database records
        const mapped = parsed.map((item: any) => {
          const dbProd = products.find(p => p.id === item.productId);
          return {
            ...item,
            vendorId: dbProd ? (dbProd.vendorId ?? null) : null // Map product's actual vendor relationship
          };
        });
        setCart(mapped);
      } catch (e) {
        console.error("Cart loading error:", e);
      }
    }
  }, [products]);

  // Sync shipping name when session updates
  useEffect(() => {
    if (session?.name && savedAddresses.length === 0) {
      setShippingName(session.name);
    }
  }, [session, savedAddresses]);

  // Load Leaflet or Google Maps Script dynamically when Map Modal is triggered
  useEffect(() => {
    if (showMapModal) {
      if (googleMapsApiKey) {
        if (!document.getElementById("google-maps-js")) {
          const script = document.createElement("script");
          script.id = "google-maps-js";
          script.src = `https://maps.googleapis.com/maps/api/js?key=${googleMapsApiKey}&libraries=places`;
          script.onload = () => setMapLoaded(true);
          script.onerror = () => alert("Failed to load Google Maps library.");
          document.body.appendChild(script);
        } else {
          setMapLoaded(true);
        }
      } else {
        if (!document.getElementById("leaflet-css")) {
          const link = document.createElement("link");
          link.id = "leaflet-css";
          link.rel = "stylesheet";
          link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
          document.head.appendChild(link);
        }
        
        if (!document.getElementById("leaflet-js")) {
          const script = document.createElement("script");
          script.id = "leaflet-js";
          script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
          script.onload = () => setMapLoaded(true);
          script.onerror = () => alert("Failed to load map library.");
          document.body.appendChild(script);
        } else {
          setMapLoaded(true);
        }
      }
    }
  }, [showMapModal, googleMapsApiKey]);

  // Trigger geocoding helper
  const triggerGeocode = async (lat: number, lng: number) => {
    if (googleMapsApiKey && typeof window !== "undefined" && (window as any).google) {
      try {
        const google = (window as any).google;
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results: any, status: any) => {
          if (status === "OK" && results && results[0]) {
            const result = results[0];
            const display = result.formatted_address || "";
            
            let city = "";
            let pincode = "";
            if (result.address_components) {
              for (const comp of result.address_components) {
                if (comp.types.includes("locality") || comp.types.includes("administrative_area_level_2")) {
                  city = comp.long_name;
                }
                if (comp.types.includes("postal_code")) {
                  pincode = comp.long_name;
                }
              }
            }
            
            setGeoAddress(display.split(",").slice(0, 3).join(","));
            setGeoCity(city);
            setGeoPincode(pincode);
          }
        });
      } catch (e) {
        console.error("Google Geocode failed", e);
      }
      return;
    }

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.address) {
          const display = data.display_name || "";
          const city = data.address.city || data.address.town || data.address.state_district || "";
          const pincode = data.address.postcode || "";
          
          setGeoAddress(display.split(",").slice(0, 3).join(","));
          setGeoCity(city);
          setGeoPincode(pincode);
        }
      }
    } catch (e) {
      console.error("OSM Nominatim Geocode failed", e);
    }
  };

  // Sync map center and marker when mapLat/mapLng change (e.g. from Search)
  useEffect(() => {
    if (mapRef.current && markerRef.current && mapLat && mapLng) {
      if (googleMapsApiKey && typeof window !== "undefined" && (window as any).google) {
        const currentCenter = mapRef.current.getCenter();
        const centerLat = currentCenter ? currentCenter.lat() : 0;
        const centerLng = currentCenter ? currentCenter.lng() : 0;
        if (Math.abs(centerLat - mapLat) > 0.0001 || Math.abs(centerLng - mapLng) > 0.0001) {
          mapRef.current.setCenter({ lat: mapLat, lng: mapLng });
          markerRef.current.setPosition({ lat: mapLat, lng: mapLng });
          triggerGeocode(mapLat, mapLng);
        }
      } else {
        const currentCenter = mapRef.current.getCenter();
        if (Math.abs(currentCenter.lat - mapLat) > 0.0001 || Math.abs(currentCenter.lng - mapLng) > 0.0001) {
          mapRef.current.setView([mapLat, mapLng], 14);
          markerRef.current.setLatLng([mapLat, mapLng]);
          triggerGeocode(mapLat, mapLng);
        }
      }
    }
  }, [mapLat, mapLng, googleMapsApiKey]);

  // Search Address Geocoder (fetches suggestions)
  const handleSearchLocation = async () => {
    if (!mapSearchQuery.trim()) {
      setMapSearchResults([]);
      return;
    }
    setSearchingMap(true);

    if (googleMapsApiKey && typeof window !== "undefined" && (window as any).google) {
      try {
        const google = (window as any).google;
        const autocompleteService = new google.maps.places.AutocompleteService();
        
        autocompleteService.getPlacePredictions(
          {
            input: mapSearchQuery,
            componentRestrictions: { country: "in" },
          },
          (predictions: any, status: any) => {
            setSearchingMap(false);
            if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
              const results = predictions.map((pred: any) => ({
                display_name: pred.description,
                place_id: pred.place_id,
                isGoogle: true
              }));
              setMapSearchResults(results);
            } else {
              setMapSearchResults([]);
            }
          }
        );
      } catch (e) {
        console.error("Google autocomplete failed:", e);
        setSearchingMap(false);
      }
      return;
    }

    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(mapSearchQuery)}&limit=6&addressdetails=1&countrycodes=in`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          setMapSearchResults(data);
        } else {
          setMapSearchResults([]);
          alert("No match found for '" + mapSearchQuery + "'. Please write a more specific area or society name.");
        }
      }
    } catch (e) {
      console.error("Search location error:", e);
    } finally {
      setSearchingMap(false);
    }
  };

  // Detect live GPS location
  const handleDetectLiveLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        skipSearchRef.current = true;
        setMapLat(lat);
        setMapLng(lng);
        setDetectingLocation(false);
        setMapSearchQuery("Current Location Point");
        setMapSearchResults([]);
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("Unable to access current location GPS. Please check browser permissions.");
        setDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Trigger geosearch automatically on-type (Debounced autocomplete)
  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    const trimmed = mapSearchQuery.trim();
    if (trimmed.length > 2 && trimmed !== "Current Location Point" && trimmed !== "Geolocated Point" && !trimmed.startsWith("Flat/House No. ")) {
      const delayDebounceFn = setTimeout(() => {
        handleSearchLocation();
      }, 500); // 500ms delay

      return () => clearTimeout(delayDebounceFn);
    } else if (trimmed.length <= 2) {
      setMapSearchResults([]);
    }
  }, [mapSearchQuery]);

  // Initialize Map container once loaded
  useEffect(() => {
    let mapInstance: any = null;
    let googleMarker: any = null;
    
    if (showMapModal && mapLoaded && typeof window !== "undefined") {
      const initLat = mapLat || 28.6139; // Default to New Delhi
      const initLng = mapLng || 77.2090;
      
      const container = document.getElementById("map-container");
      if (container && !container.classList.contains("map-initialized")) {
        container.classList.add("map-initialized");
        
        if (googleMapsApiKey && (window as any).google) {
          const google = (window as any).google;
          
          mapInstance = new google.maps.Map(container, {
            center: { lat: initLat, lng: initLng },
            zoom: 14,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false
          });
          mapRef.current = mapInstance;
          
          googleMarker = new google.maps.Marker({
            position: { lat: initLat, lng: initLng },
            map: mapInstance,
            draggable: true
          });
          markerRef.current = googleMarker;
          
          const reverseGeocode = async (lat: number, lng: number) => {
            setMapLat(lat);
            setMapLng(lng);
            await triggerGeocode(lat, lng);
          };
          
          reverseGeocode(initLat, initLng);
          
          googleMarker.addListener("dragend", () => {
            const pos = googleMarker.getPosition();
            if (pos) {
              reverseGeocode(pos.lat(), pos.lng());
            }
          });
          
          mapInstance.addListener("click", (e: any) => {
            if (e.latLng) {
              googleMarker.setPosition(e.latLng);
              reverseGeocode(e.latLng.lat(), e.latLng.lng());
            }
          });
        } else if ((window as any).L) {
          const L = (window as any).L;
          
          mapInstance = L.map("map-container").setView([initLat, initLng], 14);
          mapRef.current = mapInstance;
          
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; OpenStreetMap'
          }).addTo(mapInstance);

          const marker = L.marker([initLat, initLng], { draggable: true }).addTo(mapInstance);
          markerRef.current = marker;
          
          const reverseGeocode = async (lat: number, lng: number) => {
            setMapLat(lat);
            setMapLng(lng);
            await triggerGeocode(lat, lng);
          };

          // Geocode initial coords
          reverseGeocode(initLat, initLng);

          // Events
          marker.on("dragend", () => {
            const pos = marker.getLatLng();
            reverseGeocode(pos.lat, pos.lng);
          });

          mapInstance.on("click", (e: any) => {
            marker.setLatLng(e.latlng);
            reverseGeocode(e.latlng.lat, e.latlng.lng);
          });
        }
      }
    }

    return () => {
      if (mapInstance) {
        if (googleMapsApiKey && (window as any).google) {
          mapRef.current = null;
          markerRef.current = null;
          const container = document.getElementById("map-container");
          if (container) {
            container.classList.remove("map-initialized");
            container.innerHTML = "";
          }
        } else if (mapInstance.remove) {
          mapInstance.remove();
          mapRef.current = null;
          markerRef.current = null;
          const container = document.getElementById("map-container");
          if (container) container.classList.remove("map-initialized");
        }
      }
    };
  }, [showMapModal, mapLoaded, googleMapsApiKey]);

  // Calculations
  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const cartItemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const shippingFee = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    if (appliedCoupon === "FREESHIP") return 0;
    if (cartSubtotal > 500) return 0; // Free delivery above 500
    return 50; // flat rate
  }, [cartSubtotal, appliedCoupon]);

  const taxAmount = useMemo(() => {
    return Math.round(cartSubtotal * 0.05 * 100) / 100; // Flat 5% GST
  }, [cartSubtotal]);

  const totalAmount = useMemo(() => {
    const total = cartSubtotal + taxAmount + shippingFee - couponDiscount;
    return Math.max(0, Math.round(total * 100) / 100);
  }, [cartSubtotal, taxAmount, shippingFee, couponDiscount]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCouponSuccess(null);

    const code = couponCode.trim().toUpperCase();

    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    if (code === "FREESHIP") {
      setCouponDiscount(shippingFee);
      setAppliedCoupon(code);
      setCouponSuccess("Free Shipping coupon applied successfully!");
      return;
    }

    startTransition(async () => {
      const res = await verifyCouponAction(code) as any;
      if (res.error) {
        setCouponError(res.error);
      } else if (res.success) {
        // Check minimum cart value requirement
        const minVal = res.minCartValue || 0;
        if (cartSubtotal < minVal) {
          setCouponError(`This coupon requires a minimum cart value of ₹${minVal}.`);
          return;
        }

        const type = res.discountType || "PERCENT";
        const val = res.discountValue !== undefined ? res.discountValue : (res.discountPct || 0);

        let discount = 0;
        let successMessage = "";

        if (type === "DELIVERY") {
          discount = shippingFee;
          successMessage = `Coupon ${code} applied successfully! Free Shipping activated (Saved ₹${discount})`;
        } else if (type === "PERCENT") {
          discount = Math.round((cartSubtotal * (val / 100)) * 100) / 100;
          successMessage = `Coupon ${code} applied successfully! You saved ₹${discount.toFixed(0)} (${val}% Off)`;
        } else if (type === "FLAT") {
          discount = Math.min(cartSubtotal, val);
          successMessage = `Coupon ${code} applied successfully! Flat ₹${discount} OFF applied`;
        }

        setCouponDiscount(discount);
        setAppliedCoupon(code);
        setCouponSuccess(successMessage);
      }
    });
  };

  // Remove coupon handler
  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponCode("");
    setCouponSuccess(null);
    setCouponError(null);
  };

  // Auth: Request OTP
  const handleRequestOtp = async () => {
    if (!authEmail || !authEmail.includes("@")) {
      setAuthError("Please enter a valid email address first.");
      return;
    }
    setSendingOtp(true);
    setAuthError(null);
    try {
      const res = await sendOtp(authEmail.trim());
      if (res.error) {
        setAuthError(res.error);
      } else {
        setOtpSent(true);
        setAuthSuccess("Verification OTP sent to email!");
      }
    } catch (e) {
      setAuthError("Failed to dispatch verification email.");
    } finally {
      setSendingOtp(false);
    }
  };

  // Auth: Submit Login or Registration
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (authMode === "login") {
      if (!authEmail || !authPassword) {
        setAuthError("Please fill in all email and password fields.");
        return;
      }

      startTransition(async () => {
        const formData = new FormData();
        formData.append("email", authEmail.trim());
        formData.append("password", authPassword);

        const res = await userLogin(null, formData);
        if (res?.error) {
          setAuthError(res.error);
        } else {
          setAuthSuccess("Successfully logged in! Reloading...");
          window.location.reload();
        }
      });
    } else {
      if (!authName || !authEmail || !authPassword || !authOtp) {
        setAuthError("Name, Email, Password and Verification OTP are required.");
        return;
      }

      startTransition(async () => {
        const formData = new FormData();
        formData.append("name", authName.trim());
        formData.append("email", authEmail.trim());
        formData.append("password", authPassword);
        formData.append("phone", authPhone.trim());
        formData.append("otp", authOtp.trim());

        const res = await userRegister(null, formData);
        if (res?.error) {
          setAuthError(res.error);
        } else {
          setAuthSuccess("Account registered successfully! Logging in...");
          window.location.reload();
        }
      });
    }
  };

  // Load Razorpay script dynamically
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Order validation and submission
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const errors: { [key: string]: string } = {};
    if (!shippingName.trim()) errors.name = "Full name is required.";
    if (!shippingPhone.trim()) errors.phone = "Phone number is required.";
    else if (!/^\+?[0-9]{10,14}$/.test(shippingPhone.trim())) errors.phone = "Invalid phone number.";
    if (!shippingFlat.trim()) errors.flat = "Flat / House No / Building is required.";
    if (!shippingStreet.trim()) errors.street = "Street / Area / Locality is required.";
    if (!shippingCity.trim()) errors.city = "City name is required.";
    if (!shippingPincode.trim()) errors.pincode = "Pincode is required.";
    else if (!/^[0-9]{6}$/.test(shippingPincode.trim())) errors.pincode = "Enter a valid 6-digit Pincode.";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (paymentMethod === "ONLINE") {
      setCheckoutStep("processing");
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setCheckoutStep("billing");
        alert("Failed to load Razorpay payment SDK. Check your internet connection.");
        return;
      }

      // Create Razorpay Order in backend
      const res = await createRazorpayOrderAction(totalAmount);
      if (res.error) {
        setCheckoutStep("billing");
        alert(res.error);
        return;
      }

      const options = {
        key: res.keyId,
        amount: res.amount,
        currency: res.currency,
        name: settings.siteName || "GourmetHub",
        description: "Secure Checkout Payment",
        order_id: res.orderId,
        handler: async function (response: any) {
          submitOrderToDatabase(response.razorpay_payment_id);
        },
        prefill: {
          name: shippingName,
          contact: shippingPhone,
          email: session?.email || ""
        },
        theme: {
          color: "#007e6f"
        },
        modal: {
          ondismiss: function () {
            setCheckoutStep("billing");
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } else {
      submitOrderToDatabase();
    }
  };

  const submitOrderToDatabase = (transactionId?: string) => {
    setCheckoutStep("processing");

    startTransition(async () => {
      // Map cart items to CreateOrderItemInput
      const orderItems = cart.map(item => ({
        productId: item.productId,
        vendorId: item.vendorId || null,
        quantity: item.quantity,
        price: item.price
      }));

      const fullAddressStr = `${shippingFlat} | ${shippingStreet}${shippingLandmark ? ` | Landmark: ${shippingLandmark}` : ""}`;

      // Save to profile database if enabled
      if (saveAddressToProfile && session) {
        try {
          await createUserAddressAction({
            userId: session.id,
            title: addressTitle,
            name: shippingName,
            phone: shippingPhone,
            address: fullAddressStr,
            city: shippingCity,
            pincode: shippingPincode,
            latitude: mapLat,
            longitude: mapLng
          });
        } catch (e) {
          console.error("Failed to save address to profile:", e);
        }
      }

      const fullAddress = `${shippingName} | Phone: ${shippingPhone} | ${fullAddressStr}, ${shippingCity} - ${shippingPincode}`;

      const res = await createOrderAction({
        customerId: session!.id,
        totalAmount,
        shippingAddress: fullAddress,
        items: orderItems,
        paymentMethod: paymentMethod === "COD" ? "COD" : "Online Razorpay",
        transactionId
      });

      if (res.error) {
        setCheckoutStep("billing");
        alert(res.error);
      } else {
        // Order success!
        setCheckoutStep("completed");
        // Clear cart from local storage
        localStorage.removeItem("gourmet_hub_cart");
        setTimeout(() => {
          router.push(`/my-orders?success=true&orderId=${res.orderId}`);
        }, 1500);
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <CustomerHeader
        session={session}
        categories={categories}
        vendors={vendors}
        products={products}
        cartItemCount={cartItemCount}
        cartSubtotal={cartSubtotal}
        onCartOpen={() => setCartOpen(true)}
      />

      {/* Main Checkout Area */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 py-8 md:py-12">
        
        {/* Step tracker (Billing ➜ Success) */}
        <div className="flex items-center justify-center gap-2 mb-10 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span className={`${checkoutStep === "billing" ? "text-[#007e6f] font-extrabold" : "text-slate-500"}`}>1. Shipping & Billing</span>
          <ArrowRight size={14} />
          <span className={`${checkoutStep === "processing" ? "text-[#007e6f] font-extrabold animate-pulse" : ""}`}>2. Verification</span>
          <ArrowRight size={14} />
          <span className={`${checkoutStep === "completed" ? "text-[#007e6f] font-extrabold" : ""}`}>3. Success</span>
        </div>

        {/* Empty Cart Warning state */}
        {cart.length === 0 && checkoutStep === "billing" ? (
          <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-12 text-center max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <ShoppingBag size={24} />
            </div>
            <h2 className="text-lg font-bold text-slate-800">Your Cart is Empty</h2>
            <p className="text-slate-400 text-xs mt-1 max-w-[320px] mx-auto leading-relaxed">
              Add some products from our marketplace catalog before trying to checkout.
            </p>
            <button
              onClick={() => router.push("/shop")}
              className="mt-6 inline-flex items-center gap-1 px-5 py-2.5 bg-[#007e6f] hover:bg-[#00665a] text-white text-xs font-bold rounded-md shadow-sm transition cursor-pointer"
            >
              Continue Shopping
              <ArrowRight size={14} />
            </button>
          </div>
        ) : checkoutStep === "processing" ? (
          /* Processing Screen Overlay style */
          <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-12 text-center max-w-lg mx-auto space-y-6">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-slate-100" />
              <div className="absolute inset-0 rounded-full border-4 border-[#007e6f] border-t-transparent animate-spin" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-slate-800">Securing Transaction...</h2>
              <p className="text-slate-400 text-xs max-w-[320px] mx-auto leading-relaxed">
                Establishing handshake with payment gateways and registering order logs. Please do not close or reload.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-md p-4 text-left text-xs space-y-1.5 max-w-xs mx-auto">
              <div className="flex justify-between font-medium text-slate-500">
                <span>Net Payable:</span>
                <span className="font-bold text-slate-800">₹{totalAmount}</span>
              </div>
              <div className="flex justify-between font-medium text-slate-500">
                <span>Payment Mode:</span>
                <span className="font-bold text-[#007e6f]">{paymentMethod}</span>
              </div>
            </div>
          </div>
        ) : checkoutStep === "completed" ? (
          /* Success Screen */
          <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-12 text-center max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
              <Check size={28} className="stroke-[3]" />
            </div>
            <h2 className="text-lg font-bold text-slate-800">Order Placed Successfully!</h2>
            <p className="text-slate-400 text-xs max-w-[340px] mx-auto leading-relaxed">
              Your order has been logged. We have notified the store merchant partners to begin packaging and dispatch.
            </p>
            <p className="text-[#007e6f] text-xs font-bold animate-pulse pt-2">
              Redirecting to Purchase History...
            </p>
          </div>
        ) : !session ? (
          /* Logged out: Authenticate first */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left side: Beautiful Split login */}
            <div className="lg:col-span-7 bg-white border border-slate-200/60 shadow-sm rounded-lg p-6 md:p-8 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h1 className="text-lg font-bold text-slate-800 tracking-tight">Checkout Authentication</h1>
                <p className="text-slate-400 text-xs mt-0.5">Please sign in or register a new customer profile to place orders.</p>
              </div>

              {/* Toggler */}
              <div className="flex bg-slate-100 p-1 rounded-md max-w-xs">
                <button
                  onClick={() => { setAuthMode("login"); setAuthError(null); }}
                  className={`flex-1 py-1.5 rounded text-xs font-bold transition cursor-pointer ${authMode === "login" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => { setAuthMode("register"); setAuthError(null); }}
                  className={`flex-1 py-1.5 rounded text-xs font-bold transition cursor-pointer ${authMode === "register" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  New Account
                </button>
              </div>

              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>{authError}</span>
                </div>
              )}

              {authSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold">
                  {authSuccess}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === "register" && (
                  <>
                    {/* Name */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Full Name</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <User size={14} />
                        </span>
                        <input
                          type="text"
                          required
                          placeholder="John Doe"
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]"
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Phone Number (Optional)</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <Smartphone size={14} />
                        </span>
                        <input
                          type="tel"
                          placeholder="e.g. +91 9876543210"
                          value={authPhone}
                          onChange={(e) => setAuthPhone(e.target.value)}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Email */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Mail size={14} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="name@email.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full text-xs text-slate-900 border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]"
                    />
                  </div>
                </div>

                {authMode === "register" && (
                  /* OTP Verification Row */
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Verify Email via OTP</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required={authMode === "register"}
                        placeholder="6-digit OTP code"
                        value={authOtp}
                        onChange={(e) => setAuthOtp(e.target.value)}
                        className="flex-1 text-xs text-slate-900 border border-slate-200 rounded-md px-3 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f] tracking-widest font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleRequestOtp}
                        disabled={sendingOtp}
                        className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white text-xs font-bold rounded-md transition cursor-pointer"
                      >
                        {sendingOtp ? <Loader2 size={14} className="animate-spin" /> : otpSent ? "Resend" : "Send OTP"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Password */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Password</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Lock size={14} />
                    </span>
                    <input
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full text-xs text-slate-900 border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full py-2.5 bg-[#007e6f] hover:bg-[#00665a] text-white text-xs font-bold rounded-md shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                >
                  {isPending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : authMode === "login" ? (
                    "Login and Continue"
                  ) : (
                    "Register and Continue"
                  )}
                </button>
              </form>
            </div>

            {/* Right side: Simple preview */}
            <div className="lg:col-span-5 bg-white border border-slate-200/60 shadow-sm rounded-lg p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Order Summary ({cartItemCount} items)</h3>
              <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={`${item.productId}-${item.variantSize}`} className="py-3 flex items-center gap-3">
                    <img
                      src={item.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop&q=80"}
                      alt={item.name}
                      className="w-10 h-10 object-cover rounded bg-slate-50 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-slate-800 truncate">{item.name}</h4>
                      <span className="text-[10px] text-slate-400 font-medium">Qty: {item.quantity} | Size: {item.variantSize}</span>
                    </div>
                    <span className="text-xs font-bold text-slate-700 flex-shrink-0">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-100 pt-4 space-y-2 text-xs">
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>Cart Subtotal</span>
                  <span>₹{cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>GST/Tax (5%)</span>
                  <span>₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>Estimated Shipping</span>
                  <span>{shippingFee === 0 ? "FREE" : `₹${shippingFee.toFixed(2)}`}</span>
                </div>
                <div className="border-t border-slate-100 pt-3 flex justify-between font-extrabold text-slate-800 text-sm">
                  <span>Grand Total</span>
                  <span>₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Logged In: Normal Checkout Form */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-6">
              {/* Shipping Address Container */}
              <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-6 md:p-8 space-y-5">
                <div className="flex items-center gap-2 border-b border-slate-150 pb-3">
                  <MapPin size={18} className="text-[#007e6f]" />
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">1. Delivery Address</h3>
                  
                  <button
                    type="button"
                    onClick={() => { setShowMapModal(true); setMapLoaded(false); }}
                    className="ml-auto flex items-center gap-1.5 bg-[#007e6f]/5 hover:bg-[#007e6f]/10 text-[#007e6f] font-extrabold text-[10px] uppercase tracking-wider px-3 py-2 rounded transition cursor-pointer select-none border border-[#007e6f]/15"
                  >
                    <MapPin size={12} />
                    Locate on Map
                  </button>
                </div>

                {/* Saved Locations Selector */}
                {addresses.length > 0 && (
                  <div className="space-y-2 pb-3 border-b border-slate-100">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Use Saved Location</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          onClick={() => handleSelectSavedAddress(addr)}
                          className={`p-3 border rounded-lg cursor-pointer transition select-none flex flex-col justify-between h-24 ${
                            selectedAddressId === addr.id
                              ? "border-[#007e6f] bg-[#007e6f]/5 text-[#007e6f]"
                              : "border-slate-250 hover:bg-slate-50 text-slate-650"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[8px] uppercase tracking-wider bg-slate-100 px-1.5 py-0.5 rounded text-slate-550 border border-slate-200">
                              {addr.title || "Home"}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {selectedAddressId === addr.id && <Check size={12} className="text-[#007e6f]" />}
                              <button
                                type="button"
                                onClick={(e) => handleDeleteAddress(e, addr.id)}
                                className="text-slate-400 hover:text-rose-600 transition p-0.5 hover:bg-slate-100 rounded cursor-pointer"
                                title="Delete address"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                          <div className="mt-1 min-w-0">
                            <p className="text-[10px] font-bold truncate text-slate-800">{addr.name}</p>
                            <p className="text-[9px] text-slate-400 truncate mt-0.5">{addr.address}</p>
                          </div>
                        </div>
                      ))}

                      {/* Select New Address Card */}
                      <div
                        onClick={handleSelectNewAddress}
                        className={`p-3 border border-dashed rounded-lg cursor-pointer transition select-none flex flex-col items-center justify-center h-24 gap-1 ${
                          selectedAddressId === null
                            ? "border-[#007e6f] bg-[#007e6f]/5 text-[#007e6f]"
                            : "border-slate-300 hover:bg-slate-50 text-slate-500"
                        }`}
                      >
                        <Plus size={16} />
                        <span className="text-[9px] font-black uppercase tracking-wider">New Location</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Recipient Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe"
                      value={shippingName}
                      onChange={(e) => {
                        setShippingName(e.target.value);
                        setSelectedAddressId(null); // Clear active card if user edits
                      }}
                      className={`w-full text-xs text-slate-900 border ${formErrors.name ? "border-rose-500" : "border-slate-200"} rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]`}
                    />
                    {formErrors.name && <p className="text-[10px] font-semibold text-rose-600">{formErrors.name}</p>}
                  </div>

                  {/* Phone */}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Contact Number</label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      value={shippingPhone}
                      onChange={(e) => {
                        setShippingPhone(e.target.value);
                        setSelectedAddressId(null);
                      }}
                      className={`w-full text-xs text-slate-900 border ${formErrors.phone ? "border-rose-500" : "border-slate-200"} rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]`}
                    />
                    {formErrors.phone && <p className="text-[10px] font-semibold text-rose-600">{formErrors.phone}</p>}
                  </div>

                  {/* Flat / House / Building */}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Flat / House No / Building Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Flat 101, Block A, Sunshine Apartments"
                      value={shippingFlat}
                      onChange={(e) => {
                        setShippingFlat(e.target.value);
                        setSelectedAddressId(null);
                      }}
                      className={`w-full text-xs text-slate-900 border ${formErrors.flat ? "border-rose-500" : "border-slate-200"} rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]`}
                    />
                    {formErrors.flat && <p className="text-[10px] font-semibold text-rose-600">{formErrors.flat}</p>}
                  </div>

                  {/* Street / Area / Locality */}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Street / Area / Locality</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder={loadingPincode ? "Fetching Area/Locality..." : "e.g. 12th Cross Street, Sector 4, HSR Layout"}
                        disabled={loadingPincode}
                        value={shippingStreet}
                        onChange={(e) => {
                          setShippingStreet(e.target.value);
                          setSelectedAddressId(null);
                        }}
                        className={`w-full text-xs text-slate-900 border ${formErrors.street ? "border-rose-500" : "border-slate-200"} rounded-md px-3.5 py-2.5 ${loadingPincode ? "bg-slate-50 pr-10" : ""} focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]`}
                      />
                      {loadingPincode && (
                        <div className="absolute inset-y-0 right-3 flex items-center">
                          <Loader2 className="animate-spin text-[#007e6f]" size={14} />
                        </div>
                      )}
                    </div>
                    {formErrors.street && <p className="text-[10px] font-semibold text-rose-600">{formErrors.street}</p>}
                  </div>

                  {/* Landmark */}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Landmark (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Near ICICI Bank ATM"
                      value={shippingLandmark}
                      onChange={(e) => {
                        setShippingLandmark(e.target.value);
                        setSelectedAddressId(null);
                      }}
                      className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]"
                    />
                  </div>

                  {/* City */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">City</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder={loadingPincode ? "Fetching City..." : "e.g. New Delhi"}
                        disabled={loadingPincode}
                        value={shippingCity}
                        onChange={(e) => {
                          setShippingCity(e.target.value);
                          setSelectedAddressId(null);
                        }}
                        className={`w-full text-xs text-slate-900 border ${formErrors.city ? "border-rose-500" : "border-slate-200"} rounded-md px-3.5 py-2.5 ${loadingPincode ? "bg-slate-50 pr-10" : ""} focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]`}
                      />
                      {loadingPincode && (
                        <div className="absolute inset-y-0 right-3 flex items-center">
                          <Loader2 className="animate-spin text-[#007e6f]" size={14} />
                        </div>
                      )}
                    </div>
                    {formErrors.city && <p className="text-[10px] font-semibold text-rose-600">{formErrors.city}</p>}
                  </div>

                  {/* Pincode */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Pincode</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 110001"
                      value={shippingPincode}
                      onChange={(e) => {
                        setShippingPincode(e.target.value);
                        setSelectedAddressId(null);
                      }}
                      className={`w-full text-xs text-slate-900 border ${formErrors.pincode ? "border-rose-500" : "border-slate-200"} rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]`}
                    />
                    {formErrors.pincode && <p className="text-[10px] font-semibold text-rose-600">{formErrors.pincode}</p>}
                  </div>

                  {/* Save to Profile Checkbox */}
                  {selectedAddressId === null && session && (
                    <div className="sm:col-span-2 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4">
                      <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={saveAddressToProfile}
                          onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                          className="w-3.5 h-3.5 rounded border-slate-350 text-[#007e6f] focus:ring-[#007e6f] cursor-pointer"
                        />
                        Save this location address to my profile
                      </label>

                      {saveAddressToProfile && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Label as:</span>
                          <div className="flex gap-1.5">
                            {["Home", "Work", "Other"].map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setAddressTitle(t)}
                                className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded border transition ${
                                  addressTitle === t
                                    ? "bg-[#007e6f]/10 border-[#007e6f] text-[#007e6f] font-black"
                                    : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>

              {/* Payment Methods Container */}
              <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-2 border-b border-slate-150 pb-3">
                  <CreditCard size={18} className="text-[#007e6f]" />
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">2. Payment Method</h3>
                </div>

                {/* Gateway Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {settings.isCodActive && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("COD")}
                      className={`flex flex-col items-center justify-center p-5 border rounded-md transition gap-1.5 cursor-pointer hover:bg-slate-50 ${paymentMethod === "COD" ? "border-[#007e6f] bg-emerald-50/20 text-[#007e6f]" : "border-slate-200 text-slate-500"}`}
                    >
                      <ShoppingBag size={20} />
                      <span className="text-[10px] font-extrabold uppercase tracking-wider">Cash on Delivery (COD)</span>
                    </button>
                  )}

                  {settings.isRazorpayActive && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("ONLINE")}
                      className={`flex flex-col items-center justify-center p-5 border rounded-md transition gap-1.5 cursor-pointer hover:bg-slate-50 ${paymentMethod === "ONLINE" ? "border-[#007e6f] bg-emerald-50/20 text-[#007e6f]" : "border-slate-200 text-slate-500"}`}
                    >
                      <CreditCard size={20} />
                      <span className="text-[10px] font-extrabold uppercase tracking-wider">Pay Online (Card / UPI / Netbanking)</span>
                    </button>
                  )}

                  {!settings.isCodActive && !settings.isRazorpayActive && (
                    <div className="p-4 bg-rose-50 border border-rose-100 rounded-md text-xs text-rose-700 font-semibold text-center col-span-2">
                      No payment methods are currently active. Please contact administrator support.
                    </div>
                  )}
                </div>

                {/* COD Option View */}
                {paymentMethod === "COD" && settings.isCodActive && (
                  <div className="p-4 bg-emerald-50/30 border border-emerald-100 rounded-md text-xs text-[#00665a] leading-relaxed">
                    <p className="font-bold flex items-center gap-1.5">
                      <ShieldCheck size={16} />
                      No advance payment needed!
                    </p>
                    <p className="mt-1 text-slate-500 font-medium">
                      Pay with cash, cards, or mobile UPI directly to the delivery person once your packet arrives safely at your doorstep.
                    </p>
                  </div>
                )}

                {/* ONLINE Option View */}
                {paymentMethod === "ONLINE" && settings.isRazorpayActive && (
                  <div className="p-4 bg-indigo-50/30 border border-indigo-100 rounded-md text-xs text-indigo-700 leading-relaxed">
                    <p className="font-bold flex items-center gap-1.5">
                      <Lock size={15} className="text-indigo-600" />
                      100% Secure Payment powered by Razorpay
                    </p>
                    <p className="mt-1 text-slate-500 font-medium">
                      Pay with your credit card, debit card, online net banking, wallets, or UPI scan QR. Once you click "Place Order", the secure gateway popup will open to authorize the transaction.
                    </p>
                  </div>
                )}
              </div>
            </form>

            {/* Right side: Billing Summary & Coupon */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Order Items list */}
              <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">Order Items</h3>
                <div className="divide-y divide-slate-100 max-h-[220px] overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={`${item.productId}-${item.variantSize}`} className="py-3 flex items-center gap-3">
                      <img
                        src={item.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop&q=80"}
                        alt={item.name}
                        className="w-10 h-10 object-cover rounded bg-slate-50 flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-800 truncate">{item.name}</h4>
                        <span className="text-[10px] text-slate-400 font-medium">Qty: {item.quantity} | Size: {item.variantSize}</span>
                        {item.vendorName && <span className="text-[9px] text-[#007e6f] font-bold block">{item.vendorName}</span>}
                      </div>
                      <span className="text-xs font-bold text-slate-700 flex-shrink-0">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coupon System */}
              <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Ticket size={15} />
                  Promotional Coupon
                </h3>

                {appliedCoupon ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-md flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Coupon Active</p>
                      <p className="text-xs font-extrabold text-[#00665a]">{appliedCoupon}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs text-rose-600 hover:text-rose-800 font-bold hover:underline cursor-pointer"
                    >
                      Remove Code
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter promo code (e.g. GOURMET50)"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="flex-1 text-xs text-slate-900 border border-slate-200 rounded-md px-3 py-2 focus:border-[#007e6f] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-md transition cursor-pointer"
                    >
                      Apply
                    </button>
                  </form>
                )}

                {couponError && <p className="text-[10px] font-bold text-rose-600">{couponError}</p>}
                {couponSuccess && <p className="text-[10px] font-bold text-emerald-600">{couponSuccess}</p>}

                {/* Quick Hint */}
                {!appliedCoupon && (
                  <div className="text-[9px] text-slate-400 bg-slate-50 border border-slate-100 p-2 rounded leading-tight">
                    <span>💡 Hint: Use <span className="font-bold font-mono text-[#007e6f]">GOURMET50</span> for 50% discount or <span className="font-bold font-mono text-[#007e6f]">FREESHIP</span> to cancel shipping fees.</span>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="bg-white border border-[#007e6f]/20 shadow-sm rounded-lg p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">Billing Details</h3>
                
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>Subtotal ({cartItemCount} items)</span>
                    <span>₹{cartSubtotal.toFixed(2)}</span>
                  </div>

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Promo Discount ({appliedCoupon})</span>
                      <span>-₹{couponDiscount.toFixed(2)}</span>
                    </div>
                  )}

                  {appliedCoupon === "FREESHIP" && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Free Shipping Discount</span>
                      <span>-₹50.00</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>GST / Platform Taxes (5%)</span>
                    <span>₹{taxAmount.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>Shipping Fee</span>
                    <span>{shippingFee === 0 ? "FREE" : `₹${shippingFee.toFixed(2)}`}</span>
                  </div>

                  <div className="border-t border-slate-150 pt-3 flex justify-between font-extrabold text-slate-800 text-sm">
                    <span>Net Payable</span>
                    <span>₹{totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Final Submit button */}
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={isPending || upiPaymentStatus === "verifying"}
                  className="w-full py-3 bg-[#007e6f] hover:bg-[#00665a] disabled:bg-slate-300 text-white text-xs font-bold rounded-md shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer mt-4"
                >
                  <Lock size={13} />
                  {isPending ? (
                    "Placing Order..."
                  ) : upiPaymentStatus === "verifying" ? (
                    "Processing UPI Pay..."
                  ) : (
                    `Authorize payment of ₹${totalAmount.toFixed(2)}`
                  )}
                </button>
              </div>

            </div>

          </div>
        )}

      </main>

      {/* OpenStreetMap Pin Locator Modal */}
      {showMapModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none">
          <div className="bg-white border border-slate-200 shadow-xl rounded-xl max-w-lg w-full overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-150 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MapPin size={16} className="text-[#007e6f]" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Select Delivery Location</span>
              </div>
              <button
                type="button"
                onClick={() => setShowMapModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded text-slate-450 hover:text-slate-700 transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Geosearch Bar */}
            <div className="p-3 border-b border-slate-100 bg-slate-50 relative space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search your street, area, building name..."
                  value={mapSearchQuery}
                  onChange={(e) => {
                    setMapSearchQuery(e.target.value);
                    if (!e.target.value) setMapSearchResults([]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearchLocation();
                    }
                  }}
                  className="flex-1 text-xs text-slate-900 bg-white border border-slate-250 rounded-md px-3 py-2 focus:border-[#007e6f] focus:outline-none focus:ring-1 focus:ring-[#007e6f]"
                />
                <button
                  type="button"
                  onClick={handleSearchLocation}
                  disabled={searchingMap}
                  className="px-4 py-2 bg-[#007e6f] hover:bg-[#00665a] disabled:bg-slate-350 text-white text-xs font-bold rounded-md transition cursor-pointer"
                >
                  {searchingMap ? "Searching..." : "Search"}
                </button>
              </div>

              {/* Suggestions autocomplete dropdown menu */}
              {mapSearchResults.length > 0 && (
                <div className="absolute left-3 right-3 mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-48 overflow-y-auto z-[9999]">
                  {mapSearchResults.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={async () => {
                        if (item.isGoogle) {
                          if (typeof window !== "undefined" && (window as any).google) {
                            const google = (window as any).google;
                            const geocoder = new google.maps.Geocoder();
                            geocoder.geocode({ placeId: item.place_id }, (results: any, status: any) => {
                              if (status === "OK" && results && results[0]) {
                                const loc = results[0].geometry.location;
                                const lat = loc.lat();
                                const lng = loc.lng();
                                skipSearchRef.current = true;
                                setMapLat(lat);
                                setMapLng(lng);
                                setMapSearchQuery(item.display_name);
                                setMapSearchResults([]);
                              } else {
                                alert("Failed to get location details.");
                              }
                            });
                          }
                        } else {
                          const lat = parseFloat(item.lat);
                          const lng = parseFloat(item.lon);
                          skipSearchRef.current = true;
                          setMapLat(lat);
                          setMapLng(lng);
                          setMapSearchQuery(item.display_name);
                          setMapSearchResults([]);
                        }
                      }}
                      className="p-2.5 text-xs text-slate-800 hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer transition text-left"
                    >
                      {item.display_name}
                    </div>
                  ))}
                </div>
              )}

              {/* Live Location / Current Location Detector Button */}
              <button
                type="button"
                onClick={handleDetectLiveLocation}
                disabled={detectingLocation}
                className="w-full py-2 bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass size={14} className={detectingLocation ? "animate-spin" : ""} />
                {detectingLocation ? "Accessing GPS Coordinates..." : "Detect Current Live Location (GPS)"}
              </button>
            </div>

            {/* Map Container */}
            <div className="relative">
              <div id="map-container" className="w-full h-80 bg-slate-100" />
              {!mapLoaded && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                  <Loader2 size={16} className="animate-spin text-[#007e6f]" />
                  <span>Loading maps client...</span>
                </div>
              )}
            </div>

            {/* Geocoded Address Details preview */}
            <div className="p-4 bg-slate-50 border-t border-slate-150 space-y-3">
              <div className="space-y-1">
                <span className="text-[8px] font-black uppercase tracking-wider text-slate-450 block">Detected Location Address</span>
                <p className="text-xs font-bold text-slate-700 leading-normal line-clamp-2">
                  {geoAddress || "Detecting address pin position..."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black uppercase tracking-wider text-slate-450 block">City</span>
                  <span className="font-extrabold text-slate-700">{geoCity || "Auto-detecting"}</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black uppercase tracking-wider text-slate-450 block">Pincode</span>
                  <span className="font-extrabold text-slate-700">{geoPincode || "Auto-detecting"}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!geoAddress) return;
                  setShippingFlat("Flat/House No. "); // Prompt user to fill flat number
                  setShippingStreet(geoAddress);
                  setShippingLandmark("");
                  if (geoCity) setShippingCity(geoCity);
                  if (geoPincode) setShippingPincode(geoPincode);
                  setSelectedAddressId(null); // Clear saved selection since we loaded geocoded manually
                  setShowMapModal(false);
                }}
                disabled={!geoAddress}
                className="w-full py-3 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-350 text-white text-xs font-black uppercase tracking-wider rounded-lg shadow transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check size={14} />
                Confirm and Apply Location
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
