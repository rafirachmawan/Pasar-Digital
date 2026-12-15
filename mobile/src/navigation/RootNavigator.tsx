import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppConfig } from '../core/config/appConfig';
import { AppLoadingView } from '../core/components/StateViews';
import { Colors } from '../core/theme';
import {
  AppVersionInfo,
  appVersionApi,
} from '../features/app_version/api/appVersionApi';
import { AppUpdateModal } from '../features/app_version/components/AppUpdateModal';
import { useAuthStore } from '../features/auth/hooks/useAuthStore';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { ProfileScreen } from '../features/auth/screens/ProfileScreen';
import { WelcomeScreen } from '../features/auth/screens/WelcomeScreen';
import { CartScreen } from '../features/cart/screens/CartScreen';
import { CheckoutScreen } from '../features/checkout/screens/CheckoutScreen';
import { ProductItem } from '../features/home/api/homeTypes';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { LibraryScreen } from '../features/library/screens/LibraryScreen';
import { OrderHistoryScreen } from '../features/orders/screens/OrderHistoryScreen';
import { PriorityPromoScreen } from '../features/priority_promo/screens/PriorityPromoScreen';
import { ProductDetailScreen } from '../features/product/screens/ProductDetailScreen';
import { UploadProductScreen } from '../features/product/screens/UploadProductScreen';
import { OpenStoreScreen } from '../features/store/screens/OpenStoreScreen';
import { SellerDashboardScreen } from '../features/store/screens/SellerDashboardScreen';
import { StoreProfileScreen } from '../features/store/screens/StoreProfileScreen';
import { WalletScreen } from '../features/wallet/screens/WalletScreen';
import { FloatingTabBar } from './FloatingTabBar';

export type RootStackParamList = {
  MainTabs: undefined;
  Login: undefined;
  ProductDetail: { productId: string };
  Checkout: { product?: ProductItem; products?: ProductItem[]; orderId?: string };
  StoreProfile: { storeId: string };
  OpenStore: undefined;
  SellerDashboard: undefined;
  UploadProduct: undefined;
  Wallet: undefined;
  PriorityPromo: undefined;
  OrderHistory: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { user, hasEnteredApp, isHydrated, hydrateSession, enterAsGuest } =
    useAuthStore();
  const [showAuthFromWelcome, setShowAuthFromWelcome] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<AppVersionInfo | null>(
    null
  );

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    appVersionApi
      .checkVersion()
      .then((info) => {
        if (info.version_code > AppConfig.currentVersionCode) {
          setPendingUpdate(info);
        }
      })
      .catch(() => {});
  }, []);

  if (!isHydrated) {
    return <AppLoadingView />;
  }

  if (!hasEnteredApp && !user) {
    if (showAuthFromWelcome) {
      return (
        <LoginScreen
          onSuccess={() => {
            setShowAuthFromWelcome(false);
          }}
        />
      );
    }
    return (
      <WelcomeScreen
        onPressSignIn={() => {
          setShowAuthFromWelcome(true);
        }}
      />
    );
  }

  return (
    <>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: Colors.surface },
            headerShadowVisible: false,
            headerTitleStyle: {
              fontSize: 16,
              fontWeight: '600',
              color: Colors.textPrimary,
            },
            headerTintColor: Colors.textPrimary,
          }}
        >
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Login"
            options={{ headerShown: false }}
          >
            {({ navigation }) => (
              <LoginScreen
                onBack={
                  navigation.canGoBack() ? () => navigation.goBack() : undefined
                }
                onSuccess={() => {
                  enterAsGuest();
                  if (navigation.canGoBack()) {
                    navigation.goBack();
                  } else {
                    navigation.navigate('MainTabs');
                  }
                }}
              />
            )}
          </Stack.Screen>
          <Stack.Screen
            name="ProductDetail"
            component={ProductDetailScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="StoreProfile"
            component={StoreProfileScreen}
            options={{ title: 'Profil Toko' }}
          />
          <Stack.Screen
            name="OpenStore"
            component={OpenStoreScreen}
            options={{ title: 'Buka Toko' }}
          />
          <Stack.Screen
            name="SellerDashboard"
            component={SellerDashboardScreen}
            options={{ title: 'Dashboard Toko' }}
          />
          <Stack.Screen
            name="UploadProduct"
            component={UploadProductScreen}
            options={{ title: 'Unggah Produk Digital' }}
          />
          <Stack.Screen
            name="Wallet"
            component={WalletScreen}
            options={{ title: 'Saldo & Tarik Dana' }}
          />
          <Stack.Screen
            name="PriorityPromo"
            component={PriorityPromoScreen}
            options={{ title: 'Toko Prioritas' }}
          />
          <Stack.Screen
            name="OrderHistory"
            component={OrderHistoryScreen}
            options={{ title: 'Riwayat Pesanan' }}
          />
        </Stack.Navigator>
      </NavigationContainer>

      <AppUpdateModal
        version={pendingUpdate}
        onDismiss={() => setPendingUpdate(null)}
      />
    </>
  );
}
