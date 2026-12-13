
import React, { useCallback, useEffect, useState } from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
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
  Package,
  Plus,
  Search,
  ArrowLeft,
  RefreshCw,
  X,
  MapPin,
  Edit,
  Trash2,
  AlertTriangle,
  Boxes,
  Warehouse,
} from "lucide-react-native";

import { useRouter } from "expo-router";

import API from "../services/api";
import { getUser } from "../services/authStorage";

interface WarehouseItem {
  _id: string;
  name: string;
  warehouseCode: string;
}

interface InventoryItem {
  _id: string;
  productName: string;
  sku: string;
  description?: string;
  category: string;
  warehouse: WarehouseItem | string;
  quantity: number;
  reorderLevel: number;
  unitPrice: number;
  unit: string;
}

interface InventoryForm {
  productName: string;
  sku: string;
  description: string;
  category: string;
  warehouse: string;
  quantity: string;
  reorderLevel: string;
  unitPrice: string;
  unit: string;
}

const initialForm: InventoryForm = {
  productName: "",
  sku: "",
  description: "",
  category: "",
  warehouse: "",
  quantity: "",
  reorderLevel: "10",
  unitPrice: "",
  unit: "units",
};

export default function InventoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [userRole, setUserRole] = useState("");

  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingItem, setEditingItem] =
    useState<InventoryItem | null>(null);

  const [form, setForm] = useState<InventoryForm>(initialForm);

  const [warehousePickerVisible, setWarehousePickerVisible] =
    useState(false);

  const canManage =
    userRole === "Admin" || userRole === "Manager";

  const isAdmin = userRole === "Admin";

  const getWarehouseId = (warehouse: InventoryItem["warehouse"]) => {
    return typeof warehouse === "string"
      ? warehouse
      : warehouse?._id || "";
  };

  const getWarehouseName = (warehouse: InventoryItem["warehouse"]) => {
    if (typeof warehouse === "string") {
      return "Warehouse";
    }

    return warehouse?.name || "Unknown Warehouse";
  };

  const fetchData = useCallback(async () => {
    try {
      // Inventory response includes populated warehouse information.
      const inventoryResponse = await API.get("/inventory");

      const inventoryData = inventoryResponse.data.inventory || [];

      setInventory(
        Array.isArray(inventoryData) ? inventoryData : []
      );

      // Warehouse listing is restricted by backend role permissions.
      // Only fetch it for roles allowed by the warehouse GET route.
      if (
        userRole === "Admin" ||
        userRole === "COO" ||
        userRole === "Warehouse Manager"
      ) {
        const warehouseResponse = await API.get("/warehouses");

        const warehouseData =
          warehouseResponse.data.warehouses ||
          warehouseResponse.data.data ||
          [];

        setWarehouses(
          Array.isArray(warehouseData) ? warehouseData : []
        );
      } else {
        setWarehouses([]);
      }
    } catch (error: any) {
      console.log(
        "Inventory fetch error:",
        error.response?.data || error.message
      );

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to load inventory."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userRole]);

  useEffect(() => {
    const initialize = async () => {
      try {
        const savedUser = await getUser();

        if (!savedUser) {
          router.replace("/login");
          return;
        }

        setUserRole(savedUser.role);
      } catch {
        router.replace("/login");
      }
    };

    initialize();
  }, [router]);

  useEffect(() => {
    if (userRole) {
      fetchData();
    }
  }, [userRole, fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const updateField = (
    field: keyof InventoryForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingItem(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);

    setForm({
      productName: item.productName || "",
      sku: item.sku || "",
      description: item.description || "",
      category: item.category || "",
      warehouse: getWarehouseId(item.warehouse),
      quantity: String(item.quantity ?? ""),
      reorderLevel: String(item.reorderLevel ?? 10),
      unitPrice: String(item.unitPrice ?? ""),
      unit: item.unit || "units",
    });

    setModalVisible(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalVisible(false);
    setWarehousePickerVisible(false);
    resetForm();
  };

  const handleSave = async () => {
    if (!canManage) {
      Alert.alert(
        "Permission Denied",
        "You cannot manage inventory."
      );
      return;
    }

    const {
      productName,
      sku,
      description,
      category,
      warehouse,
      quantity,
      reorderLevel,
      unitPrice,
      unit,
    } = form;

    if (
      !productName.trim() ||
      !sku.trim() ||
      !category.trim() ||
      !warehouse ||
      !quantity.trim() ||
      !unitPrice.trim()
    ) {
      Alert.alert(
        "Missing Information",
        "Please fill in all required fields."
      );
      return;
    }

    const quantityNumber = Number(quantity);
    const reorderNumber = Number(reorderLevel);
    const priceNumber = Number(unitPrice);

    if (
      !Number.isFinite(quantityNumber) ||
      quantityNumber < 0
    ) {
      Alert.alert("Invalid Quantity", "Enter a valid quantity.");
      return;
    }

    if (
      !Number.isFinite(priceNumber) ||
      priceNumber < 0
    ) {
      Alert.alert("Invalid Price", "Enter a valid unit price.");
      return;
    }

    if (
      !Number.isFinite(reorderNumber) ||
      reorderNumber < 0
    ) {
      Alert.alert(
        "Invalid Reorder Level",
        "Enter a valid reorder level."
      );
      return;
    }

    const payload = {
      productName: productName.trim(),
      sku: sku.trim().toUpperCase(),
      description: description.trim(),
      category: category.trim(),
      warehouse,
      quantity: quantityNumber,
      reorderLevel: reorderNumber,
      unitPrice: priceNumber,
      unit: unit.trim() || "units",
    };

    const wasEditing = Boolean(editingItem);

    try {
      setSaving(true);

      let response;

      if (editingItem) {
        response = await API.put(
          `/inventory/${editingItem._id}`,
          payload
        );
      } else {
        response = await API.post("/inventory", payload);
      }

      if (response.data.success) {
        setModalVisible(false);
        resetForm();

        Alert.alert(
          "Success",
          wasEditing
            ? "Inventory item updated successfully."
            : "Inventory item created successfully."
        );

        await fetchData();
      } else {
        Alert.alert(
          "Error",
          response.data.message || "Operation failed."
        );
      }
    } catch (error: any) {
      console.log(
        "Save inventory error:",
        error.response?.data || error.message
      );

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Unable to save inventory item."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: InventoryItem) => {
    if (!isAdmin) {
      Alert.alert(
        "Permission Denied",
        "Only Admin users can delete inventory."
      );
      return;
    }

    Alert.alert(
      "Delete Inventory",
      `Are you sure you want to delete ${item.productName}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await API.delete(
                `/inventory/${item._id}`
              );

              if (response.data.success) {
                Alert.alert(
                  "Deleted",
                  "Inventory item deleted successfully."
                );

                await fetchData();
              }
            } catch (error: any) {
              console.log(
                "Delete inventory error:",
                error.response?.data || error.message
              );

              Alert.alert(
                "Error",
                error.response?.data?.message ||
                  "Unable to delete inventory item."
              );
            }
          },
        },
      ]
    );
  };

  const filteredInventory = inventory.filter((item) => {
    const value = search.toLowerCase();

    return (
      item.productName?.toLowerCase().includes(value) ||
      item.sku?.toLowerCase().includes(value) ||
      item.category?.toLowerCase().includes(value) ||
      getWarehouseName(item.warehouse)
        .toLowerCase()
        .includes(value)
    );
  });

  const lowStockCount = inventory.filter(
    (item) => item.quantity <= item.reorderLevel
  ).length;

  const selectedWarehouse = warehouses.find(
    (item) => item._id === form.warehouse
  );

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

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Inventory</Text>

          <Text style={styles.headerSubtitle}>
            Manage products and stock
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
        >
          <RefreshCw size={19} color="#175CD3" />
        </TouchableOpacity>
      </View>

      {/* INVENTORY LIST */}

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#175CD3"]}
          />
        }
      >
        {/* SUMMARY CARDS */}

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <Package size={23} color="#FFFFFF" />
            </View>

            <Text style={styles.summaryNumber}>
              {inventory.length}
            </Text>

            <Text style={styles.summaryLabel}>
              Total Items
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.warningIcon}>
              <AlertTriangle size={23} color="#FFFFFF" />
            </View>

            <Text style={styles.summaryNumber}>
              {lowStockCount}
            </Text>

            <Text style={styles.summaryLabel}>
              Low Stock
            </Text>
          </View>
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Search size={20} color="#94A3B8" />

          <TextInput
            style={styles.searchInput}
            placeholder="Search product, SKU, category..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* DIRECTORY HEADER */}

        <View style={styles.sectionHeader}>
          <View style={styles.sectionInfo}>
            <Text style={styles.sectionTitle}>
              Inventory Directory
            </Text>

            <Text style={styles.sectionSubtitle}>
              {filteredInventory.length} item(s) found
            </Text>
          </View>

          {canManage && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={openAddModal}
            >
              <Plus size={18} color="#FFFFFF" />

              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* LOADING / EMPTY / DATA */}

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator
              size="large"
              color="#175CD3"
            />

            <Text style={styles.loadingText}>
              Loading inventory...
            </Text>
          </View>
        ) : filteredInventory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Boxes size={45} color="#94A3B8" />

            <Text style={styles.emptyTitle}>
              No Inventory Found
            </Text>

            <Text style={styles.emptyDescription}>
              {search
                ? "Try another search term."
                : "Add your first inventory item."}
            </Text>

            {!search && canManage && (
              <TouchableOpacity
                style={styles.addButton}
                onPress={openAddModal}
              >
                <Plus size={18} color="#FFFFFF" />

                <Text style={styles.addButtonText}>
                  Add Inventory
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredInventory.map((item) => {
            const isLowStock =
              item.quantity <= item.reorderLevel;

            return (
              <View
                key={item._id}
                style={styles.inventoryCard}
              >
                <View style={styles.itemHeader}>
                  <View style={styles.productIcon}>
                    <Package size={23} color="#175CD3" />
                  </View>

                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>
                      {item.productName}
                    </Text>

                    <Text style={styles.skuText}>
                      SKU: {item.sku}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.stockBadge,
                      isLowStock
                        ? styles.lowStockBadge
                        : styles.inStockBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stockBadgeText,
                        isLowStock
                          ? styles.lowStockText
                          : styles.inStockText,
                      ]}
                    >
                      {isLowStock ? "Low Stock" : "In Stock"}
                    </Text>
                  </View>
                </View>

                <View style={styles.categoryRow}>
                  <Text style={styles.categoryText}>
                    {item.category}
                  </Text>
                </View>

                {item.description ? (
                  <Text style={styles.descriptionText}>
                    {item.description}
                  </Text>
                ) : null}

                <View style={styles.warehouseRow}>
                  <MapPin size={16} color="#64748B" />

                  <Text style={styles.warehouseText}>
                    {getWarehouseName(item.warehouse)}
                  </Text>
                </View>

                <View style={styles.itemDivider} />

                <View style={styles.detailsGrid}>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>
                      Quantity
                    </Text>

                    <Text style={styles.detailValue}>
                      {item.quantity} {item.unit}
                    </Text>
                  </View>

                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>
                      Reorder Level
                    </Text>

                    <Text style={styles.detailValue}>
                      {item.reorderLevel}
                    </Text>
                  </View>

                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>
                      Unit Price
                    </Text>

                    <Text style={styles.detailValue}>
                      ₹{Number(item.unitPrice).toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                {/* ACTIONS */}

                {canManage && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={() => openEditModal(item)}
                    >
                      <Edit size={16} color="#175CD3" />

                      <Text style={styles.editButtonText}>
                        Edit
                      </Text>
                    </TouchableOpacity>

                    {isAdmin && (
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDelete(item)}
                      >
                        <Trash2 size={16} color="#DC2626" />

                        <Text style={styles.deleteButtonText}>
                          Delete
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ADD / EDIT MODAL */}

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
            style={styles.keyboardContainer}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {editingItem ? "Edit Inventory" : "Add Inventory"}
                  </Text>

                  <Text style={styles.modalSubtitle}>
                    Enter product and stock information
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
                style={styles.formScroll}
                contentContainerStyle={styles.formContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.inputLabel}>
                  Product Name *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter product name"
                  placeholderTextColor="#94A3B8"
                  value={form.productName}
                  onChangeText={(value) =>
                    updateField("productName", value)
                  }
                />

                <Text style={styles.inputLabel}>SKU *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="e.g. PROD001"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                  value={form.sku}
                  onChangeText={(value) =>
                    updateField("sku", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Category *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="e.g. Electronics"
                  placeholderTextColor="#94A3B8"
                  value={form.category}
                  onChangeText={(value) =>
                    updateField("category", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Description
                </Text>

                <TextInput
                  style={[styles.input, styles.multilineInput]}
                  placeholder="Product description"
                  placeholderTextColor="#94A3B8"
                  multiline
                  value={form.description}
                  onChangeText={(value) =>
                    updateField("description", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Warehouse *
                </Text>

                <TouchableOpacity
                  style={styles.warehouseSelector}
                  onPress={() => setWarehousePickerVisible(true)}
                >
                  <Text
                    style={
                      selectedWarehouse
                        ? styles.selectedWarehouseText
                        : styles.placeholderText
                    }
                    numberOfLines={1}
                  >
                    {selectedWarehouse
                      ? `${selectedWarehouse.name} (${selectedWarehouse.warehouseCode})`
                      : "Select warehouse"}
                  </Text>

                  <MapPin size={19} color="#175CD3" />
                </TouchableOpacity>

                <Text style={styles.inputLabel}>
                  Quantity *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter quantity"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={form.quantity}
                  onChangeText={(value) =>
                    updateField("quantity", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Reorder Level
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Default: 10"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={form.reorderLevel}
                  onChangeText={(value) =>
                    updateField("reorderLevel", value)
                  }
                />

                <Text style={styles.inputLabel}>
                  Unit Price (₹) *
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter price"
                  placeholderTextColor="#94A3B8"
                  keyboardType="decimal-pad"
                  value={form.unitPrice}
                  onChangeText={(value) =>
                    updateField("unitPrice", value)
                  }
                />

                <Text style={styles.inputLabel}>Unit</Text>

                <TextInput
                  style={styles.input}
                  placeholder="e.g. units, kg, boxes"
                  placeholderTextColor="#94A3B8"
                  value={form.unit}
                  onChangeText={(value) =>
                    updateField("unit", value)
                  }
                />

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    saving && styles.disabledButton,
                  ]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Plus size={19} color="#FFFFFF" />

                      <Text style={styles.submitButtonText}>
                        {editingItem
                          ? "Update Inventory"
                          : "Create Inventory"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* WAREHOUSE PICKER */}

      <Modal
        visible={warehousePickerVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setWarehousePickerVisible(false)}
      >
        <View
          style={[
            styles.pickerOverlay,
            {
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          <View style={styles.pickerContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select Warehouse
              </Text>

              <TouchableOpacity
                onPress={() => setWarehousePickerVisible(false)}
              >
                <X size={22} color="#475569" />
              </TouchableOpacity>
            </View>

            {warehouses.length === 0 ? (
              <Text style={styles.emptyDescription}>
                No warehouses available. Your role may not have
                permission to list warehouses.
              </Text>
            ) : (
              <ScrollView
                style={styles.pickerScroll}
                showsVerticalScrollIndicator={false}
              >
                {warehouses.map((item) => (
                  <TouchableOpacity
                    key={item._id}
                    style={styles.warehouseOption}
                    onPress={() => {
                      updateField("warehouse", item._id);
                      setWarehousePickerVisible(false);
                    }}
                  >
                    <View style={styles.productIcon}>
                      <Warehouse size={20} color="#175CD3" />
                    </View>

                    <View style={styles.warehouseOptionInfo}>
                      <Text style={styles.warehouseOptionName}>
                        {item.name}
                      </Text>

                      <Text style={styles.warehouseOptionCode}>
                        {item.warehouseCode}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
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

  mainScroll: {
    flex: 1,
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

  headerInfo: {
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
    paddingTop: 5,
    paddingBottom: 45,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 10,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: "#175CD3",
    borderRadius: 17,
    padding: 16,
  },

  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#3979DF",
    justifyContent: "center",
    alignItems: "center",
  },

  warningIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#D97706",
    justifyContent: "center",
    alignItems: "center",
  },

  summaryNumber: {
    fontSize: 25,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 12,
  },

  summaryLabel: {
    fontSize: 12,
    color: "#DBEAFE",
    marginTop: 4,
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
    gap: 10,
  },

  sectionInfo: {
    flex: 1,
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
    justifyContent: "center",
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
    lineHeight: 19,
  },

  inventoryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E8EEF7",
  },

  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  productIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },

  productInfo: {
    flex: 1,
    marginLeft: 11,
    marginRight: 7,
  },

  productName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#142D52",
  },

  skuText: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
  },

  stockBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },

  lowStockBadge: {
    backgroundColor: "#FEE2E2",
  },

  inStockBadge: {
    backgroundColor: "#D1FAE5",
  },

  stockBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },

  lowStockText: {
    color: "#B91C1C",
  },

  inStockText: {
    color: "#047857",
  },

  categoryRow: {
    alignSelf: "flex-start",
    backgroundColor: "#EFF6FF",
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 13,
  },

  categoryText: {
    fontSize: 11,
    color: "#175CD3",
    fontWeight: "700",
  },

  descriptionText: {
    fontSize: 12,
    color: "#64748B",
    lineHeight: 18,
    marginTop: 10,
  },

  warehouseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 13,
  },

  warehouseText: {
    fontSize: 12,
    color: "#64748B",
    flex: 1,
  },

  itemDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 15,
  },

  detailsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },

  detailBox: {
    flex: 1,
    minWidth: 0,
  },

  detailLabel: {
    fontSize: 10,
    color: "#94A3B8",
    marginBottom: 6,
  },

  detailValue: {
    fontSize: 13,
    color: "#142D52",
    fontWeight: "800",
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 17,
  },

  editButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
    borderRadius: 10,
    padding: 11,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },

  editButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#175CD3",
  },

  deleteButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 11,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },

  deleteButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
  },

  /* ADD / EDIT MODAL */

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
    flexShrink: 1,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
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

  formScroll: {
    flexShrink: 1,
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

  multilineInput: {
    height: 85,
    textAlignVertical: "top",
    paddingTop: 13,
  },

  warehouseSelector: {
    minHeight: 49,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  selectedWarehouseText: {
    fontSize: 13,
    color: "#142D52",
    flex: 1,
  },

  placeholderText: {
    fontSize: 13,
    color: "#94A3B8",
    flex: 1,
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

  /* WAREHOUSE PICKER */

  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  pickerContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    maxHeight: "75%",
    flexShrink: 1,
  },

  pickerScroll: {
    flexShrink: 1,
  },

  warehouseOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  warehouseOptionInfo: {
    marginLeft: 12,
    flex: 1,
  },

  warehouseOptionName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#142D52",
  },

  warehouseOptionCode: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
  },
});
