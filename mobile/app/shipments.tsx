
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  Truck,
  X,
  Pencil,
  Trash2,
  Box,
} from "lucide-react-native";
import API from "../services/api";
import { getUser } from "../services/authStorage";

type AnyObject = Record<string, any>;

type ShipmentItem = {
  inventory: AnyObject | string | null;
  quantity: number;
};

type Shipment = {
  _id: string;
  shipmentNumber: string;
  warehouse: AnyObject | string | null;
  destination: {
    address: string;
    city: string;
    state: string;
    postalCode?: string;
  };
  items: ShipmentItem[];
  assignedProvider?: AnyObject | string | null;
  status: string;
  estimatedDelivery?: string;
  actualDelivery?: string;
  shippingCost?: number;
  createdAt?: string;
  updatedAt?: string;
};

type InventoryOption = {
  _id: string;
  productName: string;
  sku: string;
  quantity: number;
  warehouse?: AnyObject | string;
};

type WarehouseOption = {
  _id: string;
  name: string;
  warehouseCode?: string;
};

type ProviderOption = {
  _id: string;
  companyName?: string;
  providerName?: string;
  providerCode?: string;
};

type FormItem = {
  inventory: string;
  quantity: string;
};

const STATUSES = [
  "Pending",
  "Processing",
  "Dispatched",
  "In Transit",
  "Delivered",
  "Cancelled",
];

const COLORS: Record<string, string> = {
  Pending: "#D97706",
  Processing: "#2563EB",
  Dispatched: "#7C3AED",
  "In Transit": "#0891B2",
  Delivered: "#059669",
  Cancelled: "#DC2626",
};

const getId = (value: any): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value._id || value.id || "");
};

const getName = (value: any, fallback = "Not assigned"): string => {
  if (!value) return fallback;
  if (typeof value === "string") return value;

  return (
    value.name ||
    value.productName ||
    value.companyName ||
    value.providerName ||
    value.warehouseCode ||
    fallback
  );
};

const unwrapList = (data: any, keys: string[]): any[] => {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }

  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const formatDate = (value?: string) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatMoney = (value?: number) => {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
};

const errorMessage = (error: any) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "decimal-pad";
  multiline?: boolean;
  editable?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType || "default"}
        multiline={multiline}
        editable={editable}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          !editable && styles.disabledInput,
        ]}
      />
    </View>
  );
}

function SelectField({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.selectField} onPress={onPress}>
        <Text
          numberOfLines={1}
          style={[styles.selectText, !value && styles.placeholderText]}
        >
          {value || placeholder}
        </Text>
        <ChevronDown size={18} color="#64748B" />
      </Pressable>
    </View>
  );
}

