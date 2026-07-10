import React, { useRef, useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  FlatList,
  Image,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  StatusBar
} from "react-native";
import { ArrowRight, Sparkles, ShieldCheck, Zap } from "lucide-react-native";
import { apiRequest } from "../api";

const { width, height } = Dimensions.get("window");

interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  icon?: any;
  color: string;
  highlight: string;
}

const DEFAULT_SLIDES: SlideItem[] = [
  {
    id: "1",
    title: "Gourmet Selection",
    subtitle: "FRESH & ORGANIC",
    description: "Handpicked premium groceries, farm-fresh dairy, and artisanal baked goods delivered in pristine condition.",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80",
    color: "#007e6f",
    highlight: "Gourmet"
  },
  {
    id: "2",
    title: "Direct From Vendor",
    subtitle: "TRUSTED MARKETPLACE",
    description: "Connect directly with certified local merchants and independent sellers for authentic quality.",
    image: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&q=80",
    color: "#d97706",
    highlight: "Vendor"
  },
  {
    id: "3",
    title: "Lightning Delivery",
    subtitle: "SUPER FAST FULFILLMENT",
    description: "Fresh produce and daily essentials delivered to your doorstep within minutes with contactless safety.",
    image: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=800&q=80",
    color: "#10b981",
    highlight: "Lightning"
  }
];

export default function WelcomeScreen({ navigation }: any) {
  const scrollX = useRef(new Animated.Value(0)).current;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [slides, setSlides] = useState<SlideItem[]>(DEFAULT_SLIDES);
  const [brandName, setBrandName] = useState("Gourmet Hub");
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    async function loadDynamicSettings() {
      try {
        const data = await apiRequest("/api/settings");
        if (data) {
          if (data.siteName) {
            setBrandName(data.siteName);
          }
          if (data.welcomeSlidesJson) {
            const parsed = JSON.parse(data.welcomeSlidesJson);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setSlides(parsed);
            }
          }
        }
      } catch (err) {
        console.log("Failed to load dynamic welcome settings, using defaults:", err);
      }
    }
    loadDynamicSettings();
  }, []);

  const viewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems && viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index || 0);
    }
  }).current;

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      navigation.navigate("Login");
    }
  };

  const renderSlide = ({ item }: { item: SlideItem }) => {
    return (
      <View style={styles.slideWidth}>
        {/* Background Image with top overlay gradient */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: item.image }} style={styles.backgroundImage} />
          <View style={styles.imageOverlay} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {/* Screen Sliding Images */}
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        keyExtractor={(item) => item.id}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false
        })}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={viewConfig}
        scrollEventThrottle={32}
      />

      {/* Gourmet Brand Header */}
      <View style={styles.brandHeader}>
        <Text style={styles.brandTitle}>{brandName}</Text>
        <View style={styles.brandTag}>
          <Text style={styles.brandTagText}>MARKETPLACE</Text>
        </View>
      </View>

      {/* Floating Info Bottom Card */}
      <View style={styles.bottomCard}>
        {/* Active Item Title & details */}
        {slides[currentIndex] && (
          <View style={styles.infoContent}>
            <Text style={styles.slideSubtitle}>{slides[currentIndex].subtitle}</Text>
            <Text style={styles.slideTitle}>
              {slides[currentIndex].title.split(" ").map((word, i) => (
                <Text 
                  key={i} 
                  style={word === slides[currentIndex].highlight ? { color: "#007e6f", fontWeight: "900" } : {}}
                >
                  {word}{" "}
                </Text>
              ))}
            </Text>
            <Text style={styles.slideDescription}>{slides[currentIndex].description}</Text>
          </View>
        )}

        {/* Indicator Dot Bars */}
        <View style={styles.indicatorContainer}>
          {slides.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 22, 8],
              extrapolate: "clamp"
            });

            const opacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.4, 1, 0.4],
              extrapolate: "clamp"
            });

            const color = scrollX.interpolate({
              inputRange,
              outputRange: ["#cbd5e1", "#007e6f", "#cbd5e1"],
              extrapolate: "clamp"
            });

            return (
              <Animated.View
                key={i}
                style={[styles.indicatorDot, { width: dotWidth, opacity, backgroundColor: color }]}
              />
            );
          })}
        </View>

        {/* Premium Action Button */}
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: "#007e6f" }]}
          onPress={handleNext}
        >
          <Text style={styles.primaryButtonText}>
            {currentIndex === slides.length - 1 ? "Get Started" : "Continue"}
          </Text>
          <ArrowRight size={16} color="#fff" />
        </TouchableOpacity>

        {/* Quick Login Link */}
        <TouchableOpacity 
          style={styles.signInButton}
          onPress={() => navigation.navigate("Login")}
        >
          <Text style={styles.signInText}>Already have an account? <Text style={styles.signInLink}>Sign In</Text></Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000"
  },
  slideWidth: {
    width,
    height: height * 0.65
  },
  imageContainer: {
    width,
    height: "100%",
    position: "relative"
  },
  backgroundImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover"
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.35)"
  },
  brandHeader: {
    position: "absolute",
    top: 55,
    left: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    zIndex: 10
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -0.5,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },
  brandTag: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.3)"
  },
  brandTagText: {
    color: "#fff",
    fontSize: 8.5,
    fontWeight: "900",
    letterSpacing: 1
  },
  bottomCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    height: height * 0.42,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10
  },
  infoContent: {
    alignItems: "flex-start"
  },
  slideSubtitle: {
    fontSize: 10,
    fontWeight: "900",
    color: "#64748b",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 6
  },
  slideTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1e293b",
    lineHeight: 32,
    marginBottom: 10
  },
  slideDescription: {
    fontSize: 13,
    color: "#64748b",
    lineHeight: 18.5,
    fontWeight: "500"
  },
  indicatorContainer: {
    flexDirection: "row",
    gap: 5,
    alignSelf: "flex-start",
    marginTop: 6,
    marginBottom: 16
  },
  indicatorDot: {
    height: 8,
    borderRadius: 4
  },
  primaryButton: {
    height: 52,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800"
  },
  signInButton: {
    alignItems: "center",
    paddingVertical: 8
  },
  signInText: {
    color: "#64748b",
    fontSize: 12.5,
    fontWeight: "600"
  },
  signInLink: {
    color: "#007e6f",
    fontWeight: "800"
  }
});
