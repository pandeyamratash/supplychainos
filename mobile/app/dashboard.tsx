
import React, { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  Menu,
  X,
  LayoutDashboard,
  Warehouse,
  Package,
  Truck,
  Users,
  Settings,
  ShieldCheck,
  LogOut,
  RefreshCw,
  UserCheck,
  Building2,
  ChevronRight,
  AlertCircle,
} from "lucide-react-native";

import { router } from "expo-router";
import API from "../services/api";
import { getUser, logout } from "../services/authStorage";

type DashboardStats = {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalRoles: number;
  totalWarehouses: number;
  totalInventoryItems: number;
  totalShipments: number;
  totalProviders: number;
};

const initialStats: DashboardStats = {
  totalUsers: 0,
  activeUsers: 0,
  inactiveUsers: 0,
  totalRoles: 0,
  totalWarehouses: 0,
  totalInventoryItems: 0,
  totalShipments: 0,
  totalProviders: 0,
};

const navigationItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    route: "/dashboard",
    available: true,
  },
  {
    title: "Warehouses",
    icon: Warehouse,
    route: "/warehouses",
    available: true,
  },
  {
    title: "Inventory",
    icon: Package,
    route: "/inventory",
    available: true,
  },
  {
    title: "Shipments",
    icon: Truck,
    route: "/shipments",
    available: true,
  },
  {
    title: "Users & Roles",
    icon: Users,
    route: "/users",
    available: false,
  },
  {
    title: "Settings",
    icon: Settings,
    route: "/settings",
    available: false,
  },
];

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();

  const [statistics, setStatistics] =
    useState<DashboardStats>(initialStats);

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setError("");

      const response = await API.get("/admin/dashboard");
      const data = response.data.statistics || response.data;

      setStatistics({
        totalUsers: data.totalUsers || 0,
        activeUsers: data.activeUsers || 0,
        inactiveUsers: data.inactiveUsers || 0,
        totalRoles: data.totalRoles || 0,
        totalWarehouses: data.totalWarehouses || 0,
        totalInventoryItems:
          data.totalInventoryItems || data.totalInventory || 0,
        totalShipments: data.totalShipments || 0,
        totalProviders: data.totalProviders || 0,
      });
    } catch (err: any) {
      console.log(
        "Dashboard error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
          "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getUser();
      setUser(currentUser);
    };

    loadUser();
    fetchDashboard();
  }, [fetchDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  const handleNavigation = (item: (typeof navigationItems)[number]) => {
    setSidebarVisible(false);

    if (!item.available) {
      Alert.alert(
        "Coming Soon",
        `${item.title} mobile module is under development.`
      );
      return;
    }

    if (item.route !== "/dashboard") {
      router.push(item.route as any);
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          setSidebarVisible(false);
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const statCards = [
    {
      title: "Total Users",
      value: statistics.totalUsers,
      icon: Users,
      color: "#2563EB",
      background: "#EFF6FF",
    },
    {
      title: "Active Users",
      value: statistics.activeUsers,
      icon: UserCheck,
      color: "#16A34A",
      background: "#F0FDF4",
    },
    {
      title: "Inactive Users",
      value: statistics.inactiveUsers,
      icon: Users,
      color: "#DC2626",
      background: "#FEF2F2",
    },
    {
      title: "Total Roles",
      value: statistics.totalRoles,
      icon: ShieldCheck,
      color: "#9333EA",
      background: "#FAF5FF",
    },
    {
      title: "Warehouses",
      value: statistics.totalWarehouses,
      icon: Warehouse,
      color: "#D97706",
      background: "#FFFBEB",
    },
    {
      title: "Inventory Items",
      value: statistics.totalInventoryItems,
      icon: Package,
      color: "#0891B2",
      background: "#ECFEFF",
    },
    {
      title: "Shipments",
      value: statistics.totalShipments,
      icon: Truck,
      color: "#4F46E5",
      background: "#EEF2FF",
    },
    {
      title: "Logistics Providers",
      value: statistics.totalProviders,
      icon: Building2,
      color: "#0F766E",
      background: "#F0FDFA",
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar
        barStyle="dark-content"
      />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setSidebarVisible(true)}
        >
          <Menu size={25} color="#101828" />
        </TouchableOpacity>

        <View style={styles.headerBrand}>
          <View style={styles.logo}>
            <Package size={21} color="#FFFFFF" />
          </View>

          <View>
            <Text style={styles.brandName}>SupplyChainOS</Text>
            <Text style={styles.brandSubtitle}>
              Management System
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
        >
          <RefreshCw size={20} color="#475467" />
        </TouchableOpacity>
      </View>

      {/* DASHBOARD CONTENT */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Dashboard</Text>
          <Text style={styles.welcomeSubtitle}>
            Welcome back, {user?.name || "Administrator"}
          </Text>
        </View>

        <View style={styles.overviewHeader}>
          <Text style={styles.sectionTitle}>Business Overview</Text>
          <Text style={styles.overviewLabel}>Live Statistics</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#175CD3" />
            <Text style={styles.loadingText}>
              Loading dashboard...
            </Text>
          </View>
        ) : (
          <>
            {error ? (
              <View style={styles.errorBox}>
                <AlertCircle size={20} color="#DC2626" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.statsGrid}>
              {statCards.map((item, index) => {
                const Icon = item.icon;

                return (
                  <View key={index} style={styles.statCard}>
                    <View
                      style={[
                        styles.statIcon,
                        { backgroundColor: item.background },
                      ]}
                    >
                      <Icon size={22} color={item.color} />
                    </View>

                    <Text style={styles.statValue}>
                      {item.value}
                    </Text>

                    <Text style={styles.statTitle}>
                      {item.title}
                    </Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.quickSection}>
          <Text style={styles.sectionTitle}>Quick Access</Text>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => router.push("/warehouses" as any)}
            activeOpacity={0.8}
          >
            <View style={styles.quickIcon}>
              <Warehouse size={23} color="#175CD3" />
            </View>

            <View style={styles.quickInfo}>
              <Text style={styles.quickTitle}>
                Warehouse Management
              </Text>
              <Text style={styles.quickDescription}>
                Manage warehouses and storage capacity
              </Text>
            </View>

            <ChevronRight size={21} color="#98A2B3" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => router.push("/inventory" as any)}
            activeOpacity={0.8}
          >
            <View style={styles.quickIcon}>
              <Package size={23} color="#175CD3" />
            </View>

            <View style={styles.quickInfo}>
              <Text style={styles.quickTitle}>
                Inventory Management
              </Text>
              <Text style={styles.quickDescription}>
                Track products, stock and inventory levels
              </Text>
            </View>

            <ChevronRight size={21} color="#98A2B3" />
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          SupplyChainOS © 2026
        </Text>
      </ScrollView>

      {/* SIDEBAR */}
      <Modal
        visible={sidebarVisible}
        transparent
        animationType="fade"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={() => setSidebarVisible(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.overlay}
            activeOpacity={1}
            onPress={() => setSidebarVisible(false)}
          />

          {/* SAFE AREA SIDEBAR */}
          <View
            style={[
              styles.sidebar,
              {
                marginTop: insets.top,
                marginBottom: insets.bottom,
              },
            ]}
          >
            {/* SIDEBAR HEADER */}
            <View style={styles.sidebarHeader}>
              <View style={styles.sidebarBrand}>
                <View style={styles.sidebarLogo}>
                  <Package size={22} color="#FFFFFF" />
                </View>

                <View>
                  <Text style={styles.sidebarBrandName}>
                    SupplyChainOS
                  </Text>
                  <Text style={styles.sidebarBrandSubtitle}>
                    Enterprise Platform
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setSidebarVisible(false)}
                style={styles.closeButton}
              >
                <X size={22} color="#667085" />
              </TouchableOpacity>
            </View>

            {/* USER PROFILE */}
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(user?.name || "A").charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>
                  {user?.name || "Administrator"}
                </Text>
                <Text style={styles.profileRole}>
                  {user?.role || "Admin"}
                </Text>
              </View>
            </View>

            <Text style={styles.menuLabel}>MAIN MENU</Text>

            {/* NAVIGATION ITEMS */}
            <ScrollView
              style={styles.navigationList}
              showsVerticalScrollIndicator={false}
            >
              {navigationItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = item.title === "Dashboard";

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.navigationItem,
                      isActive && styles.activeNavigationItem,
                    ]}
                    onPress={() => handleNavigation(item)}
                    activeOpacity={0.75}
                  >
                    <Icon
                      size={21}
                      color={isActive ? "#175CD3" : "#667085"}
                    />

                    <Text
                      style={[
                        styles.navigationText,
                        isActive && styles.activeNavigationText,
                      ]}
                    >
                      {item.title}
                    </Text>

                    {!item.available ? (
                      <Text style={styles.comingSoon}>Soon</Text>
                    ) : (
                      <ChevronRight
                        size={17}
                        color={isActive ? "#175CD3" : "#98A2B3"}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* SIDEBAR FOOTER */}
            <View style={styles.sidebarFooter}>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
                activeOpacity={0.8}
              >
                <LogOut size={21} color="#D92D20" />
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>

              <Text style={styles.versionText}>
                SupplyChainOS Mobile v1.0
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  header: {
    height: 68,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EAECF0",
  },

  menuButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  headerBrand: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
    gap: 10,
  },

  logo: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#175CD3",
    justifyContent: "center",
    alignItems: "center",
  },

  brandName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#101828",
  },

  brandSubtitle: {
    fontSize: 10,
    color: "#667085",
    marginTop: 2,
  },

  refreshButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  container: {
    flex: 1,
  },

  content: {
    padding: 18,
    paddingBottom: 35,
  },

  welcomeSection: {
    marginTop: 8,
    marginBottom: 25,
  },

  welcomeTitle: {
    fontSize: 27,
    fontWeight: "800",
    color: "#101828",
  },

  welcomeSubtitle: {
    fontSize: 14,
    color: "#667085",
    marginTop: 6,
  },

  overviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#101828",
  },

  overviewLabel: {
    fontSize: 11,
    color: "#175CD3",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    fontWeight: "600",
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },

  statCard: {
    width: "48%",
    minHeight: 135,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#EAECF0",
  },

  statIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },

  statValue: {
    fontSize: 25,
    fontWeight: "800",
    color: "#101828",
  },

  statTitle: {
    fontSize: 12,
    color: "#667085",
    marginTop: 4,
  },

  loadingContainer: {
    height: 220,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    color: "#667085",
    marginTop: 12,
    fontSize: 13,
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },

  errorText: {
    color: "#B42318",
    flex: 1,
    fontSize: 12,
  },

  quickSection: {
    marginTop: 30,
  },

  quickCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#EAECF0",
    marginTop: 12,
  },

  quickIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },

  quickInfo: {
    flex: 1,
    marginLeft: 13,
  },

  quickTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#101828",
  },

  quickDescription: {
    fontSize: 11,
    color: "#667085",
    marginTop: 5,
  },

  footer: {
    textAlign: "center",
    color: "#98A2B3",
    fontSize: 11,
    marginTop: 35,
  },

  modalContainer: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(16,24,40,0.45)",
  },

  overlay: {
    ...StyleSheet.absoluteFill,
  },

  sidebar: {
    width: 290,
    maxWidth: "85%",
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    elevation: 12,
  },

  sidebarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  sidebarBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  sidebarLogo: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: "#175CD3",
    justifyContent: "center",
    alignItems: "center",
  },

  sidebarBrandName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#101828",
  },

  sidebarBrandSubtitle: {
    fontSize: 10,
    color: "#667085",
    marginTop: 3,
  },

  closeButton: {
    width: 35,
    height: 35,
    borderRadius: 9,
    backgroundColor: "#F2F4F7",
    alignItems: "center",
    justifyContent: "center",
  },

  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#EAECF0",
    marginBottom: 27,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#DCEBFF",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#175CD3",
  },

  profileInfo: {
    marginLeft: 11,
    flex: 1,
  },

  profileName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#101828",
  },

  profileRole: {
    fontSize: 11,
    color: "#667085",
    marginTop: 4,
  },

  menuLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#98A2B3",
    letterSpacing: 1,
    marginBottom: 12,
  },

  navigationList: {
    flex: 1,
  },

  navigationItem: {
    minHeight: 49,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 5,
    gap: 12,
  },

  activeNavigationItem: {
    backgroundColor: "#EFF6FF",
  },

  navigationText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#475467",
  },

  activeNavigationText: {
    color: "#175CD3",
    fontWeight: "800",
  },

  comingSoon: {
    fontSize: 9,
    color: "#98A2B3",
    backgroundColor: "#F2F4F7",
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 5,
    overflow: "hidden",
  },

  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: "#EAECF0",
    paddingTop: 15,
    marginTop: 12,
  },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#FEF3F2",
  },

  logoutText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#D92D20",
  },

  versionText: {
    textAlign: "center",
    color: "#98A2B3",
    fontSize: 10,
    marginTop: 15,
  },
});
