
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
} from "react-native";

import { Eye, EyeOff, Package, LockKeyhole, Mail } from "lucide-react-native";
import { useRouter } from "expo-router";

import API from "../services/api";
import { saveToken, saveUser } from "../services/authStorage";

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing information", "Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { token, user } = response.data;

      if (!token || !user) {
        throw new Error("Invalid login response from server.");
      }

      await saveToken(token);
      await saveUser(user);

      router.replace("/dashboard" as any);

    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to connect to the server.";

      Alert.alert("Login failed", message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandSection}>
          <View style={styles.logo}>
            <Package size={36} color="#FFFFFF" />
          </View>

          <Text style={styles.brandName}>SupplyChainOS</Text>

          <Text style={styles.tagline}>
            Intelligent Supply Chain Management
          </Text>
        </View>

        <View style={styles.loginCard}>
          <Text style={styles.welcome}>Welcome Back</Text>

          <Text style={styles.subtitle}>
            Sign in to access your workspace
          </Text>

          <Text style={styles.label}>Email Address</Text>

          <View style={styles.inputContainer}>
            <Mail size={19} color="#64748B" />

            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={styles.label}>Password</Text>

          <View style={styles.inputContainer}>
            <LockKeyhole size={19} color="#64748B" />

            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />

            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={20} color="#64748B" />
              ) : (
                <Eye size={20} color="#64748B" />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.loginButton}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.loginButtonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.securityText}>
            Secure access to your supply chain workspace
          </Text>
        </View>

        <Text style={styles.footer}>
          © 2026 SupplyChainOS. All rights reserved.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FC",
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  brandSection: {
    alignItems: "center",
    marginBottom: 35,
  },

  logo: {
    width: 76,
    height: 76,
    backgroundColor: "#175CD3",
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  brandName: {
    fontSize: 29,
    fontWeight: "800",
    color: "#142D52",
  },

  tagline: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 7,
  },

  loginCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 25,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 5 },
  },

  welcome: {
    fontSize: 25,
    fontWeight: "800",
    color: "#142D52",
  },

  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 8,
    marginBottom: 28,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 9,
  },

  inputContainer: {
    height: 54,
    borderWidth: 1,
    borderColor: "#DCE3ED",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 22,
    gap: 11,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: "#142D52",
  },

  loginButton: {
    height: 54,
    backgroundColor: "#175CD3",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },

  loginButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "700",
  },

  securityText: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 22,
  },

  footer: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 30,
  },
});
