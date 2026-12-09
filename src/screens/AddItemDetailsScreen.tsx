import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { WeightCounter } from '../components/WeightCounter';
import { SCRAP_CATEGORIES } from '../data/scrapCategories';
import { useCategories } from '../hooks/useCategories';
import { PricingService } from '../services/pricingService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { MaterialCondition, RootStackParamList, ScrapItemDetails } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'AddItemDetails'>;

export const AddItemDetailsScreen: React.FC = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { categories } = useCategories();
  const categoryId = route.params?.categoryId || 'paper';
  const category = categories.find((c) => c.id === categoryId) || SCRAP_CATEGORIES[categoryId] || SCRAP_CATEGORIES.paper;
  const effectiveRatePerKg = route.params?.junkyardRatePerKg || category.ratePerKg;

  const [weightKg, setWeightKg] = useState<number>(15);
  const [condition, setCondition] =
    useState<MaterialCondition>('Clean & Sorted (+10% Bonus)');
  const [notes, setNotes] = useState<string>('');

  // Immediate reactive calculation of estimated value
  const estimatedValue = useMemo(() => {
    return PricingService.calculateEstimatedValue(category.id, weightKg, effectiveRatePerKg);
  }, [category.id, weightKg, effectiveRatePerKg]);

  const handleContinue = () => {
    const itemDetails: ScrapItemDetails = {
      categoryId: category.id,
      categoryName: route.params?.categoryName || category.name,
      ratePerKg: effectiveRatePerKg,
      weightKg,
      condition,
      notes: notes.trim() || undefined,
      estimatedValue,
      junkyardId: route.params?.junkyardId,
      junkyardName: route.params?.junkyardName,
      classificationSource: route.params?.classificationSource,
      aiClassification: route.params?.aiClassification,
    };

    navigation.navigate('TransparentPricing', { item: itemDetails });
  };

  const conditionsList: MaterialCondition[] = [
    'Clean & Sorted (+10% Bonus)',
    'Standard Mixed',
    'Needs Pre-sorting',
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header
        title="Add Item Details"
        subtitle={`${category.name} Scrap`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Selected Material Hero Card */}
        <View style={styles.heroCard}>
          <Image source={category.image} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay}>
            <View>
              <Text style={styles.heroTitle}>{category.name}</Text>
              <Text style={styles.heroSub}>{category.description}</Text>
            </View>
            <View style={styles.rateBadge}>
              <Text style={styles.rateBadgeSmall}>Current Rate</Text>
              <Text style={styles.rateBadgeText}>₹{category.ratePerKg} / kg</Text>
            </View>
          </View>
        </View>

        {/* Condition Selector */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Material Condition</Text>
          <Text style={styles.sectionDesc}>
            Sorted, clean recyclables receive an extra green bonus at weighing.
          </Text>

          <View style={styles.conditionOptions}>
            {conditionsList.map((cond) => {
              const isSelected = condition === cond;
              return (
                <TouchableOpacity
                  key={cond}
                  style={[styles.conditionChip, isSelected && styles.conditionChipActive]}
                  onPress={() => setCondition(cond)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={isSelected ? Colors.primary : Colors.textMuted}
                  />
                  <Text
                    style={[styles.conditionChipText, isSelected && styles.conditionChipTextActive]}
                  >
                    {cond}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* Weight Counter Controller */}
        <Card style={styles.sectionCard}>
          <WeightCounter
            weightKg={weightKg}
            onChangeWeight={(w) => setWeightKg(w)}
            minWeight={1}
            maxWeight={500}
          />
        </Card>

        {/* Live Estimated Value Highlight Card */}
        <Card style={styles.estimatedValueCard}>
          <View style={styles.estimatedValueHeader}>
            <View>
              <Text style={styles.estLabel}>Estimated Total Payout</Text>
              <Text style={styles.estFormula}>
                {weightKg} kg × ₹{category.ratePerKg}/kg
              </Text>
            </View>
            <View style={styles.estAmountWrapper}>
              <Text style={styles.estCurrency}>₹</Text>
              <Text style={styles.estAmount}>{estimatedValue}</Text>
            </View>
          </View>
          <View style={styles.estFooter}>
            <Ionicons name="sparkles" size={14} color="#059669" />
            <Text style={styles.estFooterText}>
              Plus bonuses & transparent cost breakdown on the next step.
            </Text>
          </View>
        </Card>

        {/* Optional Notes */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Pickup Instructions (Optional)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="e.g. Bundled newspapers in cardboard box on 2nd floor..."
            placeholderTextColor={Colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </Card>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomSummary}>
          <Text style={styles.bottomLabel}>Estimated</Text>
          <Text style={styles.bottomValue}>₹{estimatedValue}</Text>
        </View>
        <Button
          title="Continue"
          icon="arrow-forward"
          iconPosition="right"
          onPress={handleContinue}
          style={styles.continueButton}
        />
      </View>
    </KeyboardAvoidingView>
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
  heroCard: {
    height: 160,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
    backgroundColor: '#0D3823',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    opacity: 0.85,
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 14,
    backgroundColor: 'rgba(13, 56, 35, 0.88)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTitle: {
    ...Typography.h2,
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 2,
    maxWidth: 200,
  },
  rateBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'flex-end',
  },
  rateBadgeSmall: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  rateBadgeText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  sectionCard: {
    marginBottom: 14,
  },
  sectionTitle: {
    ...Typography.h4,
    color: Colors.text,
    marginBottom: 4,
  },
  sectionDesc: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  conditionOptions: {
    gap: 8,
  },
  conditionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: '#FAFCFA',
    gap: 10,
  },
  conditionChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySurface,
  },
  conditionChipText: {
    ...Typography.bodyMedium,
    color: Colors.text,
  },
  conditionChipTextActive: {
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  estimatedValueCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    marginBottom: 14,
  },
  estimatedValueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  estLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
  },
  estFormula: {
    fontSize: 12,
    color: '#15803D',
    marginTop: 2,
  },
  estAmountWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  estCurrency: {
    fontSize: 20,
    fontWeight: '700',
    color: '#166534',
    marginRight: 2,
  },
  estAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: '#166534',
  },
  estFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#BBF7D0',
  },
  estFooterText: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '500',
  },
  notesInput: {
    backgroundColor: '#F8FAF8',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: 14,
    color: Colors.text,
    textAlignVertical: 'top',
    minHeight: 70,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  bottomSummary: {
    flex: 1,
  },
  bottomLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  bottomValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  continueButton: {
    flex: 1.5,
  },
});
