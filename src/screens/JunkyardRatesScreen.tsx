// src/screens/JunkyardRatesScreen.tsx
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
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
import { JunkyardApiService, JunkyardCategoryRate } from '../services/junkyardApiService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

const RATE_CATEGORIES = [
  { id: 'paper', label: 'Paper' },
  { id: 'plastic', label: 'Plastic' },
  { id: 'iron', label: 'Iron' },
  { id: 'steel', label: 'Steel' },
  { id: 'aluminium', label: 'Aluminium' },
  { id: 'copper', label: 'Copper' },
  { id: 'ewaste', label: 'E-waste' },
  { id: 'cardboard', label: 'Cardboard' },
  { id: 'metal', label: 'Metal' },
  { id: 'glass', label: 'Glass' },
  { id: 'other', label: 'Other' },
];

export const JunkyardRatesScreen: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [junkyardName, setJunkyardName] = useState('');
  const [address, setAddress] = useState('');
  const [rates, setRates] = useState<JunkyardCategoryRate[]>([]);
  const [selectedCat, setSelectedCat] = useState('paper');
  const [priceInput, setPriceInput] = useState('');

  const loadMyRates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await JunkyardApiService.getMyRates();
      setJunkyardName(data.junkyard.name || '');
      setAddress(data.junkyard.address || '');
      setRates(data.rates);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load your junkyard rates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    JunkyardApiService.getMyRates()
      .then((data) => {
        if (!active) return;
        setJunkyardName(data.junkyard.name || '');
        setAddress(data.junkyard.address || '');
        setRates(data.rates);
      })
      .catch((e: any) => {
        if (active) Alert.alert('Error', e.message || 'Could not load your junkyard rates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveRate = async () => {
    const parsed = parseFloat(priceInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      Alert.alert('Invalid Rate', 'Please enter a valid price per kg greater than 0.');
      return;
    }

    setSaving(true);
    try {
      await JunkyardApiService.upsertMyRate(selectedCat, parsed);
      setPriceInput('');
      await loadMyRates();
      Alert.alert('Saved', `Updated ${selectedCat} rate to ₹${parsed}/kg.`);
    } catch (e: any) {
      Alert.alert('Save Failed', e.message || 'Could not update rate.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateLocationAndProfile = async () => {
    setSaving(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      let coords: { latitude?: number; longitude?: number } = {};
      if (perm.status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      }

      await JunkyardApiService.updateMyProfile({
        junkyardName: junkyardName.trim() || undefined,
        address: address.trim(),
        ...coords,
      });
      Alert.alert(
        'Profile Updated',
        coords.latitude
          ? 'Junkyard details and GPS location updated.'
          : 'Junkyard details updated (location permission not granted).'
      );
    } catch (e: any) {
      Alert.alert('Update Failed', e.message || 'Could not update junkyard profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Manage Junkyard Rates"
        subtitle="Set your live per-kg prices & location"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadMyRates} />}
      >
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Junkyard Profile & Location</Text>
          <Text style={styles.inputLabel}>Junkyard Name</Text>
          <TextInput
            style={styles.textInput}
            value={junkyardName}
            onChangeText={setJunkyardName}
            placeholder="e.g. GreenCycle Scrap Hub"
            placeholderTextColor={Colors.textMuted}
          />
          <Text style={styles.inputLabel}>Address</Text>
          <TextInput
            style={styles.textInput}
            value={address}
            onChangeText={setAddress}
            placeholder="Street, Area, City"
            placeholderTextColor={Colors.textMuted}
          />
          <Button
            title="Save Details & Current GPS Location"
            variant="outline"
            loading={saving}
            onPress={handleUpdateLocationAndProfile}
            style={{ marginTop: 12 }}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Add / Update Category Rate</Text>
          <View style={styles.chipsWrap}>
            {RATE_CATEGORIES.map((c) => {
              const active = selectedCat === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedCat(c.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>Price per kg (₹)</Text>
          <TextInput
            style={styles.textInput}
            value={priceInput}
            onChangeText={setPriceInput}
            keyboardType="decimal-pad"
            placeholder="e.g. 24"
            placeholderTextColor={Colors.textMuted}
          />
          <Button
            title="Save Rate"
            loading={saving}
            onPress={handleSaveRate}
            style={{ marginTop: 12 }}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Your Published Rates</Text>
          {rates.length === 0 ? (
            <Text style={styles.emptyText}>No custom rates published yet.</Text>
          ) : (
            rates.map((r) => (
              <View key={r.categoryId} style={styles.rateRow}>
                <View>
                  <Text style={styles.rateCat}>{r.categoryName}</Text>
                  <Text style={styles.rateDate}>
                    Updated {new Date(r.lastUpdated).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.ratePrice}>₹{r.pricePerKg}/kg</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: { padding: 16, marginBottom: 14 },
  sectionTitle: { ...Typography.h4, color: Colors.text, marginBottom: 10 },
  inputLabel: { ...Typography.caption, fontWeight: '600', color: Colors.textSecondary, marginTop: 8, marginBottom: 4 },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text,
    backgroundColor: Colors.cardSecondary,
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSecondary,
  },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySurface },
  chipText: { ...Typography.caption, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.primary },
  emptyText: { ...Typography.bodySmall, color: Colors.textMuted },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  rateCat: { ...Typography.bodyMedium, fontWeight: '600', color: Colors.text },
  rateDate: { ...Typography.caption, color: Colors.textMuted },
  ratePrice: { ...Typography.h4, color: Colors.primary },
});
