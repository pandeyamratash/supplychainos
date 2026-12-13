import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="warehouses" />
      <Stack.Screen name="inventory" />
      <Stack.Screen name="shipments" />
    </Stack>
  );
}