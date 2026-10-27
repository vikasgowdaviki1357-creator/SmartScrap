import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { OrderStatus } from '../types';

interface BadgeProps {
  status?: OrderStatus | string;
  label?: string;
  color?: string;
  backgroundColor?: string;
  size?: 'small' | 'medium';
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  label,
  color,
  backgroundColor,
  size = 'small',
}) => {
  let displayLabel = label || status || '';
  let badgeColor = color || Colors.primary;
  let badgeBg = backgroundColor || Colors.primarySurface;

  if (status) {
    switch (status) {
      case 'SCHEDULED':
        displayLabel = label || 'Scheduled';
        badgeColor = '#2563EB';
        badgeBg = '#EFF6FF';
        break;
      case 'COLLECTOR_ASSIGNED':
        displayLabel = label || 'Assigned';
        badgeColor = '#7C3AED';
        badgeBg = '#F5F3FF';
        break;
      case 'IN_PROGRESS':
        displayLabel = label || 'In Progress';
        badgeColor = '#D97706';
        badgeBg = '#FEF3C7';
        break;
      case 'WEIGHING':
        displayLabel = label || 'Weighing';
        badgeColor = '#0891B2';
        badgeBg = '#ECFEFF';
        break;
      case 'PAYMENT_PENDING':
        displayLabel = label || 'Payment Due';
        badgeColor = '#EA580C';
        badgeBg = '#FFF7ED';
        break;
      case 'COMPLETED':
        displayLabel = label || 'Completed';
        badgeColor = '#059669';
        badgeBg = '#ECFDF5';
        break;
      case 'CANCELLED':
        displayLabel = label || 'Cancelled';
        badgeColor = '#DC2626';
        badgeBg = '#FEF2F2';
        break;
    }
  }

  return (
    <View
      style={[
        styles.container,
        size === 'small' ? styles.sizeSmall : styles.sizeMedium,
        { backgroundColor: badgeBg },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: badgeColor }]} />
      <Text
        style={[
          Typography.badge,
          { color: badgeColor },
          size === 'medium' && { fontSize: 12 },
        ]}
      >
        {displayLabel}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    alignSelf: 'flex-start',
  },
  sizeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sizeMedium: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
});
