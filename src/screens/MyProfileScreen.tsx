import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList } from '../types';

export const MyProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userProfile, addSavedAddress } = useOrders();
  const { user, logout } = useAuth();

  // Modals for menu items
  const [activeModal, setActiveModal] = useState<
    'NONE' | 'ADDRESSES' | 'PAYMENT' | 'HELP' | 'INVITE' | 'SETTINGS'
  >('NONE');

  // Address modal inputs
  const [newStreet, setNewStreet] = useState('');
  const [newArea, setNewArea] = useState('');

  // Settings toggles
  const [pickupAlerts, setPickupAlerts] = useState(true);
  const [rateUpdates, setRateUpdates] = useState(true);

  // Invite & Share
  const handleShareInvite = async () => {
    try {
      await Share.share({
        message:
          'Join Smart Scrap! Sell your paper, plastic, and metal at verified rates with free doorstep digital weighing. Use my code SCRAP50 for ₹50 bonus on first pickup: https://smartscrap.in/invite/SCRAP50',
      });
    } catch (e) {
      Alert.alert('Referral Code', 'Your referral code is: SCRAP50');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to sign out of Smart Scrap?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (_) {}
            navigation.reset({
              index: 0,
              routes: [{ name: 'Onboarding' }],
            });
          },
        },
      ]
    );
  };

  const handleAddNewAddress = async () => {
    if (!newStreet.trim() || !newArea.trim()) {
      Alert.alert('Incomplete Address', 'Please enter street and area.');
      return;
    }
    await addSavedAddress({
      id: `addr-${Date.now()}`,
      title: 'Secondary Address',
      street: newStreet.trim(),
      area: newArea.trim(),
      city: 'Bengaluru',
      pincode: '560038',
      isDefault: false,
    });
    setNewStreet('');
    setNewArea('');
    Alert.alert('Success', 'Address added to your account.');
  };

  return (
    <View style={styles.container}>
      <Header title="My Profile" subtitle="Account & Sustainability Impact" />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* User Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>LR</Text>
            </View>
            <View style={styles.ecoBadgeIcon}>
              <Ionicons name="leaf" size={14} color="#FFFFFF" />
            </View>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{userProfile.name}</Text>
            <Text style={styles.userEmail}>{userProfile.email}</Text>
            <View style={styles.memberBadge}>
              <Ionicons name="shield-checkmark" size={12} color={Colors.primary} />
              <Text style={styles.memberBadgeText}>
                {userProfile.emailVerified ? 'Verified Gmail Account' : 'Verified Recycler'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Environmental Impact Statistics Card */}
        <Card style={styles.impactCard}>
          <Text style={styles.impactCardTitle}>Your Sustainability Footprint</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <View style={styles.statIconWrap}>
                <Ionicons name="cube" size={18} color={Colors.primary} />
              </View>
              <Text style={styles.statNum}>{userProfile.totalRecycledKg} kg</Text>
              <Text style={styles.statLbl}>Recycled</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <View style={[styles.statIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="cash" size={18} color="#D97706" />
              </View>
              <Text style={styles.statNum}>₹{userProfile.totalEarningsRupees}</Text>
              <Text style={styles.statLbl}>Total Earned</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <View style={[styles.statIconWrap, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="leaf" size={18} color="#15803D" />
              </View>
              <Text style={styles.statNum}>{userProfile.impactTreesSaved}</Text>
              <Text style={styles.statLbl}>Trees Saved</Text>
            </View>
          </View>
        </Card>

        {/* Required Menu Items List */}
        <View style={styles.menuContainer}>
          {user?.role === 'collector' || user?.role === 'admin' ? (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate('JunkyardRates')}
              activeOpacity={0.7}
            >
              <View style={styles.menuLeft}>
                <View style={[styles.menuIconWrap, { backgroundColor: '#ECFDF5' }]}>
                  <Ionicons name="pricetags-outline" size={20} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.menuTitle}>Manage Junkyard Rates</Text>
                  <Text style={styles.menuSubtitle}>Set your scrap prices & location</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}

          {user?.role === 'admin' ? (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate('AdminDisputes')}
              activeOpacity={0.7}
            >
              <View style={styles.menuLeft}>
                <View style={[styles.menuIconWrap, { backgroundColor: '#FEF2F2' }]}>
                  <Ionicons name="shield-outline" size={20} color={Colors.error} />
                </View>
                <View>
                  <Text style={styles.menuTitle}>Admin Dispute Center</Text>
                  <Text style={styles.menuSubtitle}>Review payment proofs & resolve disputes</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}

          {/* 1. My Orders */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('MyOrders')}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="receipt-outline" size={20} color="#2563EB" />
              </View>
              <View>
                <Text style={styles.menuTitle}>My Orders</Text>
                <Text style={styles.menuSubtitle}>View past receipts & track active pickups</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* 2. Saved Addresses */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setActiveModal('ADDRESSES')}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="location-outline" size={20} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.menuTitle}>Saved Addresses</Text>
                <Text style={styles.menuSubtitle}>Manage doorstep collection addresses</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* 3. Payment Methods */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setActiveModal('PAYMENT')}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="card-outline" size={20} color="#D97706" />
              </View>
              <View>
                <Text style={styles.menuTitle}>Payment Methods</Text>
                <Text style={styles.menuSubtitle}>Saved UPI IDs & bank accounts</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* 4. Help & Support */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setActiveModal('HELP')}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#F5F3FF' }]}>
                <Ionicons name="headset-outline" size={20} color="#7C3AED" />
              </View>
              <View>
                <Text style={styles.menuTitle}>Help & Support</Text>
                <Text style={styles.menuSubtitle}>Frequently asked questions & helpline</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* 5. Invite & Earn */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setActiveModal('INVITE')}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#FFF7ED' }]}>
                <Ionicons name="gift-outline" size={20} color="#EA580C" />
              </View>
              <View>
                <Text style={styles.menuTitle}>Invite & Earn</Text>
                <Text style={styles.menuSubtitle}>Get ₹50 bonus for every neighbour who recycles</Text>
              </View>
            </View>
            <View style={styles.bonusTag}>
              <Text style={styles.bonusTagText}>₹50</Text>
            </View>
          </TouchableOpacity>

          {/* 6. Settings */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setActiveModal('SETTINGS')}
            activeOpacity={0.7}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#F1F5F9' }]}>
                <Ionicons name="settings-outline" size={20} color="#475569" />
              </View>
              <View>
                <Text style={styles.menuTitle}>Settings</Text>
                <Text style={styles.menuSubtitle}>Notifications, language & privacy</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* 7. Logout */}
          <TouchableOpacity style={styles.logoutItem} onPress={handleLogout} activeOpacity={0.7}>
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconWrap, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="log-out-outline" size={20} color="#DC2626" />
              </View>
              <Text style={styles.logoutText}>Logout</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#DC2626" />
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>Smart Scrap Android v1.0.0 • Made for a Greener India</Text>
      </ScrollView>

      {/* 1. Modal: Saved Addresses */}
      <Modal
        visible={activeModal === 'ADDRESSES'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal('NONE')}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Saved Addresses</Text>
              <TouchableOpacity onPress={() => setActiveModal('NONE')}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {userProfile.savedAddresses.map((addr) => (
                <View key={addr.id} style={styles.addressModalCard}>
                  <View style={styles.addrHeader}>
                    <Text style={styles.addrTitle}>{addr.title}</Text>
                    {addr.isDefault && <Text style={styles.defaultLabel}>Default</Text>}
                  </View>
                  <Text style={styles.addrText}>{addr.street}</Text>
                  <Text style={styles.addrSub}>
                    {addr.area}, {addr.city} - {addr.pincode}
                  </Text>
                </View>
              ))}

              <Text style={[styles.inputLabel, { marginTop: 14 }]}>Add Another Location</Text>
              <TextInput
                style={styles.textInput}
                placeholder="House / Flat / Apt Number"
                value={newStreet}
                onChangeText={setNewStreet}
              />
              <TextInput
                style={[styles.textInput, { marginTop: 8 }]}
                placeholder="Locality / Landmark"
                value={newArea}
                onChangeText={setNewArea}
              />
              <Button
                title="Save Address"
                onPress={handleAddNewAddress}
                style={{ marginTop: 12 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. Modal: Payment Methods */}
      <Modal
        visible={activeModal === 'PAYMENT'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal('NONE')}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment Methods</Text>
              <TouchableOpacity onPress={() => setActiveModal('NONE')}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.savedPaymentBox}>
              <Ionicons name="flash" size={20} color={Colors.primary} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.paymentMethodLabel}>Default Primary UPI</Text>
                <Text style={styles.paymentMethodValue}>{userProfile.defaultUpiId}</Text>
              </View>
              <Text style={styles.verifiedGreen}>ACTIVE</Text>
            </View>

            <View style={[styles.savedPaymentBox, { marginTop: 10 }]}>
              <Ionicons name="business-outline" size={20} color={Colors.textSecondary} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.paymentMethodLabel}>Primary Savings Account</Text>
                <Text style={styles.paymentMethodValue}>HDFC Bank •••• 1928</Text>
              </View>
            </View>

            <Button
              title="Close"
              variant="outline"
              onPress={() => setActiveModal('NONE')}
              style={{ marginTop: 20 }}
            />
          </View>
        </View>
      </Modal>

      {/* 3. Modal: Help & Support */}
      <Modal
        visible={activeModal === 'HELP'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal('NONE')}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Help & Support</Text>
              <TouchableOpacity onPress={() => setActiveModal('NONE')}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.supportContactCard}>
                <Ionicons name="call" size={20} color={Colors.primary} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.supportTitle}>Toll-Free Customer Care</Text>
                  <Text style={styles.supportSub}>1800-420-SCRAP (9 AM - 8 PM)</Text>
                </View>
              </View>

              <View style={[styles.supportContactCard, { marginTop: 10 }]}>
                <Ionicons name="logo-whatsapp" size={20} color="#16A34A" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.supportTitle}>WhatsApp Help Desk</Text>
                  <Text style={styles.supportSub}>Instant queries: +91 80 4920 1100</Text>
                </View>
              </View>

              <Text style={styles.faqHeading}>Frequently Asked Questions</Text>
              <View style={styles.faqItem}>
                <Text style={styles.faqQ}>Q: How do you verify weight?</Text>
                <Text style={styles.faqA}>
                  All collectors carry certified Bluetooth digital scales calibrated to government
                  standards. Weight is mirrored directly to your app.
                </Text>
              </View>
              <View style={styles.faqItem}>
                <Text style={styles.faqQ}>Q: When is the payout transferred?</Text>
                <Text style={styles.faqA}>
                  Payout is transferred instantly to your UPI or Bank Account right before the
                  technician leaves.
                </Text>
              </View>

              <Button
                title="Got it"
                onPress={() => setActiveModal('NONE')}
                style={{ marginTop: 16 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. Modal: Invite & Earn */}
      <Modal
        visible={activeModal === 'INVITE'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal('NONE')}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invite & Earn</Text>
              <TouchableOpacity onPress={() => setActiveModal('NONE')}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.inviteHero}>
              <View style={styles.giftIconWrap}>
                <Ionicons name="gift" size={32} color="#FFFFFF" />
              </View>
              <Text style={styles.inviteTitle}>Give ₹50, Get ₹50</Text>
              <Text style={styles.inviteSub}>
                Invite friends and neighbors to recycle scrap. When they complete their first pickup,
                both of you get ₹50 cash bonus directly into your UPI account.
              </Text>
            </View>

            <View style={styles.referralCodeBox}>
              <Text style={styles.refCodeLabel}>YOUR REFERRAL CODE</Text>
              <Text style={styles.refCodeValue}>SCRAP50</Text>
            </View>

            <Button
              title="Share Referral Code"
              icon="share-social-outline"
              iconPosition="left"
              onPress={handleShareInvite}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>

      {/* 5. Modal: Settings */}
      <Modal
        visible={activeModal === 'SETTINGS'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal('NONE')}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>App Settings</Text>
              <TouchableOpacity onPress={() => setActiveModal('NONE')}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.settingRow}>
              <View>
                <Text style={styles.settingLabel}>Pickup & Collector Alerts</Text>
                <Text style={styles.settingSub}>Push notifications for technician ETA</Text>
              </View>
              <Switch
                value={pickupAlerts}
                onValueChange={setPickupAlerts}
                thumbColor={pickupAlerts ? Colors.primary : '#F4F3F4'}
                trackColor={{ false: '#767577', true: '#A7F3D0' }}
              />
            </View>

            <View style={styles.settingRow}>
              <View>
                <Text style={styles.settingLabel}>Daily Scrap Rate Alerts</Text>
                <Text style={styles.settingSub}>Updates on market metal and paper rates</Text>
              </View>
              <Switch
                value={rateUpdates}
                onValueChange={setRateUpdates}
                thumbColor={rateUpdates ? Colors.primary : '#F4F3F4'}
                trackColor={{ false: '#767577', true: '#A7F3D0' }}
              />
            </View>

            <Button
              title="Done"
              onPress={() => setActiveModal('NONE')}
              style={{ marginTop: 24 }}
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
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ecoBadgeIcon: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: Colors.primary,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  userName: {
    ...Typography.h3,
    color: Colors.text,
  },
  userPhone: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  userEmail: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySurface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 4,
  },
  memberBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  impactCard: {
    backgroundColor: '#0D3823',
    marginBottom: 16,
  },
  impactCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#A7F3D0',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statNum: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLbl: {
    fontSize: 10,
    color: '#A7F3D0',
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  menuContainer: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  menuSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  bonusTag: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  bonusTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#C2410C',
  },
  logoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 8,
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
    padding: 20,
    paddingBottom: 36,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  addressModalCard: {
    backgroundColor: '#F8FAF8',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  addrTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  defaultLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  addrText: {
    fontSize: 12,
    color: Colors.text,
  },
  addrSub: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAF8',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: Colors.text,
  },
  savedPaymentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAF8',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  paymentMethodLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  paymentMethodValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  verifiedGreen: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  supportContactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAF8',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  supportTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  supportSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  faqHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 18,
    marginBottom: 10,
  },
  faqItem: {
    backgroundColor: '#F8FAF8',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  faqQ: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  faqA: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  inviteHero: {
    alignItems: 'center',
    backgroundColor: '#0D3823',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  giftIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  inviteTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  inviteSub: {
    fontSize: 12,
    color: '#A7F3D0',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
  },
  referralCodeBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  refCodeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  refCodeValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primaryDark,
    letterSpacing: 3,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  settingLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  settingSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
