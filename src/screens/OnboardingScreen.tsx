// src/screens/OnboardingScreen.tsx
// UPDATED: Real JWT authentication — register and login connect to the backend.
// UI design and green-and-white theme are fully preserved.
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { getBaseUrl, setCustomApiUrl } from '../services/api';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

type OnboardingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Onboarding'>;

interface Props {
  navigation: OnboardingScreenNavigationProp;
}

type ModalMode = 'LOGIN' | 'REGISTER';

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('LOGIN');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Server URL configuration
  const [currentServerUrl, setCurrentServerUrl] = useState('http://192.168.1.10:5000/api');
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');

  useEffect(() => {
    getBaseUrl().then((url) => {
      setCurrentServerUrl(url);
      setCustomUrlInput(url);
    });
  }, [modalVisible, serverModalVisible]);

  // Login fields
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const openLogin = () => { setModalMode('LOGIN'); setModalVisible(true); };
  const openRegister = () => { setModalMode('REGISTER'); setModalVisible(true); };
  const closeModal = () => { setModalVisible(false); setIsSubmitting(false); };

  const handleLogin = async () => {
    if (!loginPhone.trim() || !loginPassword.trim()) {
      Alert.alert('Required', 'Please enter your phone number and password.');
      return;
    }
    const phone = loginPhone.trim().startsWith('+91') ? loginPhone.trim() : `+91${loginPhone.trim()}`;
    setIsSubmitting(true);
    try {
      await login(phone, loginPassword.trim());
      closeModal();
      navigation.replace('MainTabs');
    } catch (err: any) {
      Alert.alert('Login Failed', err.message || 'Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (!regName.trim() || !regPhone.trim() || !regPassword.trim()) {
      Alert.alert('Required', 'Please fill in name, phone and password.');
      return;
    }
    if (regPassword !== regConfirm) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }
    if (regPassword.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    const phone = regPhone.trim().startsWith('+91') ? regPhone.trim() : `+91${regPhone.trim()}`;
    setIsSubmitting(true);
    try {
      await register(regName.trim(), phone, regPassword.trim(), regEmail.trim() || undefined);
      closeModal();
      navigation.replace('MainTabs');
    } catch (err: any) {
      Alert.alert('Registration Failed', err.message || 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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
            title="Create Account"
            onPress={openRegister}
            icon="person-add-outline"
            iconPosition="left"
            style={styles.primaryBtn}
          />
          <Button
            title="Login to Account"
            variant="outline"
            onPress={openLogin}
            style={styles.secondaryBtn}
          />
        </View>
      </View>

      {/* Auth Modal — Login or Register */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Tab Switcher */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalMode === 'LOGIN' ? 'Welcome Back' : 'Create Account'}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modeSwitch}>
              <TouchableOpacity
                style={[styles.modeBtn, modalMode === 'LOGIN' && styles.modeBtnActive]}
                onPress={() => setModalMode('LOGIN')}
              >
                <Text style={[styles.modeBtnText, modalMode === 'LOGIN' && styles.modeBtnTextActive]}>Login</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeBtn, modalMode === 'REGISTER' && styles.modeBtnActive]}
                onPress={() => setModalMode('REGISTER')}
              >
                <Text style={[styles.modeBtnText, modalMode === 'REGISTER' && styles.modeBtnTextActive]}>Register</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {modalMode === 'LOGIN' ? (
                <>
                  <Text style={styles.inputLabel}>Mobile Number</Text>
                  <View style={styles.phoneRow}>
                    <Text style={styles.prefixText}>+91</Text>
                    <TextInput
                      style={styles.phoneInput}
                      value={loginPhone}
                      onChangeText={setLoginPhone}
                      keyboardType="phone-pad"
                      maxLength={10}
                      placeholder="10-digit mobile"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>

                  <Text style={styles.inputLabel}>Password</Text>
                  <TextInput
                    style={styles.textInput}
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                    secureTextEntry
                    placeholder="Enter your password"
                    placeholderTextColor={Colors.textMuted}
                  />

                  <Button
                    title="Login"
                    loading={isSubmitting}
                    onPress={handleLogin}
                    style={{ marginTop: 16 }}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.inputLabel}>Full Name *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={regName}
                    onChangeText={setRegName}
                    placeholder="Your full name"
                    placeholderTextColor={Colors.textMuted}
                  />

                  <Text style={styles.inputLabel}>Mobile Number *</Text>
                  <View style={styles.phoneRow}>
                    <Text style={styles.prefixText}>+91</Text>
                    <TextInput
                      style={styles.phoneInput}
                      value={regPhone}
                      onChangeText={setRegPhone}
                      keyboardType="phone-pad"
                      maxLength={10}
                      placeholder="10-digit mobile"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>

                  <Text style={styles.inputLabel}>Email (Optional)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={regEmail}
                    onChangeText={setRegEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="your@email.com"
                    placeholderTextColor={Colors.textMuted}
                  />

                  <Text style={styles.inputLabel}>Password * (min 6 chars)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={regPassword}
                    onChangeText={setRegPassword}
                    secureTextEntry
                    placeholder="Create a password"
                    placeholderTextColor={Colors.textMuted}
                  />

                  <Text style={styles.inputLabel}>Confirm Password *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={regConfirm}
                    onChangeText={setRegConfirm}
                    secureTextEntry
                    placeholder="Repeat password"
                    placeholderTextColor={Colors.textMuted}
                  />

                  <Button
                    title="Create Account"
                    loading={isSubmitting}
                    onPress={handleRegister}
                    style={{ marginTop: 16 }}
                  />
                </>
              )}

              {/* Server indicator button */}
              <TouchableOpacity
                style={styles.serverConfigBtn}
                onPress={() => setServerModalVisible(true)}
              >
                <Ionicons name="server-outline" size={13} color={Colors.textSecondary} />
                <Text style={styles.serverConfigText} numberOfLines={1}>
                  Server: {currentServerUrl.replace(/^https?:\/\//, '')}
                </Text>
                <Ionicons name="pencil" size={12} color={Colors.primary} />
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Server Configuration Modal */}
      <Modal
        visible={serverModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setServerModalVisible(false)}
      >
        <View style={styles.serverModalOverlay}>
          <View style={styles.serverModalBox}>
            <View style={styles.serverModalHeader}>
              <Text style={styles.serverModalTitle}>Configure Server URL</Text>
              <TouchableOpacity onPress={() => setServerModalVisible(false)}>
                <Ionicons name="close-circle" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.serverModalSub}>
              Ensure your mobile is on the same Wi-Fi as your PC, or enter your PC's IP / tunnel URL:
            </Text>
            <TextInput
              style={styles.serverInput}
              value={customUrlInput}
              onChangeText={setCustomUrlInput}
              placeholder="http://192.168.1.10:5000/api"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.serverActions}>
              <TouchableOpacity
                style={styles.serverResetBtn}
                onPress={async () => {
                  await setCustomApiUrl(null);
                  const resetUrl = await getBaseUrl();
                  setCurrentServerUrl(resetUrl);
                  setCustomUrlInput(resetUrl);
                  Alert.alert('Reset', 'Server URL reset to default LAN IP.');
                  setServerModalVisible(false);
                }}
              >
                <Text style={styles.serverResetText}>Reset Default</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.serverSaveBtn}
                onPress={async () => {
                  if (!customUrlInput.trim()) {
                    Alert.alert('Invalid', 'Please enter a valid URL.');
                    return;
                  }
                  await setCustomApiUrl(customUrlInput.trim());
                  const updated = await getBaseUrl();
                  setCurrentServerUrl(updated);
                  Alert.alert('Updated', `Server URL set to:\n${updated}`);
                  setServerModalVisible(false);
                }}
              >
                <Text style={styles.serverSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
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
  primaryBtn: { width: '100%' },
  secondaryBtn: { width: '100%' },

  // Modal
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  modeBtnActive: {
    backgroundColor: Colors.primary,
  },
  modeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: 10,
  },
  phoneRow: {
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
  textInput: {
    backgroundColor: '#F8FAF8',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    fontSize: 15,
    color: Colors.text,
  },
  serverConfigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  serverConfigText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    maxWidth: '80%',
  },
  serverModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  serverModalBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  serverModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  serverModalTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  serverModalSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
    lineHeight: 16,
  },
  serverInput: {
    backgroundColor: '#F8FAF8',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 13,
    color: Colors.text,
    marginBottom: 16,
  },
  serverActions: {
    flexDirection: 'row',
    gap: 10,
  },
  serverResetBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  serverResetText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  serverSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  serverSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
