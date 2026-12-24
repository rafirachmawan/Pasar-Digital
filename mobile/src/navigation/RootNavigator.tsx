import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppConfig } from '../core/config/appConfig';
import {
  registerForPushNotificationsAsync,
  unregisterPushTokenAsync,
} from '../core/notifications/pushNotifications';
import { BrandSplashScreen } from '../core/components/BrandSplashScreen';
import { Colors } from '../core/theme';
import {
  AppVersionInfo,
  appVersionApi,
} from '../features/app_version/api/appVersionApi';
import { AffiliateScreen } from '../features/affiliate/screens/AffiliateScreen';
import { AppUpdateModal } from '../features/app_version/components/AppUpdateModal';
import { useAuthStore } from '../features/auth/hooks/useAuthStore';
import { useCartStore } from '../features/cart/hooks/useCartStore';
import { useWishlistStore } from '../features/wishlist/hooks/useWishlistStore';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { ProfileScreen } from '../features/auth/screens/ProfileScreen';
import { WelcomeScreen } from '../features/auth/screens/WelcomeScreen';
import { CartScreen } from '../features/cart/screens/CartScreen';
import { ChatListScreen } from '../features/chat/screens/ChatListScreen';
import { ChatRoomScreen } from '../features/chat/screens/ChatRoomScreen';
import { CsChatScreen } from '../features/cs/screens/CsChatScreen';
import { CheckoutScreen } from '../features/checkout/screens/CheckoutScreen';
import { ProductItem } from '../features/home/api/homeTypes';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { LibraryScreen } from '../features/library/screens/LibraryScreen';
import { StorybookReaderScreen } from '../features/library/screens/StorybookReaderScreen';
import { WorksheetCanvasScreen } from '../features/library/screens/WorksheetCanvasScreen';
import { NotificationsScreen } from '../features/notifications/screens/NotificationsScreen';
import { OrderHistoryScreen } from '../features/orders/screens/OrderHistoryScreen';
import { PriorityPromoScreen } from '../features/priority_promo/screens/PriorityPromoScreen';
import { PrivacyPolicyScreen } from '../features/privacy/screens/PrivacyPolicyScreen';
import { EditProductScreen } from '../features/product/screens/EditProductScreen';
import { ProductDetailScreen } from '../features/product/screens/ProductDetailScreen';
import { UploadProductScreen } from '../features/product/screens/UploadProductScreen';
import { StoreModel } from '../features/store/api/storeTypes';
import { EditStoreScreen } from '../features/store/screens/EditStoreScreen';
import { OpenStoreScreen } from '../features/store/screens/OpenStoreScreen';
import { SellerDashboardScreen } from '../features/store/screens/SellerDashboardScreen';
import { StoreProfileScreen } from '../features/store/screens/StoreProfileScreen';
import { WalletScreen } from '../features/wallet/screens/WalletScreen';
import { WishlistScreen } from '../features/wishlist/screens/WishlistScreen';
import { FloatingTabBar } from './FloatingTabBar';

export type RootStackParamList = {
  MainTabs: undefined;
  Login: undefined;
  ProductDetail: { productId: string };
  Checkout: { product?: ProductItem; products?: ProductItem[]; orderId?: string };
  StoreProfile: { storeId: string };
  OpenStore: undefined;
  EditStore: { store: StoreModel };
  SellerDashboard: undefined;
  UploadProduct: undefined;
  EditProduct: { product: ProductItem };
  Wallet: undefined;
  PriorityPromo: undefined;
  OrderHistory: undefined;
  Wishlist: undefined;
  Notifications: undefined;
  ChatList: undefined;
  ChatRoom: {
    storeId: string;
    buyerId: string;
    title?: string;
    product?: {
      id: string;
      title: string;
      price: number;
      file_format: string;
      preview_url?: string | null;
    };
  };
  CsChat: undefined;
  Affiliate: undefined;
  StorybookReader: {
    productId?: string;
    title: string;
    storyContent: string;
    previewUrls?: string[];
    storeName?: string;
  };
  WorksheetCanvas: {
    productId: string;
    title: string;
    previewUrls?: string[];
  };
  PrivacyPolicy: undefined;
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
  const hydrateCart = useCartStore((s) => s.hydrateCart);
  const [showAuthFromWelcome, setShowAuthFromWelcome] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<AppVersionInfo | null>(
    null
  );

  useEffect(() => {
    void hydrateSession();
    void hydrateCart();
  }, [hydrateSession, hydrateCart]);

  useEffect(() => {
    if (user) {
      void useWishlistStore.getState().loadWishlist();
      void registerForPushNotificationsAsync().catch(() => {});
    } else {
      useWishlistStore.getState().clearWishlist();
      void unregisterPushTokenAsync().catch(() => {});
    }
  }, [user]);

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
    return <BrandSplashScreen />;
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
          <Stack.Screen
            name="Wishlist"
            component={WishlistScreen}
            options={{ title: 'Produk Favorit' }}
          />
          <Stack.Screen
            name="EditProduct"
            component={EditProductScreen}
            options={{ title: 'Edit Produk' }}
          />
          <Stack.Screen
            name="EditStore"
            component={EditStoreScreen}
            options={{ title: 'Edit Profil Toko' }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ title: 'Notifikasi' }}
          />
          <Stack.Screen
            name="ChatList"
            component={ChatListScreen}
            options={{ title: 'Pesan / Chat' }}
          />
          <Stack.Screen
            name="CsChat"
            component={CsChatScreen}
            options={{ title: 'CS Digimart' }}
          />
          <Stack.Screen
            name="Affiliate"
            component={AffiliateScreen}
            options={{ title: 'Program Affiliate' }}
          />
          <Stack.Screen
            name="StorybookReader"
            component={StorybookReaderScreen}
            options={{ title: 'Storybook' }}
          />
          <Stack.Screen
            name="WorksheetCanvas"
            component={WorksheetCanvasScreen}
            options={{ title: 'Lembar Worksheet' }}
          />
          <Stack.Screen
            name="PrivacyPolicy"
            component={PrivacyPolicyScreen}
            options={{ title: 'Kebijakan Privasi' }}
          />
          <Stack.Screen
            name="ChatRoom"
            component={ChatRoomScreen}
            options={{ title: 'Chat' }}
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
