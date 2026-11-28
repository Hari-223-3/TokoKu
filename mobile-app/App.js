import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LoadingView } from "./src/components/Feedback";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import AccountScreen from "./src/screens/AccountScreen";
import AssistantScreen from "./src/screens/AssistantScreen";
import CatalogScreen from "./src/screens/CatalogScreen";
import LoginScreen from "./src/screens/LoginScreen";
import OrderFormScreen from "./src/screens/OrderFormScreen";
import OrdersScreen from "./src/screens/OrdersScreen";
import ProductDetailScreen from "./src/screens/ProductDetailScreen";
import { colors } from "./src/theme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.coral, background: colors.ivory, card: colors.ivorySoft },
};

const headerOptions = {
  headerTitleStyle: { fontWeight: "800", color: colors.ink },
  headerTintColor: colors.ink,
  headerShadowVisible: false,
};

const TAB_ICONS = {
  Catalog: "storefront-outline",
  Assistant: "sparkles-outline",
  Orders: "receipt-outline",
  Account: "person-circle-outline",
};

// Menu bawah setelah login: Katalog, Asisten AI, Pesanan, Akun
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerOptions,
        tabBarActiveTintColor: colors.coral,
        tabBarInactiveTintColor: colors.muted,
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Catalog" component={CatalogScreen} options={{ title: "Katalog" }} />
      <Tab.Screen name="Assistant" component={AssistantScreen} options={{ title: "Asisten AI" }} />
      <Tab.Screen name="Orders" component={OrdersScreen} options={{ title: "Pesanan" }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: "Akun" }} />
    </Tab.Navigator>
  );
}

// Belum login -> layar Login/Daftar. Sudah login -> menu utama + layar detail & form pesanan.
function RootNavigator() {
  const { user, restoring } = useAuth();
  if (restoring) return <LoadingView text="Menyiapkan TokoKu..." />;

  return (
    <Stack.Navigator screenOptions={headerOptions}>
      {user ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: "Detail Produk" }} />
          <Stack.Screen name="OrderForm" component={OrderFormScreen} options={{ title: "Buat Pesanan" }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen
            name="Register"
            component={LoginScreen}
            initialParams={{ mode: "register" }}
            options={{ title: "Daftar" }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer theme={navigationTheme}>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