export default function ShipmentsScreen() {
  const insets = useSafeAreaInsets();

  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [inventory, setInventory] = useState<InventoryOption[]>([]);
  const [providers, setProviders] = useState<ProviderOption[]>([]);

  const [userRole, setUserRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const [screen, setScreen] = useState<"list" | "details" | "form">("list");
  const [selectedShipment, setSelectedShipment] =
    useState<Shipment | null>(null);
  const [editing, setEditing] = useState(false);

  const [picker, setPicker] = useState<
    "warehouse" | "provider" | "inventory" | null
  >(null);

  const [pickerTarget, setPickerTarget] = useState(0);

  const [form, setForm] = useState({
    shipmentNumber: "",
    warehouse: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    assignedProvider: "",
    estimatedDelivery: "",
    shippingCost: "0",
  });

  const [formItems, setFormItems] = useState<FormItem[]>([
    { inventory: "", quantity: "1" },
  ]);

  const canCreate = [
    "Admin",
    "COO",
    "Warehouse Manager",
    "Logistics Manager",
    "3PL Manager",
  ].includes(userRole);

  const canEdit = canCreate;
  const canDelete = ["Admin", "COO"].includes(userRole);

  const fetchShipments = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const response = await API.get("/shipments");
      const list = unwrapList(response.data, ["shipments"]);

      setShipments(list);
    } catch (error: any) {
      Alert.alert("Unable to load shipments", errorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchFormOptions = useCallback(async () => {
    const results = await Promise.allSettled([
      API.get("/warehouses"),
      API.get("/inventory"),
      API.get("/logistics-providers"),
    ]);

    if (results[0].status === "fulfilled") {
      setWarehouses(
        unwrapList(results[0].value.data, ["warehouses"])
      );
    }

    if (results[1].status === "fulfilled") {
      setInventory(
        unwrapList(results[1].value.data, ["inventory", "items"])
      );
    }

    if (results[2].status === "fulfilled") {
      setProviders(
        unwrapList(results[2].value.data, [
          "providers",
          "logisticsProviders",
        ])
      );
    }

    const failed = results
      .map((result, index) =>
        result.status === "rejected"
          ? ["Warehouses", "Inventory", "Logistics providers"][index]
          : null
      )
      .filter(Boolean);

    if (failed.length > 0) {
      Alert.alert(
        "Some form options could not load",
        `${failed.join(", ")} could not be loaded. Your backend role permissions may need adjustment.`
      );
    }
  }, []);

  useEffect(() => {
    const initialize = async () => {
      try {
        const user = await getUser();
        const role =
          typeof user?.role === "object"
            ? user?.role?.name
            : user?.role;

        setUserRole(role || "");
      } catch {
        setUserRole("");
      }

      await fetchShipments();
    };

    initialize();
  }, [fetchShipments]);

  const refresh = () => {
    setRefreshing(true);
    fetchShipments(false);
  };

  const filteredShipments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return shipments.filter((shipment) => {
      const matchesStatus =
        activeFilter === "All" || shipment.status === activeFilter;

      const warehouseName = getName(shipment.warehouse, "");
      const destination = shipment.destination || {};

      const matchesSearch =
        !query ||
        [
          shipment.shipmentNumber,
          shipment.status,
          warehouseName,
          destination.address,
          destination.city,
          destination.state,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [shipments, search, activeFilter]);

  const stats = useMemo(
    () => ({
      total: shipments.length,
      pending: shipments.filter((s) => s.status === "Pending").length,
      transit: shipments.filter((s) =>
        ["Dispatched", "In Transit"].includes(s.status)
      ).length,
      delivered: shipments.filter((s) => s.status === "Delivered").length,
    }),
    [shipments]
  );

  const openCreateForm = async () => {
    if (!canCreate) {
      Alert.alert("Permission denied", "You cannot create shipments.");
      return;
    }

    setEditing(false);
    setSelectedShipment(null);

    setForm({
      shipmentNumber: "",
      warehouse: "",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      assignedProvider: "",
      estimatedDelivery: "",
      shippingCost: "0",
    });

    setFormItems([{ inventory: "", quantity: "1" }]);
    setScreen("form");

    await fetchFormOptions();
  };

  const openEditForm = async () => {
    if (!selectedShipment || !canEdit) return;

    const shipment = selectedShipment;
    setEditing(true);

    setForm({
      shipmentNumber: shipment.shipmentNumber || "",
      warehouse: getId(shipment.warehouse),
      address: shipment.destination?.address || "",
      city: shipment.destination?.city || "",
      state: shipment.destination?.state || "",
      postalCode: shipment.destination?.postalCode || "",
      assignedProvider: getId(shipment.assignedProvider),
      estimatedDelivery: shipment.estimatedDelivery
        ? new Date(shipment.estimatedDelivery).toISOString().slice(0, 10)
        : "",
      shippingCost: String(shipment.shippingCost ?? 0),
    });

    setFormItems(
      (shipment.items || []).map((item) => ({
        inventory: getId(item.inventory),
        quantity: String(item.quantity),
      }))
    );

    setScreen("form");
    await fetchFormOptions();
  };

  const openDetails = async (shipment: Shipment) => {
    setSelectedShipment(shipment);
    setScreen("details");

    try {
      const response = await API.get(`/shipments/${shipment._id}`);
      const detailed = response.data?.shipment;

      if (detailed) {
        setSelectedShipment(detailed);
      }
    } catch {
      // Keep the list data if the detail request fails.
    }
  };

  const updateForm = (key: string, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const updateItem = (
    index: number,
    key: keyof FormItem,
    value: string
  ) => {
    setFormItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      )
    );
  };

  const addItemRow = () => {
    setFormItems((previous) => [
      ...previous,
      { inventory: "", quantity: "1" },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (formItems.length === 1) {
      setFormItems([{ inventory: "", quantity: "1" }]);
      return;
    }

    setFormItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  const selectedWarehouse = warehouses.find(
    (item) => item._id === form.warehouse
  );

  const selectedProvider = providers.find(
    (item) => item._id === form.assignedProvider
  );

  const getPickerOptions = () => {
    if (picker === "warehouse") {
      return warehouses.map((item) => ({
        id: item._id,
        label: item.name,
        description: item.warehouseCode || "",
      }));
    }

    if (picker === "provider") {
      return providers.map((item) => ({
        id: item._id,
        label: item.companyName || item.providerName || "Provider",
        description: item.providerCode || "",
      }));
    }

    if (picker === "inventory") {
      const warehouseId = form.warehouse;

      return inventory
        .filter((item) => {
          if (!warehouseId) return true;
          return getId(item.warehouse) === warehouseId;
        })
        .map((item) => ({
          id: item._id,
          label: item.productName,
          description: `${item.sku} • Available: ${item.quantity}`,
        }));
    }

    return [];
  };

  const openInventoryPicker = (index: number) => {
    setPickerTarget(index);
    setPicker("inventory");
  };

  const choosePickerOption = (id: string) => {
    if (picker === "warehouse") {
      updateForm("warehouse", id);
      setFormItems([{ inventory: "", quantity: "1" }]);
    } else if (picker === "provider") {
      updateForm("assignedProvider", id);
    } else if (picker === "inventory") {
      updateItem(pickerTarget, "inventory", id);
    }

    setPicker(null);
  };

  const saveShipment = async () => {
    if (!form.shipmentNumber.trim() && !editing) {
      Alert.alert("Required field", "Enter a shipment number.");
      return;
    }

    if (!editing && !form.warehouse) {
      Alert.alert("Required field", "Select a warehouse.");
      return;
    }

    if (
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim()
    ) {
      Alert.alert(
        "Required fields",
        "Enter the destination address, city and state."
      );
      return;
    }

    const validItems = formItems
      .filter((item) => item.inventory)
      .map((item) => ({
        inventory: item.inventory,
        quantity: Number(item.quantity),
      }));

    if (
      !editing &&
      (validItems.length === 0 ||
        validItems.some(
          (item) =>
            !Number.isInteger(item.quantity) || item.quantity < 1
        ))
    ) {
      Alert.alert(
        "Invalid items",
        "Select at least one inventory item and enter a valid quantity."
      );
      return;
    }

    const cost = Number(form.shippingCost || 0);

    if (!Number.isFinite(cost) || cost < 0) {
      Alert.alert(
        "Invalid shipping cost",
        "Enter a valid non-negative cost."
      );
      return;
    }

    const destination = {
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
    };

    try {
      setSaving(true);

      if (editing && selectedShipment) {
        const payload = {
          destination,
          assignedProvider: form.assignedProvider || null,
          estimatedDelivery: form.estimatedDelivery || null,
          shippingCost: cost,
        };

        await API.put(`/shipments/${selectedShipment._id}`, payload);

        Alert.alert("Success", "Shipment details updated.");
      } else {
        const payload = {
          shipmentNumber: form.shipmentNumber.trim(),
          warehouse: form.warehouse,
          destination,
          items: validItems,
          assignedProvider: form.assignedProvider || undefined,
          estimatedDelivery: form.estimatedDelivery || undefined,
          shippingCost: cost,
        };

        await API.post("/shipments", payload);

        Alert.alert(
          "Success",
          "Shipment created and inventory reserved."
        );
      }

      setScreen("list");
      setSelectedShipment(null);
      await fetchShipments(false);
    } catch (error: any) {
      Alert.alert("Unable to save shipment", errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = (status: string) => {
    if (!selectedShipment) return;

    Alert.alert(
      "Update shipment status",
      `Change status to "${status}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Update",
          onPress: async () => {
            try {
              setSaving(true);

              const response = await API.patch(
                `/shipments/${selectedShipment._id}/status`,
                { status }
              );

              const updated = response.data?.shipment;

              if (updated) {
                setSelectedShipment(updated);
              }

              await fetchShipments(false);
              Alert.alert("Success", "Shipment status updated.");
            } catch (error: any) {
              Alert.alert(
                "Status update failed",
                errorMessage(error)
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const deleteShipment = () => {
    if (!selectedShipment || !canDelete) return;

    Alert.alert(
      "Delete shipment",
      `Delete ${selectedShipment.shipmentNumber}? Reserved inventory will be restored if the shipment has not been cancelled.`,
      [
        { text: "Keep shipment", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);

              await API.delete(`/shipments/${selectedShipment._id}`);

              setScreen("list");
              setSelectedShipment(null);

              await fetchShipments(false);

              Alert.alert(
                "Deleted",
                "Shipment deleted successfully."
              );
            } catch (error: any) {
              Alert.alert(
                "Unable to delete shipment",
                errorMessage(error)
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const goBack = () => {
    if (picker) {
      setPicker(null);
      return;
    }

    if (screen === "details" || screen === "form") {
      setScreen(screen === "form" && editing ? "details" : "list");
    }
  };

  const renderShipment = ({ item }: { item: Shipment }) => {
    const statusColor = COLORS[item.status] || "#64748B";
    const destination = item.destination || {};

    return (
      <Pressable
        style={styles.shipmentCard}
        onPress={() => openDetails(item)}
      >
        <View style={styles.cardTop}>
          <View style={styles.cardIcon}>
            <Truck size={21} color="#2563EB" />
          </View>

          <View style={styles.cardHeading}>
            <Text style={styles.shipmentNumber}>
              {item.shipmentNumber}
            </Text>
            <Text style={styles.cardSubtext}>
              {getName(item.warehouse)}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${statusColor}18` },
            ]}
          >
            <Text style={[styles.statusText, { color: statusColor }]}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.routeRow}>
          <MapPin size={15} color="#64748B" />
          <Text style={styles.routeText} numberOfLines={1}>
            {destination.city || "Destination"},{" "}
            {destination.state || ""}
          </Text>
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.smallInfo}>
            <Package size={14} color="#64748B" />
            <Text style={styles.smallInfoText}>
              {item.items?.length || 0} item types
            </Text>
          </View>

          <View style={styles.smallInfo}>
            <CalendarDays size={14} color="#64748B" />
            <Text style={styles.smallInfoText}>
              {formatDate(item.estimatedDelivery)}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  const renderList = () => (
    <>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Shipments</Text>
          <Text style={styles.pageSubtitle}>
            Track and manage deliveries
          </Text>
        </View>

        <Pressable style={styles.refreshButton} onPress={refresh}>
          <RefreshCw size={19} color="#334155" />
        </Pressable>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: "#D97706" }]}>
            {stats.pending}
          </Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: "#0891B2" }]}>
            {stats.transit}
          </Text>
          <Text style={styles.statLabel}>In transit</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: "#059669" }]}>
            {stats.delivered}
          </Text>
          <Text style={styles.statLabel}>Delivered</Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Search size={18} color="#94A3B8" />

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search shipment, warehouse or city..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />

        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <X size={17} color="#64748B" />
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {["All", ...STATUSES].map((status) => {
          const active = activeFilter === status;

          return (
            <Pressable
              key={status}
              onPress={() => setActiveFilter(status)}
              style={[
                styles.filterChip,
                active && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.filterTextActive,
                ]}
              >
                {status}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>All shipments</Text>
        <Text style={styles.resultCount}>
          {filteredShipments.length} results
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.stateText}>Loading shipments...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredShipments}
          keyExtractor={(item) => item._id}
          renderItem={renderShipment}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor="#2563EB"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Box size={38} color="#94A3B8" />
              <Text style={styles.emptyTitle}>
                No shipments found
              </Text>
              <Text style={styles.emptySubtitle}>
                Try changing your search or status filter.
              </Text>
            </View>
          }
          scrollEnabled={false}
        />
      )}

      {canCreate && (
        <Pressable
          style={styles.floatingButton}
          onPress={openCreateForm}
        >
          <Plus size={21} color="#FFFFFF" />
          <Text style={styles.floatingButtonText}>
            Create shipment
          </Text>
        </Pressable>
      )}
    </>
  );

  const renderDetails = () => {
    if (!selectedShipment) return null;

    const shipment = selectedShipment;
    const statusColor = COLORS[shipment.status] || "#64748B";
    const terminal = ["Delivered", "Cancelled"].includes(
      shipment.status
    );

    return (
      <>
        <View style={styles.detailHeader}>
          <Pressable style={styles.backButton} onPress={goBack}>
            <ArrowLeft size={22} color="#0F172A" />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Shipment details</Text>
            <Text style={styles.pageSubtitle}>
              {shipment.shipmentNumber}
            </Text>
          </View>

          {canEdit && !terminal && (
            <Pressable
              style={styles.iconButton}
              onPress={openEditForm}
            >
              <Pencil size={19} color="#2563EB" />
            </Pressable>
          )}

          {canDelete && (
            <Pressable
              style={styles.iconButton}
              onPress={deleteShipment}
            >
              <Trash2 size={19} color="#DC2626" />
            </Pressable>
          )}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.detailContent}
        >
          <View style={styles.detailHero}>
            <View style={styles.detailHeroIcon}>
              <Truck size={28} color="#2563EB" />
            </View>

            <Text style={styles.detailNumber}>
              {shipment.shipmentNumber}
            </Text>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${statusColor}18` },
              ]}
            >
              <Text style={[styles.statusText, { color: statusColor }]}>
                {shipment.status}
              </Text>
            </View>
          </View>

          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>
              Delivery information
            </Text>

            <DetailRow
              icon={<Box size={17} color="#64748B" />}
              label="Warehouse"
              value={getName(shipment.warehouse)}
            />

            <DetailRow
              icon={<MapPin size={17} color="#64748B" />}
              label="Address"
              value={shipment.destination?.address || "Not available"}
            />

            <DetailRow
              icon={<MapPin size={17} color="#64748B" />}
              label="City / State"
              value={`${shipment.destination?.city || ""}, ${
                shipment.destination?.state || ""
              }`}
            />

            <DetailRow
              icon={<Package size={17} color="#64748B" />}
              label="Postal code"
              value={
                shipment.destination?.postalCode || "Not provided"
              }
            />
          </View>

          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Shipment items</Text>

            {(shipment.items || []).map((item, index) => {
              const inventoryItem = item.inventory;

              // A populated reference may be null if its inventory
              // record has been deleted from the database.
              const isPopulatedInventory =
                inventoryItem !== null &&
                typeof inventoryItem === "object";

              return (
                <View
                  key={`${getId(inventoryItem) || "item"}-${index}`}
                  style={styles.itemRow}
                >
                  <View style={styles.itemIcon}>
                    <Package size={18} color="#2563EB" />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>
                      {inventoryItem
                        ? getName(
                            inventoryItem,
                            "Inventory item"
                          )
                        : "Inventory item unavailable"}
                    </Text>

                    {isPopulatedInventory && (
                      <Text style={styles.itemSku}>
                        {inventoryItem.sku || "SKU unavailable"}
                      </Text>
                    )}
                  </View>

                  <Text style={styles.itemQuantity}>
                    Qty: {item.quantity}
                  </Text>
                </View>
              );
            })}

            {(!shipment.items || shipment.items.length === 0) && (
              <Text style={styles.mutedText}>
                No item information available.
              </Text>
            )}
          </View>

          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Logistics</Text>

            <DetailRow
              icon={<Truck size={17} color="#64748B" />}
              label="Assigned provider"
              value={getName(shipment.assignedProvider)}
            />

            <DetailRow
              icon={<CalendarDays size={17} color="#64748B" />}
              label="Estimated delivery"
              value={formatDate(shipment.estimatedDelivery)}
            />

            <DetailRow
              icon={<Check size={17} color="#64748B" />}
              label="Actual delivery"
              value={formatDate(shipment.actualDelivery)}
            />

            <DetailRow
              icon={<Clock size={17} color="#64748B" />}
              label="Created"
              value={formatDate(shipment.createdAt)}
            />

            <DetailRow
              icon={<Package size={17} color="#64748B" />}
              label="Shipping cost"
              value={formatMoney(shipment.shippingCost)}
            />
          </View>

          {canEdit && !terminal && (
            <View style={styles.detailCard}>
              <Text style={styles.sectionTitle}>Update status</Text>

              <Text style={styles.mutedText}>
                Choose the next shipment status.
              </Text>

              <View style={styles.statusOptions}>
                {STATUSES.filter(
                  (status) => status !== shipment.status
                ).map((status) => (
                  <Pressable
                    key={status}
                    style={[
                      styles.statusOption,
                      {
                        borderColor:
                          COLORS[status] || "#CBD5E1",
                      },
                    ]}
                    onPress={() => updateStatus(status)}
                  >
                    <Text
                      style={[
                        styles.statusOptionText,
                        {
                          color: COLORS[status] || "#334155",
                        },
                      ]}
                    >
                      {status}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {terminal && (
            <View style={styles.noticeBox}>
              <CircleAlert size={18} color="#64748B" />

              <Text style={styles.noticeText}>
                {shipment.status === "Delivered"
                  ? "This shipment has been delivered and its status cannot be changed."
                  : "This shipment has been cancelled and its status cannot be changed."}
              </Text>
            </View>
          )}
        </ScrollView>
      </>
    );
  };

  const renderForm = () => (
    <>
      <View style={styles.detailHeader}>
        <Pressable style={styles.backButton} onPress={goBack}>
          <ArrowLeft size={22} color="#0F172A" />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>
            {editing ? "Edit shipment" : "Create shipment"}
          </Text>

          <Text style={styles.pageSubtitle}>
            {editing
              ? "Update delivery information"
              : "Enter the shipment information"}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.formContent}
        >
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>
              Basic information
            </Text>

            {!editing && (
              <Field
                label="Shipment number *"
                value={form.shipmentNumber}
                onChangeText={(value) =>
                  updateForm("shipmentNumber", value)
                }
                placeholder="e.g. SHP-1001"
              />
            )}

            {!editing && (
              <SelectField
                label="Warehouse *"
                value={selectedWarehouse?.name || ""}
                placeholder="Select warehouse"
                onPress={() => setPicker("warehouse")}
              />
            )}

            <Text style={styles.label}>Destination</Text>

            <Field
              label="Address *"
              value={form.address}
              onChangeText={(value) =>
                updateForm("address", value)
              }
              placeholder="Street / building / area"
              multiline
            />

            <Field
              label="City *"
              value={form.city}
              onChangeText={(value) =>
                updateForm("city", value)
              }
              placeholder="City"
            />

            <Field
              label="State *"
              value={form.state}
              onChangeText={(value) =>
                updateForm("state", value)
              }
              placeholder="State"
            />

            <Field
              label="Postal code"
              value={form.postalCode}
              onChangeText={(value) =>
                updateForm("postalCode", value)
              }
              placeholder="Postal code"
              keyboardType="numeric"
            />
          </View>

          {!editing && (
            <View style={styles.formCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  Inventory items *
                </Text>

                <Pressable
                  style={styles.addItemButton}
                  onPress={addItemRow}
                >
                  <Plus size={16} color="#2563EB" />
                  <Text style={styles.addItemText}>Add item</Text>
                </Pressable>
              </View>

              {formItems.map((item, index) => {
                const selected = inventory.find(
                  (option) => option._id === item.inventory
                );

                return (
                  <View
                    key={index}
                    style={styles.formItemCard}
                  >
                    <View style={styles.itemFormHeader}>
                      <Text style={styles.itemFormTitle}>
                        Item {index + 1}
                      </Text>

                      <Pressable
                        onPress={() => removeItemRow(index)}
                      >
                        <X size={18} color="#DC2626" />
                      </Pressable>
                    </View>

                    <SelectField
                      label="Inventory item"
                      value={
                        selected
                          ? `${selected.productName} (${selected.sku})`
                          : ""
                      }
                      placeholder="Select inventory item"
                      onPress={() =>
                        openInventoryPicker(index)
                      }
                    />

                    <Field
                      label="Quantity"
                      value={item.quantity}
                      onChangeText={(value) =>
                        updateItem(index, "quantity", value)
                      }
                      keyboardType="numeric"
                      placeholder="Quantity"
                    />

                    {selected && (
                      <Text style={styles.availableText}>
                        Available stock: {selected.quantity}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>
              Logistics information
            </Text>

            <SelectField
              label="Logistics provider"
              value={
                selectedProvider?.companyName ||
                selectedProvider?.providerName ||
                ""
              }
              placeholder="Select provider (optional)"
              onPress={() => setPicker("provider")}
            />

            {form.assignedProvider ? (
              <Pressable
                onPress={() =>
                  updateForm("assignedProvider", "")
                }
                style={styles.clearSelection}
              >
                <X size={14} color="#DC2626" />
                <Text style={styles.clearSelectionText}>
                  Remove provider
                </Text>
              </Pressable>
            ) : null}

            <Field
              label="Estimated delivery (YYYY-MM-DD)"
              value={form.estimatedDelivery}
              onChangeText={(value) =>
                updateForm("estimatedDelivery", value)
              }
              placeholder="2026-12-20"
            />

            <Field
              label="Shipping cost (₹)"
              value={form.shippingCost}
              onChangeText={(value) =>
                updateForm("shippingCost", value)
              }
              keyboardType="decimal-pad"
              placeholder="0"
            />
          </View>

          <Pressable
            style={[
              styles.primaryButton,
              saving && styles.buttonDisabled,
            ]}
            onPress={saveShipment}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Check size={19} color="#FFFFFF" />
            )}

            <Text style={styles.primaryButtonText}>
              {saving
                ? "Saving..."
                : editing
                ? "Save changes"
                : "Create shipment"}
            </Text>
          </Pressable>

          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "left", "right"]}
    >
      <StatusBar barStyle="dark-content" />

      <View
        style={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        {screen === "list" && renderList()}
        {screen === "details" && renderDetails()}
        {screen === "form" && renderForm()}
      </View>

      <Modal
        visible={picker !== null}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setPicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPicker(null)}
          />

          <View
            style={[
              styles.pickerSheet,
              { paddingBottom: Math.max(insets.bottom, 18) },
            ]}
          >
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>
                {picker === "warehouse"
                  ? "Select warehouse"
                  : picker === "provider"
                  ? "Select logistics provider"
                  : "Select inventory item"}
              </Text>

              <Pressable onPress={() => setPicker(null)}>
                <X size={22} color="#334155" />
              </Pressable>
            </View>

            <FlatList
              data={getPickerOptions()}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  style={styles.pickerOption}
                  onPress={() => choosePickerOption(item.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerOptionTitle}>
                      {item.label}
                    </Text>

                    {!!item.description && (
                      <Text style={styles.pickerOptionDescription}>
                        {item.description}
                      </Text>
                    )}
                  </View>

                  <ChevronDown
                    size={17}
                    color="#94A3B8"
                    style={{
                      transform: [{ rotate: "-90deg" }],
                    }}
                  />
                </Pressable>
              )}
              ListEmptyComponent={
                <Text style={styles.pickerEmpty}>
                  No options available. Check your account permissions
                  and backend data.
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailRowIcon}>{icon}</View>

      <View style={{ flex: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    paddingBottom: 18,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#0F172A",
  },
  pageSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
  },
  refreshButton: {
    height: 42,
    width: 42,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 9,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 10,
  },
  statValue: {
    fontSize: 21,
    fontWeight: "800",
    color: "#0F172A",
  },
  statLabel: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
  },
  searchBox: {
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    color: "#0F172A",
    fontSize: 13,
    paddingVertical: 0,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 14,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  filterText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  resultCount: {
    color: "#64748B",
    fontSize: 12,
  },
  listContent: {
    paddingBottom: 100,
  },
  shipmentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    marginBottom: 11,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeading: {
    flex: 1,
  },
  shipmentNumber: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  cardSubtext: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 6,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 15,
  },
  routeText: {
    flex: 1,
    fontSize: 12,
    color: "#475569",
  },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 13,
    paddingTop: 11,
  },
  smallInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  smallInfoText: {
    fontSize: 11,
    color: "#64748B",
  },
  centerState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },
  stateText: {
    color: "#64748B",
    marginTop: 12,
    fontSize: 13,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 45,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
    marginTop: 12,
  },
  emptySubtitle: {
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
  },
  floatingButton: {
    position: "absolute",
    bottom: 12,
    right: 0,
    backgroundColor: "#2563EB",
    borderRadius: 15,
    paddingHorizontal: 17,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    elevation: 5,
  },
  floatingButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    paddingBottom: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: {
    paddingBottom: 25,
  },
  detailHero: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 18,
    padding: 20,
    marginBottom: 13,
  },
  detailHeroIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  detailNumber: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 10,
  },
  detailCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 16,
  },
  detailRowIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: {
    fontSize: 11,
    color: "#94A3B8",
  },
  detailValue: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "600",
    marginTop: 3,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  itemName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
  },
  itemSku: {
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 3,
  },
  itemQuantity: {
    color: "#334155",
    fontWeight: "700",
    fontSize: 12,
  },
  mutedText: {
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 8,
  },
  statusOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 13,
  },
  statusOption: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  statusOptionText: {
    fontSize: 11,
    fontWeight: "700",
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 13,
    borderRadius: 13,
    backgroundColor: "#F1F5F9",
    marginBottom: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: "#475569",
    lineHeight: 18,
  },
  formContent: {
    paddingBottom: 20,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
  },
  field: {
    marginTop: 14,
  },
  label: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    borderRadius: 11,
    paddingHorizontal: 12,
    color: "#0F172A",
    fontSize: 13,
  },
  multilineInput: {
    minHeight: 75,
    textAlignVertical: "top",
    paddingTop: 12,
  },
  disabledInput: {
    backgroundColor: "#F8FAFC",
    color: "#64748B",
  },
  selectField: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  selectText: {
    flex: 1,
    color: "#0F172A",
    fontSize: 13,
  },
  placeholderText: {
    color: "#94A3B8",
  },
  addItemButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  addItemText: {
    color: "#2563EB",
    fontSize: 12,
    fontWeight: "700",
  },
  formItemCard: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 13,
    padding: 12,
    marginTop: 12,
  },
  itemFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemFormTitle: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "800",
  },
  availableText: {
    color: "#059669",
    fontSize: 11,
    marginTop: 8,
  },
  clearSelection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    marginTop: 8,
  },
  clearSelectionText: {
    color: "#DC2626",
    fontSize: 11,
    fontWeight: "700",
  },
  primaryButton: {
    height: 52,
    borderRadius: 14,
    backgroundColor: "#2563EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: 3,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.45)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 18,
    maxHeight: "75%",
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  pickerTitle: {
    fontSize: 17,
    color: "#0F172A",
    fontWeight: "800",
  },
  pickerOption: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 12,
  },
  pickerOptionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
  },
  pickerOptionDescription: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 4,
  },
  pickerEmpty: {
    color: "#64748B",
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 30,
    lineHeight: 20,
  },
});
