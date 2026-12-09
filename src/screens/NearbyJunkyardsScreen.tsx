// src/screens/NearbyJunkyardsScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { JunkyardApiService, NearbyJunkyard } from '../services/junkyardApiService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList, ScrapCategoryId } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'NearbyJunkyards'>;

const FILTER_CATEGORIES: { id: ScrapCategoryId; label: string }[] = [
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
];

export const NearbyJunkyardsScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const initialCategory = route.params?.categoryId || 'paper';
  const [selectedCategory, setSelectedCategory] = useState<ScrapCategoryId>(initialCategory);
  const [junkyards, setJunkyards] = useState<NearbyJunkyard[]>([]);
  const [bestRate, setBestRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationDenied, setLocationDenied] = useState(false);

  const loadJunkyards = useCallback(async (categoryId: ScrapCategoryId) => {
    setLoading(true);
    try {
      let coords: { lat?: number; lng?: number } = {};
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setLocationDenied(false);
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } else {
        setLocationDenied(true);
      }

      const res = await JunkyardApiService.getNearbyJunkyards({
        ...coords,
        categoryId,
      });
      setJunkyards(res.junkyards);
      setBestRate(res.bestRate);
    } catch (_) {
      setJunkyards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let coords: { lat?: number; lng?: number } = {};
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          if (active) setLocationDenied(false);
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        } else if (active) {
          setLocationDenied(true);
        }

        const res = await JunkyardApiService.getNearbyJunkyards({
          ...coords,
          categoryId: selectedCategory,
        });
        if (active) {
          setJunkyards(res.junkyards);
          setBestRate(res.bestRate);
        }
      } catch {
        if (active) setJunkyards([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const handleSelectJunkyard = (j: NearbyJunkyard) => {
    const catLabel =
      FILTER_CATEGORIES.find((c) => c.id === selectedCategory)?.label ||
      route.params?.categoryName ||
      'Scrap';
    const rateForSelected = j.selectedCategoryRate || undefined;

    navigation.navigate('AddItemDetails', {
      categoryId: selectedCategory,
      categoryName: catLabel,
      junkyardId: j.id,
      junkyardName: j.name,
      junkyardRatePerKg: rateForSelected,
      classificationSource: route.params?.classificationSource || 'MANUAL',
      aiClassification: route.params?.aiClassification,
    });
  };

  return (
    <View style={styles.container}>
      <Header
        title="Nearby Junkyards"
        subtitle="Compare live rates & pick the best offer"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {FILTER_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => loadJunkyards(selectedCategory)} />
        }
      >
        {locationDenied ? (
          <View style={styles.permissionBanner}>
            <Ionicons name="location-outline" size={18} color="#B45309" />
            <Text style={styles.permissionText}>
              Location permission was denied. Showing registered junkyards without distance sorting.
            </Text>
          </View>
        ) : null}

        {bestRate !== null ? (
          <View style={styles.bestRateStrip}>
            <Ionicons name="trophy" size={18} color={Colors.primary} />
            <Text style={styles.bestRateText}>
              Best available rate for {selectedCategory.toUpperCase()}: ₹{bestRate}/kg
            </Text>
          </View>
        ) : null}

        {junkyards.length === 0 && !loading ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="business-outline" size={38} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Junkyards Found</Text>
            <Text style={styles.emptySub}>
              No registered junkyards have published rates yet. You can still book using standard
              rates.
            </Text>
            <Button
              title="Continue with Standard Rate"
              onPress={() =>
                navigation.navigate('AddItemDetails', {
                  categoryId: selectedCategory,
                  classificationSource: route.params?.classificationSource || 'MANUAL',
                  aiClassification: route.params?.aiClassification,
                })
              }
              style={{ marginTop: 12 }}
            />
          </Card>
        ) : (
          junkyards.map((j) => (
            <Card key={j.id} style={[styles.junkyardCard, j.isBestRate && styles.bestCardBorder]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.junkyardName}>{j.name}</Text>
                  <Text style={styles.addressText}>{j.address}</Text>
                </View>
                {j.isBestRate ? (
                  <Badge label="Best Rate" color="#059669" backgroundColor="#ECFDF5" />
                ) : null}
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Ionicons name="navigate-outline" size={14} color={Colors.primary} />
                  <Text style={styles.metaText}>
                    {j.distanceKm !== null ? `${j.distanceKm} km away` : 'Distance N/A'}
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <Text style={styles.metaText}>{j.rating.toFixed(1)}</Text>
                </View>
              </View>

              <View style={styles.ratesWrap}>
                {j.categories.length === 0 ? (
                  <Text style={styles.noRatesText}>No category rates published yet</Text>
                ) : (
                  j.categories.map((c) => {
                    const isSelected = c.categoryId === selectedCategory;
                    return (
                      <View
                        key={c.categoryId}
                        style={[styles.ratePill, isSelected && styles.ratePillHighlight]}
                      >
                        <Text
                          style={[styles.ratePillText, isSelected && styles.ratePillTextHighlight]}
                        >
                          {c.categoryName}: ₹{c.pricePerKg}/kg
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>

              <Button
                title={
                  j.selectedCategoryRate
                    ? `Select Junkyard (₹${j.selectedCategoryRate}/kg)`
                    : 'Select Junkyard'
                }
                onPress={() => handleSelectJunkyard(j)}
                style={{ marginTop: 12 }}
              />
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  filterBar: { backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.border },
  filterScroll: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.cardSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primarySurface, borderColor: Colors.primary },
  filterText: { ...Typography.caption, fontWeight: '600', color: Colors.textSecondary },
  filterTextActive: { color: Colors.primary },
  scrollContent: { padding: 16, paddingBottom: 40 },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  permissionText: { ...Typography.bodySmall, color: '#92400E', flex: 1 },
  bestRateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primarySurface,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  bestRateText: { ...Typography.bodySmall, fontWeight: '700', color: Colors.primaryDark },
  emptyCard: { padding: 24, alignItems: 'center', gap: 8 },
  emptyTitle: { ...Typography.h3, color: Colors.text },
  emptySub: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center' },
  junkyardCard: { padding: 16, marginBottom: 12 },
  bestCardBorder: { borderColor: Colors.primary, borderWidth: 1.5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  junkyardName: { ...Typography.h4, color: Colors.text },
  addressText: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: 14, marginTop: 10 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  ratesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  noRatesText: { ...Typography.bodySmall, color: Colors.textMuted },
  ratePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.cardSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ratePillHighlight: { backgroundColor: Colors.primarySurface, borderColor: Colors.primary },
  ratePillText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  ratePillTextHighlight: { color: Colors.primaryDark },
});
