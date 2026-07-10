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
  Alert
} from "react-native";
import { apiRequest } from "../api";
import { useApp } from "../context/AppContext";
import { User, Mail, Lock, Phone, KeyRound } from "lucide-react-native";

export default function RegisterScreen({ navigation }: any) {
  const { setUser } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  
  const [otpSent, setOtpSent] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [loadingRegister, setLoadingRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async () => {
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setLoadingOtp(true);

    try {
      const res = await apiRequest("/api/auth/send-otp", "POST", {
        email: email.trim()
      });
      if (res.error) {
        setError(res.error);
      } else {
        setOtpSent(true);
        Alert.alert("OTP Sent", "Verification code sent to your email successfully.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to send OTP.");
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password.trim() || !otp.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    setError(null);
    setLoadingRegister(true);

    try {
      const res = await apiRequest("/api/auth/register", "POST", {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password.trim(),
        otp: otp.trim()
      });

      if (res.error) {
        setError(res.error);
      } else if (res.success) {
        Alert.alert("Registration Successful", "Your account has been created. Please sign in.", [
          { text: "Sign In", onPress: () => navigation.navigate("Login") }
        ]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to register.");
    } finally {
      setLoadingRegister(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>Gourmet Hub</Text>
            <Text style={styles.logoSubtext}>Create Your Customer Account</Text>
          </View>

          <View style={styles.formContainer}>
            {error && <Text style={styles.errorText}>{error}</Text>}

            {/* Recipient Name */}
            <Text style={styles.inputLabel}>Full Name</Text>
            <View style={styles.inputWrapper}>
              <User size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. John Doe"
                placeholderTextColor="#94a3b8"
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Email Address & Send OTP wrapper */}
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.otpRow}>
              <View style={[styles.inputWrapper, { flex: 1, marginBottom: 0 }]}>
                <Mail size={16} color="#64748b" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. email@example.com"
                  placeholderTextColor="#94a3b8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  editable={!otpSent}
                />
              </View>
              <TouchableOpacity
                style={[styles.otpButton, otpSent && styles.otpButtonDisabled]}
                onPress={handleSendOtp}
                disabled={loadingOtp || otpSent}
              >
                {loadingOtp ? (
                  <ActivityIndicator color="#007e6f" size="small" />
                ) : (
                  <Text style={[styles.otpButtonText, otpSent && styles.otpButtonTextDisabled]}>
                    {otpSent ? "Sent" : "Send OTP"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {otpSent && (
              <>
                {/* OTP Verification Input */}
                <Text style={styles.inputLabel}>Verification Code (OTP)</Text>
                <View style={styles.inputWrapper}>
                  <KeyRound size={16} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 123456"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    value={otp}
                    onChangeText={setOtp}
                  />
                </View>
              </>
            )}

            {/* Contact Number */}
            <Text style={styles.inputLabel}>Contact Number</Text>
            <View style={styles.inputWrapper}>
              <Phone size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. 9876543210"
                placeholderTextColor="#94a3b8"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>

            {/* Password */}
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.inputWrapper}>
              <Lock size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Minimum 6 characters"
                placeholderTextColor="#94a3b8"
                secureTextEntry
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
              />
            </View>

            {/* Register Button */}
            <TouchableOpacity
              style={[styles.registerButton, !otpSent && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={loadingRegister || !otpSent}
            >
              {loadingRegister ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.registerButtonText}>Register</Text>
              )}
            </TouchableOpacity>

            {/* Bottom Link to Sign In */}
            <View style={styles.footerContainer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("Login")}>
                <Text style={styles.signInLink}>Sign In</Text>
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
    marginBottom: 30
  },
  logoText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#007e6f",
    letterSpacing: -1
  },
  logoSubtext: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 4
  },
  formContainer: {
    backgroundColor: "#fff"
  },
  errorText: {
    color: "#e11d48",
    backgroundColor: "#fff1f2",
    padding: 10,
    borderRadius: 6,
    fontSize: 12.5,
    fontWeight: "600",
    marginBottom: 16
  },
  inputLabel: {
    fontSize: 11,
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
    marginBottom: 18
  },
  otpRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 18,
    alignItems: "center"
  },
  otpButton: {
    height: 48,
    borderWidth: 1,
    borderColor: "#007e6f",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16
  },
  otpButtonDisabled: {
    borderColor: "#cbd5e1"
  },
  otpButtonText: {
    color: "#007e6f",
    fontWeight: "700",
    fontSize: 13
  },
  otpButtonTextDisabled: {
    color: "#94a3b8"
  },
  inputIcon: {
    marginRight: 10
  },
  input: {
    flex: 1,
    color: "#1e293b",
    fontSize: 14,
    height: "100%"
  },
  registerButton: {
    backgroundColor: "#007e6f",
    borderRadius: 8,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10
  },
  registerButtonDisabled: {
    backgroundColor: "#94a3b8"
  },
  registerButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700"
  },
  footerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20
  },
  footerText: {
    color: "#64748b",
    fontSize: 13
  },
  signInLink: {
    color: "#007e6f",
    fontSize: 13,
    fontWeight: "700"
  }
});
