import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BorderRadius, Shadows } from '../theme/spacing';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

interface WeightCounterProps {
  weightKg: number;
  onChangeWeight: (newWeight: number) => void;
  minWeight?: number;
  maxWeight?: number;
  step?: number;
}

export const WeightCounter: React.FC<WeightCounterProps> = ({
  weightKg,
  onChangeWeight,
  minWeight = 1,
  maxWeight = 500,
  step = 1,
}) => {
  const handleDecrement = () => {
    if (weightKg - step >= minWeight) {
      onChangeWeight(weightKg - step);
    }
  };

  const handleIncrement = () => {
    if (weightKg + step <= maxWeight) {
      onChangeWeight(weightKg + step);
    }
  };

  const handleQuickAdd = (amount: number) => {
    const next = Math.min(maxWeight, weightKg + amount);
    onChangeWeight(next);
  };

  const handleTextChange = (text: string) => {
    const clean = text.replace(/[^0-9]/g, '');
    if (clean === '') {
      onChangeWeight(minWeight);
      return;
    }
    const val = parseInt(clean, 10);
    if (!isNaN(val)) {
      onChangeWeight(Math.min(maxWeight, Math.max(minWeight, val)));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Estimated Weight</Text>

      {/* Main Counter Controller */}
      <View style={styles.counterRow}>
        <TouchableOpacity
          style={[styles.stepButton, weightKg <= minWeight && styles.stepButtonDisabled]}
          onPress={handleDecrement}
          disabled={weightKg <= minWeight}
          activeOpacity={0.7}
        >
          <Ionicons
            name="remove"
            size={22}
            color={weightKg <= minWeight ? Colors.textMuted : Colors.primaryDark}
          />
        </TouchableOpacity>

        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={weightKg.toString()}
            onChangeText={handleTextChange}
            keyboardType="numeric"
            maxLength={4}
            selectTextOnFocus
          />
          <Text style={styles.unitText}>KG</Text>
        </View>

        <TouchableOpacity
          style={[styles.stepButton, weightKg >= maxWeight && styles.stepButtonDisabled]}
          onPress={handleIncrement}
          disabled={weightKg >= maxWeight}
          activeOpacity={0.7}
        >
          <Ionicons
            name="add"
            size={22}
            color={weightKg >= maxWeight ? Colors.textMuted : Colors.primaryDark}
          />
        </TouchableOpacity>
      </View>

      {/* Quick Add Quick-Chips */}
      <View style={styles.quickChipsRow}>
        <Text style={styles.quickAddLabel}>Quick add:</Text>
        {[5, 10, 20, 50].map((addAmount) => (
          <TouchableOpacity
            key={addAmount}
            style={styles.chip}
            onPress={() => handleQuickAdd(addAmount)}
            activeOpacity={0.7}
          >
            <Text style={styles.chipText}>+{addAmount} kg</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  label: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAF8',
    borderRadius: BorderRadius.xl,
    padding: 8,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.small,
  },
  stepButtonDisabled: {
    backgroundColor: '#F1F5F9',
    elevation: 0,
    shadowOpacity: 0,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  input: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.primaryDark,
    textAlign: 'center',
    minWidth: 70,
    padding: 0,
  },
  unitText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginLeft: 4,
  },
  quickChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAddLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  chip: {
    backgroundColor: Colors.primarySurface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#C6E8CD',
  },
  chipText: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '700',
  },
});
