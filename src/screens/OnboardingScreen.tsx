import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

type OnboardingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Onboarding'>;

interface Props {
  navigation: OnboardingScreenNavigationProp;
}

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('9845012345');
  const [loggingIn, setLoggingIn] = useState(false);

  const handleGetStarted = () => {
    navigation.replace('MainTabs');
  };

  const handleLoginSubmit = () => {
    if (phoneNumber.length < 10) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoggingIn(true);
    setTimeout(() => {
      setLoggingIn(false);
      setLoginModalVisible(false);
      navigation.replace('MainTabs');
    }, 600);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      {/* Top Hero Branding */}
      <View style={styles.topBar}>
        <View style={styles.brandBadge}>
          <Ionicons name="leaf" size={20} color={Colors.primary} />
          <Text style={styles.brandBadgeText}>SMART SCRAP</Text>
        </View>
        <Text style={styles.countryTag}>India's Eco-Platform</Text>
      </View>

      {/* Environmental Hero Image */}
      <View style={styles.imageContainer}>
        <Image
          source={require('../../assets/images/hero_environment.jpg')}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <View style={styles.imageOverlayBadge}>
          <Ionicons name="shield-checkmark" size={16} color={Colors.success} />
          <Text style={styles.imageOverlayText}>100% Certified Doorstep Recycling</Text>
        </View>
      </View>

      {/* App Slogan & Content */}
      <View style={styles.contentContainer}>
        <Text style={styles.slogan}>Turn Your Scrap Into Cash & A Greener Planet</Text>
        <Text style={styles.subSlogan}>
          Transparent rates, digital scales, on-demand doorstep pickup and instant UPI payouts for
          paper, plastic, metal, and e-waste.
        </Text>

        {/* Feature Highlights */}
        <View style={styles.featuresRow}>
          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="scale-outline" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.featureLabel}>Digital Weight</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="flash-outline" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.featureLabel}>Instant UPI</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="car-outline" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.featureLabel}>Free Pickup</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            title="Get Started"
            onPress={handleGetStarted}
            icon="arrow-forward"
            iconPosition="right"
            style={styles.primaryBtn}
          />
          <Button
            title="Login to Account"
            variant="outline"
            onPress={() => setLoginModalVisible(true)}
            style={styles.secondaryBtn}
          />
        </View>
      </View>

      {/* Login Flow Modal */}
      <Modal
        visible={loginModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLoginModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Welcome Back</Text>
              <TouchableOpacity onPress={() => setLoginModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Enter your mobile number to sign in or register instantly.
            </Text>

            <View style={styles.inputContainer}>
              <Text style={styles.prefixText}>+91</Text>
              <TextInput
                style={styles.phoneInput}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                maxLength={10}
                placeholder="Mobile Number"
              />
            </View>

            <Button
              title="Verify & Continue"
              loading={loggingIn}
              onPress={handleLoginSubmit}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 4,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySurface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  brandBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  countryTag: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  imageContainer: {
    height: '42%',
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    marginVertical: 12,
    backgroundColor: '#E2E8F0',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlayBadge: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imageOverlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  slogan: {
    ...Typography.h1,
    color: Colors.primaryDark,
    textAlign: 'center',
    marginTop: 4,
  },
  subSlogan: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 8,
  },
  featuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 12,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  featureItem: {
    alignItems: 'center',
    gap: 4,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 8,
  },
  primaryBtn: {
    width: '100%',
  },
  secondaryBtn: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  modalSubtitle: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    marginTop: 6,
    marginBottom: 18,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAF8',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginRight: 10,
  },
  phoneInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
});
