import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  ActivityIndicator,
  Modal,
  Animated,
  Easing
} from "react-native";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import { Category, Product } from "../types";
import { ArrowLeft, Search, X, Sparkles, Store, ChevronRight, Mic, Clock } from "lucide-react-native";

const { width } = Dimensions.get("window");

const VOICE_PHRASES = [
  "spicy noodles",
  "fresh strawberries",
  "organic almond milk",
  "dark chocolate",
  "farm fresh eggs"
];

const CATEGORY_IMAGES: { [key: string]: string } = {
  "fruits-vegetables": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=300",
  "dairy-bakery": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300",
  "snacks-beverages": "https://images.unsplash.com/photo-1568254183919-78a4f43a2877?w=300",
  "meat-seafood": "https://images.unsplash.com/photo-1534177616072-ef7414494522?w=300",
  "bakery": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300",
  "beverages": "https://images.unsplash.com/photo-1527960655-2674472fa145?w=300"
};

export default function SearchScreen({ navigation }: any) {
  const { recentSearches, addRecentSearch, clearRecentSearches } = useApp();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Explorer Selection States
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<number | null>(null);

  // Voice Search States
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<"Listening..." | "Recognizing..." | "Done">("Listening...");
  const [simulatedVoiceText, setSimulatedVoiceText] = useState("");

  // Animations
  const pulseValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(0.6)).current;

  // Pulse animation loop when listening
  useEffect(() => {
    let anim: Animated.CompositeAnimation | null = null;
    if (isListening) {
      pulseValue.setValue(1);
      opacityValue.setValue(0.6);
      
      anim = Animated.loop(
        Animated.parallel([
          Animated.timing(pulseValue, {
            toValue: 2.2,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(opacityValue, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      anim.start();
    } else {
      pulseValue.stopAnimation();
      opacityValue.stopAnimation();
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
                setSearchQuery(randomPhrase);
                handleSearchSubmit(randomPhrase);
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
      setSearchQuery(phrase);
      handleSearchSubmit(phrase);
    }, 600);
  };

  useEffect(() => {
    async function loadCatalog() {
      try {
        const [catData, prodData, vendorsData] = await Promise.all([
          apiRequest("/api/categories"),
          apiRequest("/api/products"),
          apiRequest("/api/vendors").catch(() => [])
        ]);
        setCategories(catData || []);
        setProducts(prodData || []);
        setVendors(vendorsData || []);
        
        // Auto select first parent category
        const parentCats = (catData || []).filter((c: Category) => c.parentId === null);
        if (parentCats.length > 0) {
          setSelectedParentId(parentCats[0].id);
        }
      } catch (err) {
        console.error("Failed to load search catalog:", err);
      } finally {
        setLoading(false);
      }
    }
    loadCatalog();
  }, []);

  const parentCategories = useMemo(() => {
    return categories.filter((c) => c.parentId === null);
  }, [categories]);

  // Subcategories under the selected parent
  const subCategories = useMemo(() => {
    if (!selectedParentId) return [];
    return categories.filter((c) => c.parentId === selectedParentId);
  }, [categories, selectedParentId]);

  // Filter products based on selected parent, subcategory in explorer mode
  const explorerProducts = useMemo(() => {
    if (searchQuery.trim().length > 0) return [];
    
    return products.filter((p) => {
      if (selectedSubId) {
        return p.categoryId === selectedSubId;
      }
      if (selectedParentId) {
        const childIds = categories.filter(c => c.parentId === selectedParentId).map(c => c.id);
        const allowedIds = [selectedParentId, ...childIds];
        return allowedIds.includes(p.categoryId);
      }
      return true;
    });
  }, [products, selectedParentId, selectedSubId, categories, searchQuery]);

  // Autocomplete matching products as suggestions
  const autoSuggestions = useMemo(() => {
    if (searchQuery.trim().length === 0) return [];
    const q = searchQuery.toLowerCase();
    return products.filter(p => 
      p.name.toLowerCase().includes(q) ||
      (p.brandName && p.brandName.toLowerCase().includes(q)) ||
      (p.vendorName && p.vendorName.toLowerCase().includes(q))
    ).slice(0, 10);
  }, [products, searchQuery]);

  // Text search matching vendors/merchants
  const matchingVendors = useMemo(() => {
    if (searchQuery.trim().length === 0) return [];
    return vendors.filter(v => v.storeName.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [vendors, searchQuery]);

  const getCategoryImage = (slug: string) => {
    return CATEGORY_IMAGES[slug] || "https://images.unsplash.com/photo-1542838132-92c53300491e?w=300";
  };

  const handleSearchSubmit = (queryStr: string) => {
    if (queryStr.trim().length === 0) return;
    const trimmed = queryStr.trim();
    addRecentSearch(trimmed);
    navigation.navigate("FilterResults", { searchQuery: trimmed });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007e6f" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      
      {/* Search Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={22} color="#1e293b" />
        </TouchableOpacity>
        
        <View style={styles.searchWrapper}>
          <Search size={18} color="#64748b" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search fresh groceries, meals, shops..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => handleSearchSubmit(searchQuery)}
            returnKeyType="search"
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} style={{ marginRight: 8 }}>
              <X size={18} color="#64748b" />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={startVoiceSearch} style={styles.micInputBtn}>
            <Mic size={18} color="#007e6f" />
          </TouchableOpacity>
        </View>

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
                      transform: [{ scale: pulseValue }],
                      opacity: opacityValue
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
                      setSearchQuery(simulatedVoiceText.trim());
                      handleSearchSubmit(simulatedVoiceText.trim());
                    }
                  }}
                />
                {simulatedVoiceText.trim().length > 0 && (
                  <TouchableOpacity
                    style={styles.voiceSearchBtnInline}
                    onPress={() => {
                      setIsListening(false);
                      setSearchQuery(simulatedVoiceText.trim());
                      handleSearchSubmit(simulatedVoiceText.trim());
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
      </View>

      {/* Main Content Area */}
      {searchQuery.trim().length === 0 ? (
        // DUAL COLUMN EXPLORER (Blinkit / Zepto style)
        <View style={styles.explorerLayout}>
          
          {/* Left Column: Parent Categories */}
          <View style={styles.leftColumn}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 10 }}>
              {parentCategories.map((cat) => {
                const isActive = selectedParentId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.parentTab, isActive && styles.parentTabActive]}
                    onPress={() => {
                      setSelectedParentId(cat.id);
                      setSelectedSubId(null);
                    }}
                    activeOpacity={0.8}
                  >
                    {isActive && <View style={styles.activeIndicator} />}
                    <Image 
                      source={{ uri: getCategoryImage(cat.slug) }} 
                      style={styles.parentTabImage as any} 
                    />
                    <Text 
                      style={[styles.parentTabText, isActive && styles.parentTabTextActive]}
                      numberOfLines={2}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Right Column: Subcategories & Product Cards */}
          <View style={styles.rightColumn}>
            
            {/* Subcategories Horizontal Scroll */}
            {subCategories.length > 0 && (
              <View style={styles.subContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subScroll}>
                  <TouchableOpacity
                    style={[styles.subPill, selectedSubId === null && styles.subPillActive]}
                    onPress={() => setSelectedSubId(null)}
                  >
                    <Text style={[styles.subPillText, selectedSubId === null && styles.subPillTextActive]}>
                      All
                    </Text>
                  </TouchableOpacity>
                  {subCategories.map((sub) => {
                    const isActive = selectedSubId === sub.id;
                    return (
                      <TouchableOpacity
                        key={sub.id}
                        style={[styles.subPill, isActive && styles.subPillActive]}
                        onPress={() => setSelectedSubId(sub.id)}
                      >
                        <Text style={[styles.subPillText, isActive && styles.subPillTextActive]}>
                          {sub.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Products Listing Scroll */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.productsScroll}>
              
              {/* Recent Searches Header Section */}
              {recentSearches.length > 0 && (
                <View style={styles.recentSearchesContainer}>
                  <View style={styles.recentHeader}>
                    <Text style={styles.recentTitle}>Recent Searches</Text>
                    <TouchableOpacity onPress={clearRecentSearches} style={styles.recentClearBtn}>
                      <Text style={styles.recentClearText}>Clear All</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.recentGrid}>
                    {recentSearches.map((query, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.recentPill}
                        onPress={() => {
                          setSearchQuery(query);
                          handleSearchSubmit(query);
                        }}
                      >
                        <Clock size={10} color="#64748b" style={{ marginRight: 4 }} />
                        <Text style={styles.recentPillText} numberOfLines={1}>
                          {query}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.sectionHeader}>
                <Sparkles size={14} color="#007e6f" style={{ marginRight: 4 }} />
                <Text style={styles.sectionTitle}>
                  {selectedSubId 
                    ? categories.find(c => c.id === selectedSubId)?.name 
                    : categories.find(c => c.id === selectedParentId)?.name}
                </Text>
              </View>

              {explorerProducts.length > 0 ? (
                <View style={styles.gridContainer}>
                  {explorerProducts.map((p) => (
                    <TouchableOpacity 
                      key={p.id} 
                      style={styles.productCard}
                      onPress={() => navigation.navigate("ProductDetail", { product: p })}
                      activeOpacity={0.95}
                    >
                      <Image source={{ uri: p.images[0] }} style={styles.productImage as any} />
                      <View style={styles.productInfo}>
                        <Text style={styles.productBrand} numberOfLines={1}>
                          {p.brandName && p.brandName !== "None" ? p.brandName : "Organic"}
                        </Text>
                        <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                        <Text style={styles.productVendorText} numberOfLines={1}>Store: {p.vendorName || "Merchant"}</Text>
                        
                        <View style={styles.priceRow}>
                          <Text style={styles.price}>₹{p.price}</Text>
                          {p.comparePrice && (
                            <Text style={styles.comparePrice}>₹{p.comparePrice}</Text>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyColumn}>
                  <Text style={styles.emptyText}>No items found in this section.</Text>
                </View>
              )}
            </ScrollView>
          </View>

        </View>
      ) : (
        // AUTO-SUGGESTIONS & LIVE MATCHES LIST (Redirects to FilterResultsScreen)
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.suggestionsScroll}>
          
          {/* Direct Search query button */}
          <TouchableOpacity 
            style={styles.directSearchBtn}
            onPress={() => handleSearchSubmit(searchQuery)}
          >
            <Search size={16} color="#007e6f" />
            <Text style={styles.directSearchText}>
              Search for "<Text style={{ fontWeight: "800", color: "#0f172a" }}>{searchQuery}</Text>" in Catalog
            </Text>
            <ChevronRight size={14} color="#64748b" style={{ marginLeft: "auto" }} />
          </TouchableOpacity>

          {/* Matching Stores Row */}
          {matchingVendors.length > 0 && (
            <View style={styles.vendorsContainer}>
              <Text style={styles.sectionHeading}>Merchant Outlets ({matchingVendors.length})</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vendorsScroll}>
                {matchingVendors.map((v) => (
                  <TouchableOpacity
                    key={v.id}
                    style={styles.vendorCard}
                    onPress={() => navigation.navigate("FilterResults", { vendorId: v.id })}
                    activeOpacity={0.8}
                  >
                    <Store size={15} color="#007e6f" />
                    <Text style={styles.vendorName} numberOfLines={1}>
                      {v.storeName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Autocomplete suggestions */}
          <View style={styles.autocompleteWrapper}>
            <Text style={styles.sectionHeading}>Related Suggestions</Text>
            {autoSuggestions.length > 0 ? (
              autoSuggestions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.suggestionItemRow}
                  onPress={() => handleSearchSubmit(item.name)}
                >
                  <Search size={15} color="#94a3b8" style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.suggestionItemText} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.suggestionItemSub} numberOfLines={1}>
                      In {item.brandName || "Organic"} • Sold by {item.vendorName || "Merchant"}
                    </Text>
                  </View>
                  <ChevronRight size={14} color="#cbd5e1" />
                </TouchableOpacity>
              ))
            ) : (
              <View style={styles.emptySuggestions}>
                <Text style={styles.emptySuggestionsText}>No matches found</Text>
                <Text style={styles.emptySuggestionsSub}>Press enter to search anyway.</Text>
              </View>
            )}
          </View>

        </ScrollView>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  header: {
    height: 60,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    marginTop: 40
  },
  backBtn: {
    padding: 6,
    marginRight: 6
  },
  searchWrapper: {
    flex: 1,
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
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#0f172a",
    height: "100%",
    fontWeight: "500"
  },
  explorerLayout: {
    flex: 1,
    flexDirection: "row"
  },
  leftColumn: {
    width: 90,
    backgroundColor: "#f8fafc",
    borderRightWidth: 1,
    borderRightColor: "#f1f5f9"
  },
  parentTab: {
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 6,
    position: "relative",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  parentTabActive: {
    backgroundColor: "#ffffff"
  },
  activeIndicator: {
    position: "absolute",
    left: 0,
    top: 10,
    bottom: 10,
    width: 3.5,
    backgroundColor: "#007e6f",
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3
  },
  parentTabImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    resizeMode: "cover",
    marginBottom: 6
  },
  parentTabText: {
    fontSize: 9.5,
    fontWeight: "600",
    color: "#64748b",
    textAlign: "center"
  },
  parentTabTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  rightColumn: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  subContainer: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    backgroundColor: "#ffffff"
  },
  subScroll: {
    paddingHorizontal: 12,
    gap: 8
  },
  subPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  subPillActive: {
    backgroundColor: "#007e6f",
    borderColor: "#007e6f"
  },
  subPillText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#64748b"
  },
  subPillTextActive: {
    color: "#ffffff",
    fontWeight: "800"
  },
  productsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1e293b"
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10
  },
  productCard: {
    width: "48%",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
    paddingBottom: 8,
    marginBottom: 4
  },
  productImage: {
    width: "100%",
    height: 90,
    resizeMode: "cover"
  },
  productInfo: {
    padding: 8
  },
  productBrand: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase"
  },
  productName: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 1,
    height: 32,
    lineHeight: 15
  },
  productVendorText: {
    fontSize: 9,
    color: "#007e6f",
    fontWeight: "800",
    marginTop: 2
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 4
  },
  price: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#1e293b"
  },
  comparePrice: {
    fontSize: 9,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    fontWeight: "500"
  },
  emptyColumn: {
    paddingVertical: 60,
    alignItems: "center"
  },
  emptyText: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "500"
  },
  suggestionsScroll: {
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  directSearchBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
    marginBottom: 16
  },
  directSearchText: {
    fontSize: 12.5,
    color: "#16a34a",
    fontWeight: "600"
  },
  vendorsContainer: {
    marginBottom: 20
  },
  sectionHeading: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 10
  },
  vendorsScroll: {
    gap: 8
  },
  vendorCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    gap: 6
  },
  vendorName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b"
  },
  autocompleteWrapper: {
    gap: 4
  },
  suggestionItemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  suggestionItemText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1e293b"
  },
  suggestionItemSub: {
    fontSize: 10.5,
    color: "#64748b",
    marginTop: 2,
    fontWeight: "500"
  },
  emptySuggestions: {
    paddingVertical: 40,
    alignItems: "center"
  },
  emptySuggestionsText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748b"
  },
  emptySuggestionsSub: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
    fontWeight: "500"
  },
  micInputBtn: {
    padding: 4,
    marginLeft: 4
  },
  
  // Voice Search animated overlay styles
  voiceModalContainer: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24
  },
  voiceListeningText: {
    fontSize: 22,
    fontWeight: "900",
    color: "#ffffff",
    marginTop: 20
  },
  voiceSubText: {
    fontSize: 12.5,
    color: "#94a3b8",
    marginTop: 6,
    textAlign: "center",
    paddingHorizontal: 20
  },
  voiceWaveContainer: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 30,
    width: "100%"
  },
  micPulseWrapper: {
    width: 100,
    height: 100,
    justifyContent: "center",
    alignItems: "center",
    position: "relative"
  },
  micPulseRing: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(0, 126, 111, 0.4)",
    borderWidth: 2,
    borderColor: "#007e6f"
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
    shadowRadius: 8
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
    fontStyle: "italic"
  },
  voiceSuggestionsTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 12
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
    maxWidth: 320
  },
  voiceSuggestionPill: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  voiceSuggestionPillText: {
    color: "#cbd5e1",
    fontSize: 11.5,
    fontWeight: "600"
  },
  voiceCloseBtn: {
    marginTop: 35,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)"
  },
  voiceCloseBtnText: {
    color: "#94a3b8",
    fontSize: 12.5,
    fontWeight: "700"
  },

  // Recent Searches layout styles
  recentSearchesContainer: {
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  recentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },
  recentTitle: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  recentClearBtn: {
    padding: 2
  },
  recentClearText: {
    fontSize: 10.5,
    color: "#dc2626",
    fontWeight: "800"
  },
  recentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  recentPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: "flex-start"
  },
  recentPillText: {
    fontSize: 11,
    color: "#334155",
    fontWeight: "600"
  }
});
