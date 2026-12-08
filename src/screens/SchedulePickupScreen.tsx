import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import {
  PickupSchedule,
  RootStackParamList,
  UserAddress,
} from '../types';

type RouteProps = RouteProp<RootStackParamList, 'SchedulePickup'>;

export const SchedulePickupScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userProfile, createPickupOrder, addSavedAddress } = useOrders();

  const item = route.params?.item;
  const pricing = route.params?.pricing;

  // Form State
  const [selectedAddress, setSelectedAddress] = useState<UserAddress>(
    userProfile.savedAddresses[0] || {
      id: 'addr-default',
      title: 'Home',
      street: 'Flat 402, Green Valley Apartments',
      area: 'Indiranagar 2nd Stage',
      city: 'Bengaluru',
      pincode: '560038',
      isDefault: true,
    }
  );

  const [selectedDate, setSelectedDate] = useState<string>('Today');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('01:00 PM - 04:00 PM');
  const [instructions, setInstructions] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // New Address Modal State
  const [showAddressModal, setShowAddressModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('Home');
  const [newStreet, setNewStreet] = useState<string>('');
  const [newArea, setNewArea] = useState<string>('');
  const [newCity, setNewCity] = useState<string>('Bengaluru');
  const [newPincode, setNewPincode] = useState<string>('560038');

  // Generate 4 dynamic date chips
  const dateChips = [
    { label: 'Today', sub: 'Instant slot' },
    { label: 'Tomorrow', sub: 'Standard' },
    { label: 'Thursday', sub: 'Flexible' },
    { label: 'Friday', sub: 'Weekend prep' },
  ];

  const timeSlots = [
    { id: 'morning', label: 'Morning Slot', time: '09:00 AM - 12:00 PM', icon: 'sunny-outline' },
    { id: 'afternoon', label: 'Afternoon Slot', time: '01:00 PM - 04:00 PM', icon: 'partly-sunny-outline' },
    { id: 'evening', label: 'Evening Slot', time: '04:00 PM - 07:00 PM', icon: 'cloudy-night-outline' },
  ];

  const handleSaveNewAddress = async () => {
    if (!newStreet.trim() || !newArea.trim()) {
      Alert.alert('Required Fields', 'Please enter your street address and locality.');
      return;
    }
    const newAddr: UserAddress = {
      id: `addr-${Date.now()}`,
      title: newTitle,
      street: newStreet.trim(),
      area: newArea.trim(),
      city: newCity.trim(),
      pincode: newPincode.trim(),
      isDefault: false,
    };
    await addSavedAddress(newAddr);
    setSelectedAddress(newAddr);
    setShowAddressModal(false);
    setNewStreet('');
    setNewArea('');
  };

  const handleConfirmPickup = async () => {
    if (submitting) return;

    if (!item || !pricing) {
      Alert.alert('Error', 'Missing scrap details. Please start from category selection.');
      return;
    }

    if (!selectedAddress) {
      Alert.alert('Address Required', 'Please choose or add a pickup address.');
      return;
    }

    setSubmitting(true);
    try {
      const schedule: PickupSchedule = {
        address: selectedAddress,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        notes: instructions.trim() || undefined,
      };

      const createdOrder = await createPickupOrder(item, pricing, schedule);
      setSubmitting(false);

      // Navigate to Screen 7: Pickup Confirmation
      navigation.navigate('PickupConfirmation', { orderId: createdOrder.id });
    } catch (e) {
      setSubmitting(false);
      Alert.alert('Booking Error', 'Could not save pickup. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Schedule Pickup"
        subtitle="Doorstep collection & digital weighing"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Pickup Material Banner */}
        {item && pricing ? (
          <View style={styles.miniItemBanner}>
            <View>
              <Text style={styles.bannerItemTitle}>
                {item.categoryName} Scrap ({item.weightKg} kg)
              </Text>
              <Text style={styles.bannerItemSub}>
                Guaranteed estimated payout: ₹{pricing.finalEstimatedPrice}
              </Text>
            </View>
            <Ionicons name="checkmark-circle" size={24} color="#A7F3D0" />
          </View>
        ) : null}

        {/* 1. Address Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>1. Pickup Address</Text>
          <TouchableOpacity onPress={() => setShowAddressModal(true)} activeOpacity={0.7}>
            <Text style={styles.addAddressText}>+ Add New</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.addressesContainer}>
          {userProfile.savedAddresses.map((addr) => {
            const isSelected = selectedAddress.id === addr.id;
            return (
              <TouchableOpacity
                key={addr.id}
                style={[styles.addressCard, isSelected && styles.addressCardActive]}
                onPress={() => setSelectedAddress(addr)}
                activeOpacity={0.8}
              >
                <View style={styles.addressLeft}>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={isSelected ? Colors.primary : Colors.textMuted}
                  />
                  <View style={styles.addressTextWrapper}>
                    <View style={styles.addressTitleRow}>
                      <Text style={styles.addressTitle}>{addr.title}</Text>
                      {addr.isDefault ? (
                        <View style={styles.defaultPill}>
                          <Text style={styles.defaultPillText}>Default</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.addressStreet}>{addr.street}</Text>
                    <Text style={styles.addressArea}>
                      {addr.area}, {addr.city} - {addr.pincode}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 2. Date Selector Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>2. Select Pickup Date</Text>
        </View>

        <View style={styles.datesRow}>
          {dateChips.map((chip) => {
            const isSelected = selectedDate === chip.label;
            return (
              <TouchableOpacity
                key={chip.label}
                style={[styles.dateChip, isSelected && styles.dateChipActive]}
                onPress={() => setSelectedDate(chip.label)}
                activeOpacity={0.8}
              >
                <Text style={[styles.dateChipLabel, isSelected && styles.dateChipLabelActive]}>
                  {chip.label}
                </Text>
                <Text style={[styles.dateChipSub, isSelected && styles.dateChipSubActive]}>
                  {chip.sub}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 3. Time Slots Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>3. Select Time Window</Text>
        </View>

        <View style={styles.timeSlotsContainer}>
          {timeSlots.map((slot) => {
            const isSelected = selectedTimeSlot === slot.time;
            return (
              <TouchableOpacity
                key={slot.id}
                style={[styles.slotCard, isSelected && styles.slotCardActive]}
                onPress={() => setSelectedTimeSlot(slot.time)}
                activeOpacity={0.8}
              >
                <View style={styles.slotLeft}>
                  <Ionicons
                    name={slot.icon as any}
                    size={20}
                    color={isSelected ? Colors.primary : Colors.textSecondary}
                  />
                  <View>
                    <Text style={[styles.slotLabel, isSelected && styles.slotLabelActive]}>
                      {slot.label}
                    </Text>
                    <Text style={styles.slotTime}>{slot.time}</Text>
                  </View>
                </View>
                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={isSelected ? Colors.primary : Colors.border}
                />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 4. Door Instructions / Notes */}
        <Card style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>Door / Entry Instructions (Optional)</Text>
          <TextInput
            style={styles.instructionsInput}
            placeholder="e.g. Ring doorbell 402, use service elevator..."
            placeholderTextColor={Colors.textMuted}
            value={instructions}
            onChangeText={setInstructions}
          />
        </Card>
      </ScrollView>

      {/* Bottom Confirmation Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomInfo}>
          <Text style={styles.bottomDateSlot}>
            {selectedDate} • {selectedTimeSlot.split(' - ')[0]}
          </Text>
          <Text style={styles.bottomFree}>Doorstep Pickup • Free</Text>
        </View>
        <Button
          title="Confirm Pickup"
          loading={submitting}
          disabled={submitting}
          icon="checkmark-done"
          iconPosition="left"
          onPress={handleConfirmPickup}
          style={styles.confirmBtn}
        />
      </View>

      {/* Add New Address Modal */}
      <Modal
        visible={showAddressModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddressModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Pickup Address</Text>
              <TouchableOpacity onPress={() => setShowAddressModal(false)}>
                <Ionicons name="close-circle" size={24} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Address Tag</Text>
              <View style={styles.tagChips}>
                {['Home', 'Office', 'Warehouse', 'Other'].map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.tagChip, newTitle === tag && styles.tagChipActive]}
                    onPress={() => setNewTitle(tag)}
                  >
                    <Text
                      style={[styles.tagChipText, newTitle === tag && styles.tagChipTextActive]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>House / Flat / Building</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Flat 301, Sunshine Heights"
                value={newStreet}
                onChangeText={setNewStreet}
              />

              <Text style={styles.inputLabel}>Street / Area / Locality</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. 12th Cross, Indiranagar"
                value={newArea}
                onChangeText={setNewArea}
              />

              <View style={styles.rowInputs}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.inputLabel}>City</Text>
                  <TextInput
                    style={styles.textInput}
                    value={newCity}
                    onChangeText={setNewCity}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Pincode</Text>
                  <TextInput
                    style={styles.textInput}
                    value={newPincode}
                    onChangeText={setNewPincode}
                    keyboardType="numeric"
                    maxLength={6}
                  />
                </View>
              </View>

              <Button
                title="Save Address"
                onPress={handleSaveNewAddress}
                style={{ marginTop: 20 }}
              />
            </ScrollView>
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
    paddingBottom: 24,
  },
  miniItemBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0D3823',
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  bannerItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerItemSub: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  sectionTitle: {
    ...Typography.h4,
    color: Colors.text,
  },
  addAddressText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  addressesContainer: {
    gap: 10,
    marginBottom: 14,
  },
  addressCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  addressCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F7FCF8',
  },
  addressLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  addressTextWrapper: {
    flex: 1,
  },
  addressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  addressTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  defaultPill: {
    backgroundColor: Colors.primarySurface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  defaultPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  addressStreet: {
    fontSize: 13,
    color: Colors.text,
    marginTop: 2,
  },
  addressArea: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  datesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  dateChip: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  dateChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySurface,
  },
  dateChipLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  dateChipLabelActive: {
    color: Colors.primaryDark,
  },
  dateChipSub: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  dateChipSubActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  timeSlotsContainer: {
    gap: 8,
    marginBottom: 14,
  },
  slotCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  slotCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F7FCF8',
  },
  slotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  slotLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  slotLabelActive: {
    color: Colors.primaryDark,
  },
  slotTime: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  instructionsCard: {
    marginBottom: 16,
  },
  instructionsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  instructionsInput: {
    backgroundColor: '#F8FAF8',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: 13,
    color: Colors.text,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    elevation: 8,
  },
  bottomInfo: {
    flex: 1,
  },
  bottomDateSlot: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  bottomFree: {
    fontSize: 11,
    color: Colors.success,
    fontWeight: '600',
    marginTop: 2,
  },
  confirmBtn: {
    flex: 1.3,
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
    maxHeight: '80%',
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 10,
  },
  textInput: {
    backgroundColor: '#F8FAF8',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.text,
  },
  rowInputs: {
    flexDirection: 'row',
  },
  tagChips: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  tagChipActive: {
    backgroundColor: Colors.primary,
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  tagChipTextActive: {
    color: '#FFFFFF',
  },
});
