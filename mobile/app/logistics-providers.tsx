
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
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Clock,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react-native";
import { router } from "expo-router";

import API from "../services/api";
import { getUser } from "../services/authStorage";

type ProviderStatus = "Active" | "Inactive" | "Under Review";

type LogisticsProvider = {
  _id: string;
  companyName: string;
  providerCode: string;
  contactPerson: string;
  email: string;
  phone: string;
  serviceAreas: string[];
  services: string[];
  contractStart?: string;
  contractEnd?: string;
  contractValue: number;
  status: ProviderStatus;
  createdAt?: string;
  updatedAt?: string;
};

type FormData = {
  companyName: string;
  providerCode: string;
  contactPerson: string;
  email: string;
  phone: string;
  serviceAreas: string;
  services: string[];
  contractStart: string;
  contractEnd: string;
  contractValue: string;
  status: ProviderStatus;
};

const SERVICE_OPTIONS = [
  "Road",
  "Rail",
  "Air",
  "Sea",
  "Last-Mile Delivery",
];

const STATUS_OPTIONS: ProviderStatus[] = [
  "Active",
  "Inactive",
  "Under Review",
];

const EMPTY_FORM: FormData = {
  companyName: "",
  providerCode: "",
  contactPerson: "",
  email: "",
  phone: "",
  serviceAreas: "",
  services: [],
  contractStart: "",
  contractEnd: "",
  contractValue: "0",
  status: "Active",
};

const COLORS = {
  background: "#F5F7FB",
  white: "#FFFFFF",
  text: "#172033",
  muted: "#7B8497",
  border: "#E6EAF0",
  primary: "#3157D5",
  lightBlue: "#EEF2FF",
  green: "#16845B",
  lightGreen: "#E8F7F0",
  red: "#D14343",
  lightRed: "#FDECEC",
  orange: "#B7791F",
  lightOrange: "#FFF5DF",
};

const getRoleName = (user: any): string => {
  if (!user?.role) return "";
  return typeof user.role === "string"
    ? user.role
    : user.role?.name || "";
};

const formatDate = (value?: string) => {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (value?: number) => {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "Active":
      return { backgroundColor: COLORS.lightGreen, color: COLORS.green };
    case "Inactive":
      return { backgroundColor: COLORS.lightRed, color: COLORS.red };
    default:
      return { backgroundColor: COLORS.lightOrange, color: COLORS.orange };
  }
};

