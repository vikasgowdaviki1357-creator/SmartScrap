import React from 'react';
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { BorderRadius, Shadows } from '../theme/spacing';
import { Colors } from '../theme/colors';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: 'elevated' | 'flat' | 'outlined';
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  onPress,
  variant = 'elevated',
}) => {
  const getVariantStyle = () => {
    switch (variant) {
      case 'elevated':
        return [styles.elevated, Shadows.card];
      case 'outlined':
        return styles.outlined;
      case 'flat':
      default:
        return styles.flat;
    }
  };

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.base, getVariantStyle(), style]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[styles.base, getVariantStyle(), style]}>{children}</View>;
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: 16,
  },
  elevated: {
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  outlined: {
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  flat: {
    backgroundColor: Colors.cardSecondary,
  },
});
