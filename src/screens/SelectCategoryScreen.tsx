import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Header } from '../components/Header';
import { useCategories } from '../hooks/useCategories';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList, ScrapCategoryId } from '../types';

export const SelectCategoryScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { categories } = useCategories();

  const handleSelect = (categoryId: ScrapCategoryId) => {
    navigation.navigate('AddItemDetails', { categoryId });
  };

  return (
    <View style={styles.container}>
      <Header
        title="Select Scrap Category"
        subtitle="Choose material to check rates & estimate value"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Quality Advice Tip Box */}
        <View style={styles.tipBox}>
          <Ionicons name="information-circle" size={20} color={Colors.primary} />
          <Text style={styles.tipText}>
            Tip: Clean, dry, and pre-sorted scrap earns up to 10% higher bonus payouts at pickup!
          </Text>
        </View>

        {/* 6 Scrap Categories Detailed List */}
        <View style={styles.listContainer}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={styles.categoryCard}
              onPress={() => handleSelect(category.id)}
              activeOpacity={0.85}
            >
              <Image source={category.image} style={styles.categoryImage} resizeMode="cover" />

              <View style={styles.cardContent}>
                <View style={styles.titleRow}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <View style={styles.rateTag}>
                    <Text style={styles.rateTagText}>₹{category.ratePerKg}/kg</Text>
                  </View>
                </View>

                <Text style={styles.description}>{category.description}</Text>

                {/* Common Items Chips */}
                <View style={styles.chipsRow}>
                  {category.commonItems.slice(0, 3).map((item, idx) => (
                    <View key={idx} style={styles.itemChip}>
                      <Text style={styles.itemChipText}>{item}</Text>
                    </View>
                  ))}
                </View>

                {/* Eco Impact Footer */}
                <View style={styles.ecoRow}>
                  <Ionicons name="leaf-outline" size={13} color={Colors.primary} />
                  <Text style={styles.ecoText} numberOfLines={1}>
                    {category.benefits}
                  </Text>
                </View>

                {/* Action button row */}
                <View style={styles.actionRow}>
                  <Text style={styles.actionText}>Enter Weight & Details</Text>
                  <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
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
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySurface,
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#C6E8CD',
  },
  tipText: {
    ...Typography.bodySmall,
    color: Colors.primaryDark,
    flex: 1,
    fontWeight: '500',
  },
  listContainer: {
    gap: 16,
  },
  categoryCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryImage: {
    width: '100%',
    height: 140,
  },
  cardContent: {
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryName: {
    ...Typography.h3,
    color: Colors.text,
  },
  rateTag: {
    backgroundColor: '#0D3823',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  rateTagText: {
    color: '#A7F3D0',
    fontSize: 14,
    fontWeight: '800',
  },
  description: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: 10,
    lineHeight: 18,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  itemChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  itemChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ecoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginBottom: 10,
  },
  ecoText: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    paddingTop: 4,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
});