const LogisticsProvidersScreen = () => {
  const insets = useSafeAreaInsets();

  const [providers, setProviders] = useState<LogisticsProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [userRole, setUserRole] = useState("");

  const [formVisible, setFormVisible] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [editingProvider, setEditingProvider] =
    useState<LogisticsProvider | null>(null);
  const [selectedProvider, setSelectedProvider] =
    useState<LogisticsProvider | null>(null);

  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);

  const canCreate = [
    "Admin",
    "COO",
    "Logistics Manager",
  ].includes(userRole);

  const canEdit = canCreate;

  const canDelete = [
    "Admin",
    "COO",
  ].includes(userRole);

  const fetchProviders = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const response = await API.get("/logistics-providers");

      if (response.data?.success) {
        setProviders(response.data.providers || []);
      } else {
        setProviders([]);
      }
    } catch (error: any) {
      console.error(
        "Fetch logistics providers error:",
        error.response?.data || error.message
      );

      Alert.alert(
        "Unable to load providers",
        error.response?.data?.message ||
          "Please check your connection and try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialize = async () => {
      try {
        const currentUser = await getUser();
        setUserRole(getRoleName(currentUser));
      } catch (error) {
        console.error("Unable to load user:", error);
      }

      await fetchProviders();
    };

    initialize();
  }, [fetchProviders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProviders(false);
  };

  const filteredProviders = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return providers;

    return providers.filter((provider) => {
      return [
        provider.companyName,
        provider.providerCode,
        provider.contactPerson,
        provider.email,
        provider.phone,
        ...(provider.serviceAreas || []),
        ...(provider.services || []),
        provider.status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [providers, search]);

  const activeCount = providers.filter(
    (provider) => provider.status === "Active"
  ).length;

  const inactiveCount = providers.filter(
    (provider) => provider.status === "Inactive"
  ).length;

  const reviewCount = providers.filter(
    (provider) => provider.status === "Under Review"
  ).length;

  const updateForm = (key: keyof FormData, value: any) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const openCreateForm = () => {
    setEditingProvider(null);
    setForm(EMPTY_FORM);
    setFormVisible(true);
  };

  const openEditForm = (provider: LogisticsProvider) => {
    setEditingProvider(provider);

    setForm({
      companyName: provider.companyName || "",
      providerCode: provider.providerCode || "",
      contactPerson: provider.contactPerson || "",
      email: provider.email || "",
      phone: provider.phone || "",
      serviceAreas: (provider.serviceAreas || []).join(", "),
      services: provider.services || [],
      contractStart: provider.contractStart
        ? provider.contractStart.slice(0, 10)
        : "",
      contractEnd: provider.contractEnd
        ? provider.contractEnd.slice(0, 10)
        : "",
      contractValue: String(provider.contractValue ?? 0),
      status: provider.status || "Active",
    });

    setDetailsVisible(false);
    setFormVisible(true);
  };

  const toggleService = (service: string) => {
    setForm((previous) => ({
      ...previous,
      services: previous.services.includes(service)
        ? previous.services.filter((item) => item !== service)
        : [...previous.services, service],
    }));
  };

  const validateDate = (value: string) => {
    if (!value.trim()) return true;
    return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) &&
      !Number.isNaN(new Date(`${value.trim()}T00:00:00`).getTime());
  };

  const handleSave = async () => {
    const {
      companyName,
      providerCode,
      contactPerson,
      email,
      phone,
      serviceAreas,
      services,
      contractStart,
      contractEnd,
      contractValue,
      status,
    } = form;

    if (
      !companyName.trim() ||
      !providerCode.trim() ||
      !contactPerson.trim() ||
      !email.trim() ||
      !phone.trim()
    ) {
      Alert.alert(
        "Required fields",
        "Please complete company name, provider code, contact person, email, and phone."
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    if (!validateDate(contractStart) || !validateDate(contractEnd)) {
      Alert.alert(
        "Invalid date",
        "Enter contract dates in YYYY-MM-DD format."
      );
      return;
    }

    if (
      contractStart &&
      contractEnd &&
      new Date(contractEnd) < new Date(contractStart)
    ) {
      Alert.alert(
        "Invalid contract period",
        "Contract end date cannot be before start date."
      );
      return;
    }

    const numericContractValue = Number(contractValue || 0);

    if (
      !Number.isFinite(numericContractValue) ||
      numericContractValue < 0
    ) {
      Alert.alert(
        "Invalid contract value",
        "Contract value must be a valid non-negative number."
      );
      return;
    }

    const payload = {
      companyName: companyName.trim(),
      providerCode: providerCode.trim().toUpperCase(),
      contactPerson: contactPerson.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      serviceAreas: serviceAreas
        .split(",")
        .map((area) => area.trim())
        .filter(Boolean),
      services,
      contractStart: contractStart.trim() || undefined,
      contractEnd: contractEnd.trim() || undefined,
      contractValue: numericContractValue,
      status,
    };

    try {
      setSaving(true);

      if (editingProvider) {
        await API.put(
          `/logistics-providers/${editingProvider._id}`,
          payload
        );

        Alert.alert("Success", "Provider updated successfully.");
      } else {
        await API.post("/logistics-providers", payload);
        Alert.alert("Success", "Provider created successfully.");
      }

      setFormVisible(false);
      setEditingProvider(null);
      setForm(EMPTY_FORM);

      await fetchProviders(false);
    } catch (error: any) {
      console.error(
        "Save provider error:",
        error.response?.data || error.message
      );

      Alert.alert(
        "Unable to save provider",
        error.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (provider: LogisticsProvider) => {
    Alert.alert(
      "Delete provider",
      `Are you sure you want to delete ${provider.companyName}? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await API.delete(
                `/logistics-providers/${provider._id}`
              );

              setDetailsVisible(false);
              setSelectedProvider(null);

              setProviders((previous) =>
                previous.filter((item) => item._id !== provider._id)
              );

              Alert.alert(
                "Deleted",
                "Logistics provider deleted successfully."
              );
            } catch (error: any) {
              Alert.alert(
                "Delete failed",
                error.response?.data?.message ||
                  "Unable to delete this provider."
              );
            }
          },
        },
      ]
    );
  };

  const openDetails = (provider: LogisticsProvider) => {
    setSelectedProvider(provider);
    setDetailsVisible(true);
  };

  const renderProvider = ({ item }: { item: LogisticsProvider }) => {
    const statusStyle = getStatusStyle(item.status);

    return (
      <Pressable
        style={styles.providerCard}
        onPress={() => openDetails(item)}
      >
        <View style={styles.providerTopRow}>
          <View style={styles.companyIcon}>
            <Building2 size={22} color={COLORS.primary} />
          </View>

          <View style={styles.providerMain}>
            <Text style={styles.companyName} numberOfLines={1}>
              {item.companyName}
            </Text>
            <Text style={styles.providerCode}>
              {item.providerCode}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusStyle.backgroundColor },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: statusStyle.color },
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.infoRow}>
          <Phone size={15} color={COLORS.muted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {item.phone}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Mail size={15} color={COLORS.muted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {item.email}
          </Text>
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.servicePreview}>
            <Truck size={15} color={COLORS.primary} />
            <Text style={styles.servicePreviewText} numberOfLines={1}>
              {(item.services || []).length
                ? item.services.join(", ")
                : "No services specified"}
            </Text>
          </View>

          <ChevronRight size={18} color={COLORS.muted} />
        </View>
      </Pressable>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Building2 size={30} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>
        {search ? "No matching providers" : "No providers yet"}
      </Text>
      <Text style={styles.emptyDescription}>
        {search
          ? "Try another company name, provider code, or service."
          : "Logistics providers added to your system will appear here."}
      </Text>

      {!search && canCreate && (
        <Pressable
          style={styles.primaryButton}
          onPress={openCreateForm}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>
            Add provider
          </Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right", "top"]}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={21} color={COLORS.text} />
          </Pressable>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Logistics Providers</Text>
            <Text style={styles.headerSubtitle}>
              Manage your logistics partners
            </Text>
          </View>

          <Pressable
            style={styles.refreshButton}
            onPress={() => fetchProviders()}
          >
            <RefreshCw size={19} color={COLORS.primary} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={[
            styles.contentContainer,
            { paddingBottom: Math.max(insets.bottom, 16) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <View>
                <Text style={styles.summaryLabel}>Total providers</Text>
                <Text style={styles.summaryNumber}>
                  {providers.length}
                </Text>
              </View>
              <View style={styles.summaryIcon}>
                <Truck size={24} color={COLORS.primary} />
              </View>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryStats}>
              <View style={styles.summaryStat}>
                <View style={[styles.statDot, { backgroundColor: COLORS.green }]} />
                <Text style={styles.statNumber}>{activeCount}</Text>
                <Text style={styles.statLabel}>Active</Text>
              </View>

              <View style={styles.summaryStat}>
                <View style={[styles.statDot, { backgroundColor: COLORS.red }]} />
                <Text style={styles.statNumber}>{inactiveCount}</Text>
                <Text style={styles.statLabel}>Inactive</Text>
              </View>

              <View style={styles.summaryStat}>
                <View style={[styles.statDot, { backgroundColor: COLORS.orange }]} />
                <Text style={styles.statNumber}>{reviewCount}</Text>
                <Text style={styles.statLabel}>Under review</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>All providers</Text>
              <Text style={styles.sectionSubtitle}>
                {filteredProviders.length} provider
                {filteredProviders.length === 1 ? "" : "s"} found
              </Text>
            </View>

            {canCreate && (
              <Pressable
                style={styles.addButton}
                onPress={openCreateForm}
              >
                <Plus size={17} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Add</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.searchContainer}>
            <Search size={19} color={COLORS.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search company, code, service..."
              placeholderTextColor="#9AA3B2"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")}>
                <X size={18} color={COLORS.muted} />
              </Pressable>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>
                Loading logistics providers...
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredProviders}
              renderItem={renderProvider}
              keyExtractor={(item) => item._id}
              scrollEnabled={false}
              contentContainerStyle={
                filteredProviders.length === 0
                  ? styles.emptyListContainer
                  : undefined
              }
              ListEmptyComponent={renderEmpty}
            />
          )}
        </ScrollView>
      </View>

      {/* CREATE / EDIT MODAL */}
      <Modal
        visible={formVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setFormVisible(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              paddingTop: insets.top + 12,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <KeyboardAvoidingView
            style={styles.modalKeyboard}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View style={styles.formModal}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {editingProvider ? "Edit provider" : "Add provider"}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    Enter the logistics partner details
                  </Text>
                </View>

                <Pressable
                  style={styles.closeButton}
                  onPress={() => setFormVisible(false)}
                >
                  <X size={21} color={COLORS.text} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.formContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.formSectionTitle}>
                  Company information
                </Text>

                <FormField
                  label="Company name *"
                  value={form.companyName}
                  onChangeText={(value) => updateForm("companyName", value)}
                  placeholder="e.g. Swift Logistics"
                />

                <FormField
                  label="Provider code *"
                  value={form.providerCode}
                  onChangeText={(value) => updateForm("providerCode", value)}
                  placeholder="e.g. LOG-001"
                  autoCapitalize="characters"
                />

                <FormField
                  label="Contact person *"
                  value={form.contactPerson}
                  onChangeText={(value) => updateForm("contactPerson", value)}
                  placeholder="Full name"
                />

                <FormField
                  label="Email address *"
                  value={form.email}
                  onChangeText={(value) => updateForm("email", value)}
                  placeholder="contact@company.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <FormField
                  label="Phone number *"
                  value={form.phone}
                  onChangeText={(value) => updateForm("phone", value)}
                  placeholder="Enter phone number"
                  keyboardType="phone-pad"
                />

                <Text style={styles.formSectionTitle}>
                  Services and coverage
                </Text>

                <Text style={styles.fieldLabel}>Services offered</Text>
                <View style={styles.chipContainer}>
                  {SERVICE_OPTIONS.map((service) => {
                    const selected = form.services.includes(service);

                    return (
                      <Pressable
                        key={service}
                        style={[
                          styles.selectionChip,
                          selected && styles.selectionChipActive,
                        ]}
                        onPress={() => toggleService(service)}
                      >
                        {selected && (
                          <Check size={14} color={COLORS.primary} />
                        )}
                        <Text
                          style={[
                            styles.selectionChipText,
                            selected && styles.selectionChipTextActive,
                          ]}
                        >
                          {service}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <FormField
                  label="Service areas"
                  value={form.serviceAreas}
                  onChangeText={(value) => updateForm("serviceAreas", value)}
                  placeholder="Indore, Bhopal, Mumbai"
                  multiline
                  helper="Separate multiple locations with commas."
                />

                <Text style={styles.formSectionTitle}>
                  Contract information
                </Text>

                <FormField
                  label="Contract start date"
                  value={form.contractStart}
                  onChangeText={(value) => updateForm("contractStart", value)}
                  placeholder="YYYY-MM-DD"
                />

                <FormField
                  label="Contract end date"
                  value={form.contractEnd}
                  onChangeText={(value) => updateForm("contractEnd", value)}
                  placeholder="YYYY-MM-DD"
                />

                <FormField
                  label="Contract value (₹)"
                  value={form.contractValue}
                  onChangeText={(value) => updateForm("contractValue", value)}
                  placeholder="0"
                  keyboardType="decimal-pad"
                />

                <Text style={styles.fieldLabel}>Provider status</Text>
                <View style={styles.chipContainer}>
                  {STATUS_OPTIONS.map((status) => {
                    const selected = form.status === status;
                    const statusStyle = getStatusStyle(status);

                    return (
                      <Pressable
                        key={status}
                        style={[
                          styles.statusOption,
                          selected && {
                            backgroundColor: statusStyle.backgroundColor,
                            borderColor: statusStyle.color,
                          },
                        ]}
                        onPress={() => updateForm("status", status)}
                      >
                        <Text
                          style={[
                            styles.statusOptionText,
                            selected && { color: statusStyle.color },
                          ]}
                        >
                          {status}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              <View style={styles.formFooter}>
                <Pressable
                  style={styles.cancelButton}
                  onPress={() => setFormVisible(false)}
                  disabled={saving}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.saveButton,
                    saving && styles.disabledButton,
                  ]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveButtonText}>
                      {editingProvider ? "Save changes" : "Create provider"}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* PROVIDER DETAILS MODAL */}
      <Modal
        visible={detailsVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setDetailsVisible(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              paddingTop: insets.top + 12,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <View style={styles.detailsModal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Provider details</Text>
                <Text style={styles.modalSubtitle}>
                  Complete partner information
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={() => setDetailsVisible(false)}
              >
                <X size={21} color={COLORS.text} />
              </Pressable>
            </View>

            {selectedProvider && (
              <>
                <ScrollView
                  style={styles.detailsScroll}
                  contentContainerStyle={styles.detailsContent}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.detailsCompany}>
                    <View style={styles.detailsCompanyIcon}>
                      <Building2 size={27} color={COLORS.primary} />
                    </View>

                    <Text style={styles.detailsCompanyName}>
                      {selectedProvider.companyName}
                    </Text>

                    <Text style={styles.detailsCode}>
                      {selectedProvider.providerCode}
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: getStatusStyle(
                            selectedProvider.status
                          ).backgroundColor,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: getStatusStyle(
                              selectedProvider.status
                            ).color,
                          },
                        ]}
                      >
                        {selectedProvider.status}
                      </Text>
                    </View>
                  </View>

                  <DetailRow
                    icon={<Phone size={17} color={COLORS.muted} />}
                    label="Contact person"
                    value={selectedProvider.contactPerson}
                  />

                  <DetailRow
                    icon={<Mail size={17} color={COLORS.muted} />}
                    label="Email"
                    value={selectedProvider.email}
                  />

                  <DetailRow
                    icon={<Phone size={17} color={COLORS.muted} />}
                    label="Phone"
                    value={selectedProvider.phone}
                  />

                  <DetailRow
                    icon={<MapPin size={17} color={COLORS.muted} />}
                    label="Service areas"
                    value={
                      selectedProvider.serviceAreas?.length
                        ? selectedProvider.serviceAreas.join(", ")
                        : "Not specified"
                    }
                  />

                  <DetailRow
                    icon={<Truck size={17} color={COLORS.muted} />}
                    label="Services"
                    value={
                      selectedProvider.services?.length
                        ? selectedProvider.services.join(", ")
                        : "Not specified"
                    }
                  />

                  <DetailRow
                    icon={<CalendarDays size={17} color={COLORS.muted} />}
                    label="Contract start"
                    value={formatDate(selectedProvider.contractStart)}
                  />

                  <DetailRow
                    icon={<CalendarDays size={17} color={COLORS.muted} />}
                    label="Contract end"
                    value={formatDate(selectedProvider.contractEnd)}
                  />

                  <DetailRow
                    icon={<Package size={17} color={COLORS.muted} />}
                    label="Contract value"
                    value={formatCurrency(selectedProvider.contractValue)}
                  />

                  <DetailRow
                    icon={<Clock size={17} color={COLORS.muted} />}
                    label="Created"
                    value={formatDate(selectedProvider.createdAt)}
                  />
                </ScrollView>

                {(canEdit || canDelete) && (
                  <View style={styles.detailsActions}>
                    {canEdit && (
                      <Pressable
                        style={styles.editButton}
                        onPress={() => openEditForm(selectedProvider)}
                      >
                        <Pencil size={17} color="#FFFFFF" />
                        <Text style={styles.actionButtonText}>Edit</Text>
                      </Pressable>
                    )}

                    {canDelete && (
                      <Pressable
                        style={styles.deleteButton}
                        onPress={() => handleDelete(selectedProvider)}
                      >
                        <Trash2 size={17} color={COLORS.red} />
                        <Text style={styles.deleteButtonText}>Delete</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

type FormFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "phone-pad" | "decimal-pad";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  helper?: string;
};

const FormField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  autoCapitalize = "sentences",
  multiline = false,
  helper,
}: FormFieldProps) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      style={[
        styles.input,
        multiline && styles.multilineInput,
      ]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#A0A8B6"
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      multiline={multiline}
      textAlignVertical={multiline ? "top" : "center"}
    />
    {helper && <Text style={styles.helperText}>{helper}</Text>}
  </View>
);

type DetailRowProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
};

const DetailRow = ({ icon, label, value }: DetailRowProps) => (
  <View style={styles.detailRow}>
    <View style={styles.detailIcon}>{icon}</View>
    <View style={styles.detailTextContainer}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || "Not specified"}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    minHeight: 76,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.lightBlue,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  summaryCard: {
    padding: 17,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  summaryNumber: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: "800",
    marginTop: 4,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },
  summaryStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },
  statNumber: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "800",
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  addButton: {
    height: 39,
    paddingHorizontal: 13,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
  searchContainer: {
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 0,
  },
  providerCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  providerTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  companyIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  providerMain: {
    flex: 1,
    marginLeft: 11,
    marginRight: 6,
  },
  companyName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
  },
  providerCode: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 13,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 9,
  },
  infoText: {
    flex: 1,
    color: "#596477",
    fontSize: 12,
  },
  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 3,
    paddingTop: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  servicePreview: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginRight: 8,
  },
  servicePreviewText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "600",
  },
  loadingContainer: {
    paddingVertical: 55,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 12,
  },
  emptyListContainer: {
    flexGrow: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 45,
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "800",
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 7,
    marginBottom: 18,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    paddingHorizontal: 17,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  modalKeyboard: {
    flex: 1,
    justifyContent: "center",
  },
  formModal: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    maxHeight: "100%",
    overflow: "hidden",
  },
  detailsModal: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    maxHeight: "100%",
    overflow: "hidden",
  },
  modalHeader: {
    paddingHorizontal: 18,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "800",
  },
  modalSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  closeButton: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  formScroll: {
    flexShrink: 1,
  },
  formContent: {
    padding: 18,
    paddingBottom: 24,
  },
  formSectionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 7,
    marginBottom: 14,
  },
  fieldContainer: {
    marginBottom: 15,
  },
  fieldLabel: {
    color: "#485267",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FBFCFE",
    paddingHorizontal: 12,
    color: COLORS.text,
    fontSize: 13,
  },
  multilineInput: {
    minHeight: 75,
    paddingTop: 12,
  },
  helperText: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  selectionChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  selectionChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.lightBlue,
  },
  selectionChipText: {
    color: "#626D80",
    fontSize: 11,
    fontWeight: "600",
  },
  selectionChipTextActive: {
    color: COLORS.primary,
  },
  statusOption: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: COLORS.white,
  },
  statusOptionText: {
    color: "#626D80",
    fontSize: 11,
    fontWeight: "700",
  },
  formFooter: {
    flexDirection: "row",
    gap: 10,
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  cancelButton: {
    flex: 1,
    height: 47,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
  },
  saveButton: {
    flex: 1.5,
    height: 47,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.65,
  },
  detailsScroll: {
    flexShrink: 1,
  },
  detailsContent: {
    padding: 18,
    paddingBottom: 20,
  },
  detailsCompany: {
    alignItems: "center",
    paddingBottom: 20,
    marginBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailsCompanyIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 11,
  },
  detailsCompanyName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  detailsCode: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F2F6",
  },
  detailIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },
  detailTextContainer: {
    flex: 1,
    paddingTop: 2,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "600",
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
    lineHeight: 19,
  },
  detailsActions: {
    flexDirection: "row",
    gap: 10,
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  editButton: {
    flex: 1,
    height: 46,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  deleteButton: {
    flex: 1,
    height: 46,
    borderRadius: 11,
    backgroundColor: COLORS.lightRed,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  deleteButtonText: {
    color: COLORS.red,
    fontSize: 13,
    fontWeight: "800",
  },
});

export default LogisticsProvidersScreen;
