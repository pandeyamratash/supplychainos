
import React, { useCallback, useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  Warehouse,
  Plus,
  Search,
  MapPin,
  Package,
  RefreshCw,
  X,
  ArrowLeft,
  Building2,
} from "lucide-react-native";

import { useRouter } from "expo-router";

import API from "../services/api";
import { getUser } from "../services/authStorage";

interface WarehouseItem {
  _id: string;
  name: string;
  warehouseCode: string;
  location: {
    address: string;
    city: string;
    state: string;
    country: string;
  };
  capacity: number;
  currentOccupancy?: number;
  occupancy?: number;
  status: string;
}

interface WarehouseForm {
  name: string;
  warehouseCode: string;
  address: string;
  city: string;
  state: string;
  country: string;
  capacity: string;
}

const initialForm: WarehouseForm = {
  name: "",
  warehouseCode: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  capacity: "",
};

export default function WarehousesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [userRole, setUserRole] = useState("");

  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<WarehouseForm>(initialForm);

  const canCreate =
    userRole === "Admin" || userRole === "COO";

  const fetchWarehouses = useCallback(async () => {
    try {
      const response = await API.get("/warehouses");

      const responseData = response.data;

      const list = Array.isArray(responseData)
        ? responseData
        : responseData.warehouses ||
          responseData.data ||
          responseData.results ||
          [];

      setWarehouses(Array.isArray(list) ? list : []);
    } catch (error: any) {
      console.log(
        "Warehouse fetch error:",
        error.response?.data || error.message
      );

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to load warehouses."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialize = async () => {
      const savedUser = await getUser();

      if (!savedUser) {
        router.replace("/login");
        return;
      }

      setUserRole(savedUser.role);
      fetchWarehouses();
    };

    initialize();
  }, [fetchWarehouses, router]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWarehouses();
  };

  const updateField = (
    field: keyof WarehouseForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const closeModal = () => {
    if (saving) return;

    setModalVisible(false);
    setForm(initialForm);
  };

  const handleCreateWarehouse = async () => {
    const {
      name,
      warehouseCode,
      address,
      city,
      state,
      country,
      capacity,
    } = form;

    if (
      !name.trim() ||
      !warehouseCode.trim() ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !country.trim() ||
      !capacity.trim()
    ) {
      Alert.alert(
        "Missing Information",
        "Please fill in all warehouse details."
      );
      return;
    }

    const capacityNumber = Number(capacity);

    if (
      !Number.isFinite(capacityNumber) ||
      capacityNumber <= 0
    ) {
      Alert.alert(
        "Invalid Capacity",
        "Please enter a valid capacity greater than zero."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: name.trim(),
        warehouseCode: warehouseCode.trim().toUpperCase(),
        location: {
          address: address.trim(),
          city: city.trim(),
          state: state.trim(),
          country: country.trim(),
        },
        capacity: capacityNumber,
      };

      const response = await API.post("/warehouses", payload);

      if (response.data.success) {
        setModalVisible(false);
        setForm(initialForm);

        Alert.alert(
          "Success",
          "Warehouse created successfully."
        );

        await fetchWarehouses();
      } else {
        Alert.alert(
          "Creation Failed",
          response.data.message ||
            "Unable to create warehouse."
        );
      }
    } catch (error: any) {
      console.log(
        "Create warehouse error:",
        error.response?.data || error.message
      );

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to create warehouse. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredWarehouses = warehouses.filter((item) => {
    const searchValue = search.toLowerCase();

    return (
      item.name?.toLowerCase().includes(searchValue) ||
      item.warehouseCode?.toLowerCase().includes(searchValue) ||
      item.location?.city?.toLowerCase().includes(searchValue)
    );
  });

  const getUsedCapacity = (item: WarehouseItem) => {
    return item.currentOccupancy ?? item.occupancy ?? 0;
  };

  const getOccupancy = (item: WarehouseItem) => {
    if (!item.capacity || item.capacity <= 0) return 0;

    return Math.min(
      100,
      Math.round((getUsedCapacity(item) / item.capacity) * 100)
    );
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom"]}
    >
      <StatusBar
        barStyle="dark-content"
      />

      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={22} color="#142D52" />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Warehouses</Text>

          <Text style={styles.headerSubtitle}>
            Manage warehouse locations
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
        >
          <RefreshCw size={19} color="#175CD3" />
        </TouchableOpacity>
      </View>

      {/* WAREHOUSE DIRECTORY */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#175CD3"]}
          />
        }
        keyboardShouldPersistTaps="handled"
      >
        {/* SUMMARY */}

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Warehouse size={27} color="#FFFFFF" />
          </View>

          <View>
            <Text style={styles.summaryNumber}>
              {warehouses.length}
            </Text>

            <Text style={styles.summaryLabel}>
              Total Warehouses
            </Text>
          </View>
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Search size={20} color="#94A3B8" />

          <TextInput
            style={styles.searchInput}
            placeholder="Search warehouse, code or city..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* SECTION HEADER */}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Warehouse Directory
            </Text>

            <Text style={styles.sectionSubtitle}>
              {filteredWarehouses.length} warehouse(s) found
            </Text>
          </View>

          {canCreate && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setModalVisible(true)}
            >
              <Plus size={18} color="#FFFFFF" />

              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* LOADING / EMPTY / DATA */}

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#175CD3" />

            <Text style={styles.loadingText}>
              Loading warehouses...
            </Text>
          </View>
        ) : filteredWarehouses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Warehouse size={45} color="#94A3B8" />

            <Text style={styles.emptyTitle}>
              No Warehouses Found
            </Text>

            <Text style={styles.emptyDescription}>
              {search
                ? "Try another search term."
                : "Add your first warehouse to get started."}
            </Text>

            {!search && canCreate && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={() => setModalVisible(true)}
              >
                <Plus size={18} color="#FFFFFF" />

                <Text style={styles.addButtonText}>
                  Add Warehouse
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredWarehouses.map((item) => {
            const occupancy = getOccupancy(item);
            const usedCapacity = getUsedCapacity(item);

            return (
              <View
                key={item._id}
                style={styles.warehouseCard}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.warehouseIcon}>
                    <Building2 size={23} color="#175CD3" />
                  </View>

                  <View style={styles.warehouseInfo}>
                    <Text style={styles.warehouseName}>
                      {item.name}
                    </Text>

                    <Text style={styles.warehouseCode}>
                      {item.warehouseCode}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      item.status === "Active"
                        ? styles.activeBadge
                        : styles.inactiveBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        item.status === "Active"
                          ? styles.activeText
                          : styles.inactiveText,
                      ]}
                    >
                      {item.status || "Unknown"}
                    </Text>
                  </View>
                </View>

                <View style={styles.locationRow}>
                  <MapPin size={17} color="#64748B" />

                  <Text style={styles.locationText}>
                    {item.location?.address},{" "}
                    {item.location?.city},{" "}
                    {item.location?.state},{" "}
                    {item.location?.country}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.capacityHeader}>
                  <View style={styles.capacityLabelRow}>
                    <Package size={17} color="#64748B" />

                    <Text style={styles.capacityLabel}>
                      Storage Occupancy
                    </Text>
                  </View>

                  <Text style={styles.capacityPercentage}>
                    {occupancy}%
                  </Text>
                </View>

                <View style={styles.progressBackground}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${occupancy}%` },
                    ]}
                  />
                </View>

                <View style={styles.capacityFooter}>
                  <Text style={styles.capacityText}>
                    Used: {usedCapacity}
                  </Text>

                  <Text style={styles.capacityText}>
                    Capacity: {item.capacity ?? 0}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ADD WAREHOUSE MODAL */}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeModal}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              paddingTop: insets.top,
              paddingBottom: insets.bottom + 10,
            },
          ]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.keyboardContainer}
          >
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    Add Warehouse
                  </Text>

                  <Text style={styles.modalSubtitle}>
                    Enter the warehouse details
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={closeModal}
                  disabled={saving}
                >
                  <X size={21} color="#475569" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.formContent}
              >
                <Text style={styles.inputLabel}>
                  Warehouse Name *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="e.g. Central Warehouse"
                  placeholderTextColor="#94A3B8"
                  value={form.name}
                  onChangeText={(value) =>
                    updateField("name", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Warehouse Code *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="e.g. WH001"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                  value={form.warehouseCode}
                  onChangeText={(value) =>
                    updateField("warehouseCode", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Address *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter full address"
                  placeholderTextColor="#94A3B8"
                  value={form.address}
                  onChangeText={(value) =>
                    updateField("address", value)
                  }
                />

                <Text style={styles.inputLabel}>City *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter city"
                  placeholderTextColor="#94A3B8"
                  value={form.city}
                  onChangeText={(value) =>
                    updateField("city", value)
                  }
                />

                <Text style={styles.inputLabel}>State *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter state"
                  placeholderTextColor="#94A3B8"
                  value={form.state}
                  onChangeText={(value) =>
                    updateField("state", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Country *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter country"
                  placeholderTextColor="#94A3B8"
                  value={form.country}
                  onChangeText={(value) =>
                    updateField("country", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Storage Capacity *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter total capacity"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={form.capacity}
                  onChangeText={(value) =>
                    updateField("capacity", value)
                  }
                />

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    saving && styles.disabledButton,
                  ]}
                  onPress={handleCreateWarehouse}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Plus size={19} color="#FFFFFF" />

                      <Text style={styles.submitButtonText}>
                        Create Warehouse
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FC",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  headerText: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#142D52",
  },

  headerSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 3,
  },

  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 50,
  },

  summaryCard: {
    backgroundColor: "#175CD3",
    borderRadius: 18,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 10,
  },

  summaryIcon: {
    width: 53,
    height: 53,
    borderRadius: 15,
    backgroundColor: "#3979DF",
    justifyContent: "center",
    alignItems: "center",
  },

  summaryNumber: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  summaryLabel: {
    fontSize: 13,
    color: "#DBEAFE",
    marginTop: 3,
  },

  searchContainer: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#E8EEF7",
  },

  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    color: "#142D52",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 27,
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#142D52",
  },

  sectionSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 5,
  },

  addButton: {
    backgroundColor: "#175CD3",
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  addButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  centerContainer: {
    paddingVertical: 55,
    alignItems: "center",
  },

  loadingText: {
    color: "#64748B",
    marginTop: 12,
    fontSize: 13,
  },

  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 30,
    alignItems: "center",
    marginTop: 10,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#142D52",
    marginTop: 15,
  },

  emptyDescription: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 7,
  },

  emptyAddButton: {
    backgroundColor: "#175CD3",
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
  },

  warehouseCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E8EEF7",
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  warehouseIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },

  warehouseInfo: {
    flex: 1,
    marginLeft: 12,
  },

  warehouseName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#142D52",
  },

  warehouseCode: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  activeBadge: {
    backgroundColor: "#D1FAE5",
  },

  inactiveBadge: {
    backgroundColor: "#FEE2E2",
  },

  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },

  activeText: {
    color: "#047857",
  },

  inactiveText: {
    color: "#B91C1C",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 17,
    gap: 8,
  },

  locationText: {
    flex: 1,
    fontSize: 12,
    color: "#64748B",
    lineHeight: 19,
  },

  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 15,
  },

  capacityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  capacityLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  capacityLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },

  capacityPercentage: {
    fontSize: 13,
    color: "#175CD3",
    fontWeight: "800",
  },

  progressBackground: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    marginTop: 12,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: "#175CD3",
    borderRadius: 10,
  },

  capacityFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 9,
  },

  capacityText: {
    fontSize: 11,
    color: "#64748B",
  },

  /* MODAL */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "flex-end",
  },

  keyboardContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },

  modalContainer: {
    backgroundColor: "#F8FAFC",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 22,
    maxHeight: "92%",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#142D52",
  },

  modalSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 5,
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },

  formContent: {
    paddingBottom: 15,
  },

  inputLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 8,
    marginTop: 13,
  },

  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 49,
    fontSize: 14,
    color: "#142D52",
  },

  submitButton: {
    backgroundColor: "#175CD3",
    height: 53,
    borderRadius: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 25,
    marginBottom: 25,
  },

  disabledButton: {
    opacity: 0.7,
  },

  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
});
