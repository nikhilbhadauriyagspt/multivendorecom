import React from "react";
import { StyleSheet, Text, View, TouchableOpacity, ImageBackground } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Truck, Shield } from "lucide-react-native";

export default function WelcomeScreen({ navigation }: any) {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Decorative Gradient Background Simulation */}
      <View style={styles.topBackground}>
        <View style={styles.iconContainer}>
          <Truck size={60} color="#FFFFFF" />
        </View>
      </View>

      <View style={styles.contentContainer}>
        <Text style={styles.tagline}>Gourmet Hub</Text>
        <Text style={styles.title}>Delivery Partner Portal</Text>
        <Text style={styles.description}>
          Fulfill orders, track deliveries in real time, and manage your earnings with ease.
        </Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => navigation.navigate("Login")}
            activeOpacity={0.8}
          >
            <Text style={styles.loginButtonText}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.registerButton}
            onPress={() => navigation.navigate("Register")}
            activeOpacity={0.8}
          >
            <Text style={styles.registerButtonText}>Register as Partner</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Shield size={14} color="#9CA3AF" />
          <Text style={styles.footerText}>Secure Partner Console</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  topBackground: {
    height: "45%",
    backgroundColor: "#4F46E5", // Indigo theme for Delivery App
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8,
  },
  iconContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 28,
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 40,
    paddingBottom: 24,
  },
  tagline: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#4F46E5",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1F2937",
    textAlign: "center",
    marginTop: 6,
  },
  description: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 15,
    marginTop: 12,
  },
  buttonContainer: {
    width: "100%",
    gap: 12,
    marginTop: 20,
  },
  loginButton: {
    width: "100%",
    backgroundColor: "#4F46E5",
    height: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  registerButton: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    height: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  registerButtonText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "bold",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footerText: {
    fontSize: 11,
    color: "#9CA3AF",
    fontWeight: "600",
  },
});
