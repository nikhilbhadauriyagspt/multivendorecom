import React, { useState, useEffect } from "react";
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
  Alert
} from "react-native";
import { apiRequest } from "../api";
import { User, Mail, Phone, Lock, Truck, FileText, ArrowLeft, AlertCircle, CheckCircle } from "lucide-react-native";

export default function RegisterScreen({ navigation }: any) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [password, setPassword] = useState("");
  
  // OTP States
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [timer, setTimer] = useState(0);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Timer cooldown logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  // Request Email OTP
  const handleSendOtp = async () => {
    if (!email || !email.includes("@")) {
      setErrorMsg("Please enter a valid email address first.");
      return;
    }

    setErrorMsg(null);
    setOtpLoading(true);

    try {
      const res = await apiRequest("/api/delivery/send-otp", "POST", { email });
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setOtpSent(true);
        setTimer(60); // 60 seconds cooldown
        Alert.alert("OTP Sent", "A 6-digit verification code has been sent to your email.");
      }
    } catch (err) {
      setErrorMsg("Failed to send OTP. Check network.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!name || !email || !phone || !vehicleNumber || !licenseNumber || !password || !emailOtp || !phoneOtp) {
      setErrorMsg("Please fill in all registration fields and OTP codes.");
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await apiRequest("/api/delivery/register", "POST", {
        name,
        email,
        phone,
        password,
        vehicleNumber,
        licenseNumber,
        emailOtp,
        phoneOtp
      });

      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.data && res.data.success) {
        Alert.alert(
          "Registration Successful",
          "Your profile is submitted! Once verified and approved by our Admin, you will receive a confirmation email and be able to log in.",
          [{ text: "OK", onPress: () => navigation.navigate("Login") }]
        );
      } else {
        setErrorMsg("Failed to register. Try again.");
      }
    } catch (err) {
      setErrorMsg("A connection error occurred. Check your network.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Back navigation */}
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={20} color="#374151" />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Join as Delivery Partner</Text>
          <Text style={styles.subtitle}>Register your profile and vehicle details to get started.</Text>
        </View>

        {errorMsg && (
          <View style={styles.errorContainer}>
            <AlertCircle size={16} color="#DC2626" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <View style={styles.form}>
          {/* Full Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputWrapper}>
              <User size={16} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Rohan Sharma"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Email with Send OTP Button */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>
            <View style={styles.emailRow}>
              <View style={[styles.inputWrapper, { flex: 1 }]}>
                <Mail size={16} color="#9CA3AF" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="rohan@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <TouchableOpacity 
                style={[styles.otpBtn, timer > 0 && styles.otpBtnDisabled]}
                onPress={handleSendOtp}
                disabled={otpLoading || timer > 0}
              >
                {otpLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.otpBtnText}>
                    {timer > 0 ? `${timer}s` : otpSent ? "Resend" : "Send OTP"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Email OTP Verification Input */}
          {otpSent && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Email Verification Code</Text>
              <View style={styles.inputWrapper}>
                <CheckCircle size={16} color="#4F46E5" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter 6-digit Email OTP"
                  value={emailOtp}
                  onChangeText={setEmailOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
            </View>
          )}

          {/* Phone */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.inputWrapper}>
              <Phone size={16} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="+91 98765 43210"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Phone OTP Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Verification Code</Text>
            <View style={styles.inputWrapper}>
              <CheckCircle size={16} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter Phone OTP (use: 123456)"
                value={phoneOtp}
                onChangeText={setPhoneOtp}
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>
            <Text style={styles.helperText}>* For testing, use code: 123456</Text>
          </View>

          {/* Vehicle Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Vehicle Plate Number</Text>
            <View style={styles.inputWrapper}>
              <Truck size={16} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="DL-3C-AB-1234"
                value={vehicleNumber}
                onChangeText={setVehicleNumber}
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* License Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Driving License ID</Text>
            <View style={styles.inputWrapper}>
              <FileText size={16} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="DL-142011005678"
                value={licenseNumber}
                onChangeText={setLicenseNumber}
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Secure Password</Text>
            <View style={styles.inputWrapper}>
              <Lock size={16} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Create password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Submit */}
          <TouchableOpacity 
            style={styles.submitButton}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Application</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already registered? </Text>
          <TouchableOpacity onPress={() => navigation.navigate("Login")}>
            <Text style={styles.loginLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1F2937",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 6,
    lineHeight: 20,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FEE2E2",
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "600",
    flex: 1,
  },
  form: {
    gap: 16,
  },
  inputContainer: {
    gap: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
  },
  emailRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: "#F9FAFB",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#1F2937",
    height: "100%",
  },
  otpBtn: {
    backgroundColor: "#4F46E5",
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 90,
  },
  otpBtnDisabled: {
    backgroundColor: "#9CA3AF",
  },
  otpBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  helperText: {
    fontSize: 11,
    color: "#4F46E5",
    fontWeight: "600",
    marginTop: 2,
  },
  submitButton: {
    width: "100%",
    backgroundColor: "#4F46E5",
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
    marginTop: 10,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    paddingBottom: 10,
  },
  footerText: {
    fontSize: 13,
    color: "#6B7280",
  },
  loginLink: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#4F46E5",
  },
});
