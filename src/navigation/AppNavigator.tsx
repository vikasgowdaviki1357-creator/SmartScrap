// src/navigation/AppNavigator.tsx
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { AddItemDetailsScreen } from '../screens/AddItemDetailsScreen';
import { AdminDisputesScreen } from '../screens/AdminDisputesScreen';
import { EmailVerificationScreen } from '../screens/EmailVerificationScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { JunkyardRatesScreen } from '../screens/JunkyardRatesScreen';
import { MyOrdersScreen } from '../screens/MyOrdersScreen';
import { MyProfileScreen } from '../screens/MyProfileScreen';
import { NearbyJunkyardsScreen } from '../screens/NearbyJunkyardsScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { PaymentSummaryScreen } from '../screens/PaymentSummaryScreen';
import { PickupConfirmationScreen } from '../screens/PickupConfirmationScreen';
import { PickupInProgressScreen } from '../screens/PickupInProgressScreen';
import { SchedulePickupScreen } from '../screens/SchedulePickupScreen';
import { ScrapClassifierScreen } from '../screens/ScrapClassifierScreen';
import { SelectCategoryScreen } from '../screens/SelectCategoryScreen';
import { TransparentPricingScreen } from '../screens/TransparentPricingScreen';
import { WeighVerifyScreen } from '../screens/WeighVerifyScreen';
import { Colors } from '../theme/colors';
import { RootStackParamList } from '../types';
import { BottomTabNavigator } from './BottomTabNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { isLoading, isAuthenticated } = useAuth();

  // Show spinner while restoring session from stored token
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={isAuthenticated ? 'MainTabs' : 'Onboarding'}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* Screen 1: Onboarding / Auth */}
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />

        {/* Bottom Tab Container (Screens 2, 3, 11, 12 with tab bar) */}
        <Stack.Screen name="MainTabs" component={BottomTabNavigator} />

        {/* Screen 3: Select Scrap Category */}
        <Stack.Screen name="SelectCategory" component={SelectCategoryScreen} />
        <Stack.Screen name="ScrapClassifier" component={ScrapClassifierScreen} />
        <Stack.Screen name="NearbyJunkyards" component={NearbyJunkyardsScreen} />
        <Stack.Screen name="JunkyardRates" component={JunkyardRatesScreen} />

        {/* Screen 4: Add Item Details */}
        <Stack.Screen name="AddItemDetails" component={AddItemDetailsScreen} />

        {/* Screen 5: Transparent Pricing */}
        <Stack.Screen name="TransparentPricing" component={TransparentPricingScreen} />

        {/* Screen 6: Schedule Pickup */}
        <Stack.Screen name="SchedulePickup" component={SchedulePickupScreen} />

        {/* Screen 7: Pickup Confirmation */}
        <Stack.Screen name="PickupConfirmation" component={PickupConfirmationScreen} />

        {/* Screen 8: Pickup in Progress */}
        <Stack.Screen name="PickupInProgress" component={PickupInProgressScreen} />

        {/* Screen 9: Weigh & Verify */}
        <Stack.Screen name="WeighVerify" component={WeighVerifyScreen} />

        {/* Screen 10: Payment Summary */}
        <Stack.Screen name="PaymentSummary" component={PaymentSummaryScreen} />
        <Stack.Screen name="AdminDisputes" component={AdminDisputesScreen} />

        {/* Screen 11: My Orders (direct stack route) */}
        <Stack.Screen name="MyOrders" component={MyOrdersScreen} />

        {/* Screen 12: My Profile (direct stack route) */}
        <Stack.Screen name="MyProfile" component={MyProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
