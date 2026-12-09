// src/screens/EmailVerificationScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

type EmailVerificationNavProp = NativeStackNavigationProp<RootStackParamList, 'EmailVerification'>;
type EmailVerificationRouteProp = RouteProp<RootStackParamList, 'EmailVerification'>;

export const EmailVerificationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<EmailVerificationNavProp>();
  const route = useRoute<EmailVerificationRouteProp>();
  const { completeVerificationLogin, resendVerificationEmail, logout } = useAuth();

  const email = route.params?.email || '';
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleCheckVerification = async () => {
    setChecking(true);
    setStatusMessage(null);
    try {
      const verified = await completeVerificationLogin();
      if (verified) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
      } else {
        setStatusMessage(
          'Your Gmail is not verified yet. Please click the verification link in your inbox and try again.'
        );
      }
    } catch (err: any) {
      Alert.alert('Verification Check Failed', err.message || 'Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setStatusMessage(null);
    try {
      await resendVerificationEmail();
      Alert.alert(
        'Verification Email Sent',
        `A new verification link has been sent to ${email}. Please check your inbox and spam folder.`
      );
    } catch (err: any) {
      Alert.alert('Resend Failed', err.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleBackToLogin = async () => {
    try {
      await logout();
    } catch (_) {}
    navigation.reset({
      index: 0,
      routes: [{ name: 'Onboarding' }],
    });
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={styles.iconCircle}>
        <Ionicons name="mail-unread-outline" size={38} color={Colors.primary} />
      </View>

      <Text style={styles.title}>Verify Your Gmail</Text>
      <Text style={styles.subtitle}>
        We sent a verification link to{' '}
        <Text style={styles.emailHighlight}>{email || 'your Gmail address'}</Text>.
      </Text>

      <View style={styles.infoCard}>
        <View style={styles.stepRow}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.primary} />
          <Text style={styles.stepText}>Open your Gmail inbox (or Spam/Promotions folder).</Text>
        </View>
        <View style={styles.stepRow}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.primary} />
          <Text style={styles.stepText}>Tap the verification link from SmartScrap.</Text>
        </View>
        <View style={styles.stepRow}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.primary} />
          <Text style={styles.stepText}>Return here and tap &ldquo;I&apos;ve Verified — Continue&rdquo;.</Text>
        </View>
      </View>

      {statusMessage ? (
        <View style={styles.warningBox}>
          <Ionicons name="alert-circle-outline" size={18} color="#B45309" />
          <Text style={styles.warningText}>{statusMessage}</Text>
        </View>
      ) : null}

      <Button
        title="I've Verified — Continue"
        loading={checking}
        onPress={handleCheckVerification}
        icon="shield-checkmark-outline"
        iconPosition="left"
        style={styles.primaryBtn}
      />

      <Button
        title="Resend Verification Email"
        variant="outline"
        loading={resending}
        onPress={handleResend}
        icon="refresh-outline"
        iconPosition="left"
        style={styles.secondaryBtn}
      />

      <TouchableOpacity style={styles.backLink} onPress={handleBackToLogin} activeOpacity={0.7}>
        <Text style={styles.backLinkText}>Back to Login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  title: {
    ...Typography.h1,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emailHighlight: {
    fontWeight: '700',
    color: Colors.text,
  },
  infoCard: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    marginBottom: 20,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepText: {
    ...Typography.bodyMedium,
    color: Colors.text,
    flex: 1,
  },
  warningBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  warningText: {
    ...Typography.caption,
    color: '#92400E',
    flex: 1,
    lineHeight: 18,
  },
  primaryBtn: {
    width: '100%',
    marginBottom: 12,
  },
  secondaryBtn: {
    width: '100%',
    marginBottom: 16,
  },
  backLink: {
    paddingVertical: 10,
  },
  backLinkText: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
