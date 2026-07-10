import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar
} from "react-native";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import { Mail, Lock, LogIn, Phone, ShieldCheck, Smartphone } from "lucide-react-native";

export default function LoginScreen({ navigation }: any) {
  const { setUser } = useApp();
  
  // Tab control: 'phone' or 'email'
  const [loginMode, setLoginMode] = useState<"phone" | "email">("phone");
  
  // Email state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  // Phone state
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSendOtp = async () => {
    if (!phone.trim() || phone.trim().length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setError(null);
    setOtpLoading(true);
    
    // Simulate sending OTP
    setTimeout(() => {
      setOtpLoading(false);
      setOtpSent(true);
      setSuccessMessage("OTP sent successfully! Use code 123456.");
      setTimeout(() => setSuccessMessage(null), 5000);
    }, 1000);
  };

  const handleLogin = async () => {
    setError(null);

    if (loginMode === "phone") {
      if (!phone.trim() || !otp.trim()) {
        setError("Please enter your phone number and the OTP.");
        return;
      }
      setLoading(true);
      try {
        const data = await apiRequest("/api/auth/login", "POST", {
          phone: phone.trim(),
          otp: otp.trim()
        });

        if (data.success && data.user) {
          setUser(data.user);
        } else {
          setError(data.error || "Login failed. Verify your details.");
        }
      } catch (err: any) {
        setError(err.message || "Invalid credentials.");
      } finally {
        setLoading(false);
      }
    } else {
      if (!email.trim() || !password.trim()) {
        setError("Please enter your email and password.");
        return;
      }
      setLoading(true);
      try {
        const data = await apiRequest("/api/auth/login", "POST", {
          email: email.trim(),
          password: password.trim()
        });

        if (data.success && data.user) {
          setUser(data.user);
        } else {
          setError(data.error || "Login failed. Verify your credentials.");
        }
      } catch (err: any) {
        setError(err.message || "Invalid credentials.");
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          
          {/* Header Title */}
          <View style={styles.logoContainer}>
            <Smartphone size={38} color="#007e6f" style={styles.phoneIconLogo} />
            <Text style={styles.logoText}>Gourmet Hub</Text>
            <Text style={styles.logoSubtext}>Aesthetic Shopping & Quick Delivery</Text>
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to start ordering fresh foods</Text>

            {/* Error or Success banners */}
            {error && <Text style={styles.errorText}>{error}</Text>}
            {successMessage && <Text style={styles.successText}>{successMessage}</Text>}

            {/* Toggle Login Method Tabs */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabButton, loginMode === "phone" && styles.tabButtonActive]}
                onPress={() => {
                  setLoginMode("phone");
                  setError(null);
                }}
              >
                <Text style={[styles.tabButtonText, loginMode === "phone" && styles.tabButtonTextActive]}>
                  Phone & OTP
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, loginMode === "email" && styles.tabButtonActive]}
                onPress={() => {
                  setLoginMode("email");
                  setError(null);
                }}
              >
                <Text style={[styles.tabButtonText, loginMode === "email" && styles.tabButtonTextActive]}>
                  Email / Password
                </Text>
              </TouchableOpacity>
            </View>

            {/* Mode 1: Phone / OTP login layout */}
            {loginMode === "phone" ? (
              <View style={styles.inputsSection}>
                <Text style={styles.inputLabel}>Mobile Number</Text>
                <View style={styles.inputWrapper}>
                  <Phone size={16} color="#64748b" style={styles.inputIcon} />
                  <Text style={styles.countryCode}>+91</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 10-digit number"
                    placeholderTextColor="#94a3b8"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={phone}
                    onChangeText={setPhone}
                  />
                  {!otpSent && (
                    <TouchableOpacity 
                      style={[styles.sendOtpButton, { backgroundColor: "#007e6f" }]}
                      onPress={handleSendOtp}
                      disabled={otpLoading}
                    >
                      {otpLoading ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.sendOtpButtonText}>Get OTP</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                {otpSent && (
                  <View>
                    <Text style={styles.inputLabel}>Verification Code (OTP)</Text>
                    <View style={styles.inputWrapper}>
                      <ShieldCheck size={16} color="#64748b" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Enter 6-digit OTP"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={otp}
                        onChangeText={setOtp}
                      />
                    </View>
                  </View>
                )}
              </View>
            ) : (
              // Mode 2: Email / Password login layout
              <View style={styles.inputsSection}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <View style={styles.inputWrapper}>
                  <Mail size={16} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. customer@example.com"
                    placeholderTextColor="#94a3b8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>

                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.inputWrapper}>
                  <Lock size={16} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor="#94a3b8"
                    secureTextEntry
                    autoCapitalize="none"
                    value={password}
                    onChangeText={setPassword}
                  />
                </View>
              </View>
            )}

            {/* Action Submit Button */}
            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: "#007e6f" }]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <View style={styles.buttonInner}>
                  <LogIn size={16} color="#fff" />
                  <Text style={styles.loginButtonText}>
                    {loginMode === "phone" ? "Verify & Login" : "Sign In"}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Footer Registration Redirect */}
            <View style={styles.footerContainer}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("Register")}>
                <Text style={styles.signUpLink}>Register Now</Text>
              </TouchableOpacity>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff"
  },
  keyboardView: {
    flex: 1
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 32
  },
  phoneIconLogo: {
    marginBottom: 10
  },
  logoText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#007e6f",
    letterSpacing: -0.5
  },
  logoSubtext: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 4,
    fontWeight: "600"
  },
  formContainer: {
    backgroundColor: "#fff"
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1e293b",
    marginBottom: 4
  },
  subtitle: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 24,
    fontWeight: "500"
  },
  errorText: {
    color: "#e11d48",
    backgroundColor: "#fff1f2",
    padding: 10,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 16
  },
  successText: {
    color: "#0f766e",
    backgroundColor: "#f0fdfa",
    padding: 10,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 16
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    padding: 4,
    marginBottom: 20
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 6
  },
  tabButtonActive: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2
  },
  tabButtonText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#64748b"
  },
  tabButtonTextActive: {
    color: "#007e6f",
    fontWeight: "800"
  },
  inputsSection: {
    marginBottom: 10
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 16
  },
  inputIcon: {
    marginRight: 8
  },
  countryCode: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#1e293b",
    marginRight: 8
  },
  input: {
    flex: 1,
    fontSize: 13.5,
    color: "#0f172a",
    height: "100%"
  },
  sendOtpButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center"
  },
  sendOtpButtonText: {
    color: "#fff",
    fontSize: 10.5,
    fontWeight: "800"
  },
  loginButton: {
    height: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 14.5,
    fontWeight: "800"
  },
  buttonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  footerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24
  },
  footerText: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "500"
  },
  signUpLink: {
    color: "#007e6f",
    fontSize: 13,
    fontWeight: "700"
  }
});
