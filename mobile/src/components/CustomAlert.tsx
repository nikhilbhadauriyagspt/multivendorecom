import React, { useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions
} from "react-native";
import { CheckCircle2, XCircle, AlertCircle, HelpCircle } from "lucide-react-native";

const { width } = Dimensions.get("window");

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type?: "success" | "error" | "info" | "confirm";
  onClose: () => void;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
}

export default function CustomAlert({
  visible,
  title,
  message,
  type = "info",
  onClose,
  onConfirm,
  confirmText = "Okay",
  cancelText = "Cancel"
}: CustomAlertProps) {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true
        })
      ]).start();
    } else {
      scaleAnim.setValue(0.85);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  const renderIcon = () => {
    switch (type) {
      case "success":
        return (
          <View style={[styles.iconCircle, { backgroundColor: "#ecfdf5" }]}>
            <CheckCircle2 size={32} color="#10b981" />
          </View>
        );
      case "error":
        return (
          <View style={[styles.iconCircle, { backgroundColor: "#fef2f2" }]}>
            <XCircle size={32} color="#ef4444" />
          </View>
        );
      case "confirm":
        return (
          <View style={[styles.iconCircle, { backgroundColor: "#eff6ff" }]}>
            <HelpCircle size={32} color="#3b82f6" />
          </View>
        );
      default:
        return (
          <View style={[styles.iconCircle, { backgroundColor: "#fffbeb" }]}>
            <AlertCircle size={32} color="#f59e0b" />
          </View>
        );
    }
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.alertCard,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }]
            }
          ]}
        >
          {renderIcon()}

          <Text style={styles.titleText}>{title}</Text>
          <Text style={styles.messageText}>{message}</Text>

          <View style={styles.buttonRow}>
            {type === "confirm" ? (
              <>
                <TouchableOpacity
                  style={[styles.btn, styles.cancelBtn]}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelBtnText}>{cancelText}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.confirmBtn]}
                  onPress={onConfirm}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmBtnText}>{confirmText}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.btn, styles.singleBtn]}
                onPress={() => {
                  onClose();
                  if (onConfirm) onConfirm();
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.singleBtnText}>{confirmText}</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)", // Premium dark slate overlay
    alignItems: "center",
    justifyContent: "center"
  },
  alertCard: {
    width: width * 0.82,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8
  },
  titleText: {
    fontSize: 17,
    fontWeight: "900",
    color: "#0f172a",
    textAlign: "center",
    marginTop: 10
  },
  messageText: {
    fontSize: 12.5,
    color: "#64748b",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
    paddingHorizontal: 8
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    marginTop: 24,
    gap: 12
  },
  btn: {
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  singleBtn: {
    width: "100%",
    backgroundColor: "#007e6f"
  },
  singleBtnText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontWeight: "800"
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  cancelBtnText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "800"
  },
  confirmBtn: {
    flex: 1.2,
    backgroundColor: "#007e6f"
  },
  confirmBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800"
  }
});
