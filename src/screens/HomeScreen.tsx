import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { useCategories } from '../hooks/useCategories';
import { useOrders } from '../services/OrderContext';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { RootStackParamList, ScrapCategoryId } from '../types';

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userProfile, activeOrder } = useOrders();
  const { categories } = useCategories();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCategories = categories.filter(
    (cat) =>
      cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.commonItems.some((item) => item.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSelectCategory = (categoryId: ScrapCategoryId) => {
    navigation.navigate('AddItemDetails', { categoryId });
  };

  const handleNotifications = () => {
    Alert.alert(
      'Notifications',
      'You have 1 pending pickup scheduled for today. Collector Rajesh Kumar has been assigned.'
    );
  };

  const handleLocationPress = () => {
    Alert.alert(
      'Service Location',
      'Currently serving: Indiranagar, Bengaluru (560038). Doorstep pickups are active in your area.'
    );
  };

  return (
    <View style={styles.container}>
      {/* Dark Green Android App Bar */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 4 }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.locationSelector}
            onPress={handleLocationPress}
            activeOpacity={0.8}
          >
            <View style={styles.locationIconWrap}>
              <Ionicons name="location" size={18} color="#A7F3D0" />
            </View>
            <View>
              <Text style={styles.locationLabel}>Pickup Location</Text>
              <View style={styles.locationRow}>
                <Text style={styles.locationText} numberOfLines={1}>
                  Indiranagar, Bengaluru
                </Text>
                <Ionicons name="chevron-down" size={14} color="#A7F3D0" />
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={handleNotifications}
            activeOpacity={0.8}
          >
            <Ionicons name="notifications-outline" size={22} color={Colors.textLight} />
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>1</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Search Input Field */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search scrap rates (copper, newspapers, PET)..."
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Active Pickup Progress Banner (if order exists) */}
        {activeOrder && activeOrder.status !== 'COMPLETED' ? (
          <TouchableOpacity
            style={styles.activePickupCard}
            onPress={() => navigation.navigate('PickupInProgress', { orderId: activeOrder.id })}
            activeOpacity={0.9}
          >
            <View style={styles.activePickupLeft}>
              <View style={styles.pulseDot} />
              <View>
                <Text style={styles.activePickupTitle}>Pickup in Progress</Text>
                <Text style={styles.activePickupSub}>
                  Collector {activeOrder.collector?.name} • ETA {activeOrder.collector?.etaMinutes}{' '}
                  mins
                </Text>
              </View>
            </View>
            <View style={styles.trackPill}>
              <Text style={styles.trackPillText}>Track</Text>
              <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Promotional Banner */}
        <View style={styles.promoBanner}>
          <Image
            source={require('../../assets/images/banner.jpg')}
            style={styles.promoImage}
            resizeMode="cover"
          />
          <View style={styles.promoOverlay}>
            <View style={styles.promoBadge}>
              <Ionicons name="sparkles" size={12} color="#F59E0B" />
              <Text style={styles.promoBadgeText}>Green Bonus Fest</Text>
            </View>
            <Text style={styles.promoTitle}>Get +10% Bonus Cash for Sorted Scrap</Text>
            <Text style={styles.promoDesc}>
              Segregate paper, plastic and metal. Free doorstep weighing!
            </Text>
            <TouchableOpacity
              style={styles.promoCta}
              onPress={() => navigation.navigate('SelectCategory')}
              activeOpacity={0.85}
            >
              <Text style={styles.promoCtaText}>Sell Scrap Now</Text>
              <Ionicons name="arrow-forward" size={14} color={Colors.primaryDark} />
            </TouchableOpacity>
          </View>
        </View>

        {/* AI & Rate Comparison Quick Actions */}
        <View style={styles.smartToolsRow}>
          <TouchableOpacity
            style={styles.smartToolCard}
            onPress={() => navigation.navigate('ScrapClassifier')}
            activeOpacity={0.85}
          >
            <View style={[styles.smartToolIcon, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="scan-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.smartToolTitle}>AI Scrap Scanner</Text>
              <Text style={styles.smartToolSub}>Snap photo to identify</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.smartToolCard}
            onPress={() => navigation.navigate('NearbyJunkyards')}
            activeOpacity={0.85}
          >
            <View style={[styles.smartToolIcon, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="location-outline" size={20} color="#2563EB" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.smartToolTitle}>Compare Rates</Text>
              <Text style={styles.smartToolSub}>Nearby junkyards</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Six Scrap Categories Grid Header */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Scrap Categories</Text>
            <Text style={styles.sectionSubtitle}>Select an item to view rates & book pickup</Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('SelectCategory')}
            activeOpacity={0.7}
          >
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {/* Categories 2-Column Grid */}
        <View style={styles.gridContainer}>
          {filteredCategories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={styles.categoryCard}
              onPress={() => handleSelectCategory(category.id)}
              activeOpacity={0.85}
            >
              <View style={styles.cardImageContainer}>
                <Image source={category.image} style={styles.cardImage} resizeMode="cover" />
                <View style={styles.ratePill}>
                  <Text style={styles.ratePillText}>₹{category.ratePerKg}/kg</Text>
                </View>
              </View>

              <View style={styles.cardInfo}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <Ionicons name="chevron-forward-circle" size={18} color={Colors.primary} />
                </View>
                <Text style={styles.categoryDesc} numberOfLines={2}>
                  {category.description}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* User Impact Statistics Card */}
        <Card style={styles.impactCard}>
          <View style={styles.impactHeader}>
            <View style={styles.impactTitleRow}>
              <Ionicons name="planet" size={20} color={Colors.primary} />
              <Text style={styles.impactTitle}>Your Green Contribution</Text>
            </View>
            <Badge label="Eco Champion" color={Colors.primary} />
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{userProfile.totalRecycledKg} kg</Text>
              <Text style={styles.statCaption}>Total Recycled</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>₹{userProfile.totalEarningsRupees}</Text>
              <Text style={styles.statCaption}>Cash Earned</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{userProfile.impactTreesSaved}</Text>
              <Text style={styles.statCaption}>Trees Saved</Text>
            </View>
          </View>
        </Card>

        {/* How It Works Explainer */}
        <View style={styles.howItWorksContainer}>
          <Text style={styles.howItWorksTitle}>How Smart Scrap Works</Text>
          <View style={styles.stepsRow}>
            <View style={styles.stepItem}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepNum}>1</Text>
              </View>
              <Text style={styles.stepText}>Select Scrap & Schedule</Text>
            </View>
            <View style={styles.stepLine} />
            <View style={styles.stepItem}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepNum}>2</Text>
              </View>
              <Text style={styles.stepText}>Doorstep Weighing</Text>
            </View>
            <View style={styles.stepLine} />
            <View style={styles.stepItem}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepNum}>3</Text>
              </View>
              <Text style={styles.stepText}>Instant UPI Payment</Text>
            </View>
          </View>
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
  header: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  locationSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  locationIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationLabel: {
    fontSize: 11,
    color: '#A7F3D0',
    fontWeight: '500',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textLight,
    maxWidth: 190,
  },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: Colors.accentGold,
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  activePickupCard: {
    backgroundColor: '#0D3823',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  activePickupLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pulseDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
  },
  activePickupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  activePickupSub: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 2,
  },
  trackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  trackPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  promoBanner: {
    height: 160,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 20,
    backgroundColor: '#0D3823',
  },
  promoImage: {
    width: '100%',
    height: '100%',
    opacity: 0.35,
  },
  promoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    justifyContent: 'space-between',
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    gap: 5,
  },
  promoBadgeText: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '700',
  },
  promoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  promoDesc: {
    fontSize: 12,
    color: '#E2E8F0',
    marginTop: 2,
  },
  promoCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDE68A',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 6,
  },
  promoCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text,
  },
  sectionSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardImageContainer: {
    height: 105,
    width: '100%',
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  ratePill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(13, 56, 35, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  cardInfo: {
    padding: 10,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  categoryDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 15,
  },
  impactCard: {
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  impactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  impactTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  impactTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  statCaption: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.border,
  },
  howItWorksContainer: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  howItWorksTitle: {
    ...Typography.h4,
    color: Colors.text,
    marginBottom: 14,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    marginBottom: 6,
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  stepText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  stepLine: {
    width: 20,
    height: 2,
    backgroundColor: Colors.border,
    marginBottom: 18,
  },
  smartToolsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  smartToolCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  smartToolIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartToolTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  smartToolSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
});
