// src/screens/ScrapClassifierScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Alert,
  Image,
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
import { AiClassificationResult, ScrapApiService } from '../services/scrapApiService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { ClassificationSource, RootStackParamList, ScrapCategoryId } from '../types';

const AI_CATEGORIES: { id: ScrapCategoryId; label: string }[] = [
  { id: 'plastic', label: 'Plastic' },
  { id: 'paper', label: 'Paper' },
  { id: 'iron', label: 'Iron' },
  { id: 'steel', label: 'Steel' },
  { id: 'aluminium', label: 'Aluminium' },
  { id: 'copper', label: 'Copper' },
  { id: 'ewaste', label: 'E-waste' },
  { id: 'cardboard', label: 'Cardboard' },
  { id: 'other', label: 'Other' },
];

export const ScrapClassifierScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AiClassificationResult | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<ScrapCategoryId | null>(null);

  const runClassification = async (asset: ImagePicker.ImagePickerAsset) => {
    setImageUri(asset.uri);
    setAiResult(null);
    setSelectedCategoryId(null);
    setAnalyzing(true);
    try {
      const result = await ScrapApiService.classifyScrapImage({
        uri: asset.uri,
        name: asset.fileName || `scrap-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      setAiResult(result);
      if (result.aiAvailable && result.categoryId && !result.unclearOrUnsupported) {
        setSelectedCategoryId(result.categoryId);
      }
    } catch (e: any) {
      setAiResult({
        aiAvailable: false,
        fallbackToManual: true,
        message: e.message || 'Could not classify image. Please select a category manually.',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCapturePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera Permission', 'Please allow camera access to capture scrap photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!result.canceled && result.assets?.[0]) {
      await runClassification(result.assets[0]);
    }
  };

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Gallery Permission', 'Please allow photo library access to upload scrap photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!result.canceled && result.assets?.[0]) {
      await runClassification(result.assets[0]);
    }
  };

  const getClassificationMetadata = (): {
    source: ClassificationSource;
    aiClassification?: { predictedCategory: string; confidence: number; selectedCategory: string };
  } => {
    const selectedLabel =
      AI_CATEGORIES.find((c) => c.id === selectedCategoryId)?.label || 'Other';

    if (aiResult?.aiAvailable && aiResult.categoryId && !aiResult.fallbackToManual) {
      const source: ClassificationSource =
        selectedCategoryId === aiResult.categoryId ? 'AI_PREDICTED' : 'AI_CORRECTED';
      return {
        source,
        aiClassification: {
          predictedCategory: aiResult.predictedCategory || 'Other',
          confidence: aiResult.confidence || 0,
          selectedCategory: selectedLabel,
        },
      };
    }
    // Never pretend a manual selection is an AI prediction
    return { source: 'MANUAL' };
  };

  const handleCompareRates = () => {
    if (!selectedCategoryId) {
      Alert.alert('Select Category', 'Please select or confirm a scrap category first.');
      return;
    }
    const selectedLabel =
      AI_CATEGORIES.find((c) => c.id === selectedCategoryId)?.label || 'Other';
    const meta = getClassificationMetadata();

    navigation.navigate('NearbyJunkyards', {
      categoryId: selectedCategoryId,
      categoryName: selectedLabel,
      classificationSource: meta.source,
      aiClassification: meta.aiClassification,
    });
  };

  const handleContinueDirect = () => {
    if (!selectedCategoryId) {
      Alert.alert('Select Category', 'Please select or confirm a scrap category first.');
      return;
    }
    const selectedLabel =
      AI_CATEGORIES.find((c) => c.id === selectedCategoryId)?.label || 'Other';
    const meta = getClassificationMetadata();

    navigation.navigate('AddItemDetails', {
      categoryId: selectedCategoryId,
      categoryName: selectedLabel,
      classificationSource: meta.source,
      aiClassification: meta.aiClassification,
    });
  };

  return (
    <View style={styles.container}>
      <Header
        title="AI Scrap Scanner"
        subtitle="Identify material & compare nearby junkyard rates"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.uploadCard}>
          <Text style={styles.sectionTitle}>Upload or Capture Scrap Photo</Text>
          <Text style={styles.helperText}>
            Take a clear photo of your scrap item to identify its category, or select one manually
            below.
          </Text>

          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          ) : (
            <View style={styles.placeholderBox}>
              <Ionicons name="camera-outline" size={42} color={Colors.primary} />
              <Text style={styles.placeholderText}>No photo selected yet</Text>
            </View>
          )}

          <View style={styles.btnRow}>
            <Button
              title="Camera"
              icon="camera-outline"
              iconPosition="left"
              loading={analyzing}
              onPress={handleCapturePhoto}
              style={{ flex: 1 }}
            />
            <Button
              title="Gallery"
              variant="outline"
              icon="image-outline"
              iconPosition="left"
              loading={analyzing}
              onPress={handlePickImage}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {aiResult ? (
          <Card style={styles.resultCard}>
            {aiResult.aiAvailable && !aiResult.fallbackToManual ? (
              <>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>AI Prediction</Text>
                  <Badge
                    label={
                      aiResult.unclearOrUnsupported
                        ? 'Unclear Image'
                        : `${Math.round((aiResult.confidence || 0) * 100)}% Confidence`
                    }
                    color={aiResult.unclearOrUnsupported ? '#D97706' : '#059669'}
                    backgroundColor={aiResult.unclearOrUnsupported ? '#FEF3C7' : '#ECFDF5'}
                  />
                </View>
                <Text style={styles.predictedLabel}>
                  Detected: {aiResult.predictedCategory || 'Other'}
                </Text>
                {aiResult.reason ? <Text style={styles.reasonText}>{aiResult.reason}</Text> : null}
              </>
            ) : (
              <View style={styles.fallbackBanner}>
                <Ionicons name="information-circle-outline" size={20} color="#D97706" />
                <Text style={styles.fallbackText}>
                  {aiResult.message || 'AI unavailable. Please select the category manually below.'}
                </Text>
              </View>
            )}
          </Card>
        ) : null}

        <Card style={styles.categoryCard}>
          <Text style={styles.sectionTitle}>
            {aiResult?.aiAvailable ? 'Confirm or Correct Category' : 'Manual Category Selection'}
          </Text>
          <View style={styles.chipsWrap}>
            {AI_CATEGORIES.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setSelectedCategoryId(cat.id)}
                >
                  <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Button
          title="Compare Nearby Junkyard Rates"
          icon="location-outline"
          iconPosition="left"
          onPress={handleCompareRates}
          style={{ marginTop: 6 }}
        />
        <Button
          title="Continue with Standard Estimate"
          variant="outline"
          onPress={handleContinueDirect}
          style={{ marginTop: 10 }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: 16, paddingBottom: 40 },
  uploadCard: { padding: 16, marginBottom: 14 },
  sectionTitle: { ...Typography.h4, color: Colors.text, marginBottom: 4 },
  helperText: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: 12 },
  previewImage: { width: '100%', height: 210, borderRadius: 12, marginBottom: 12 },
  placeholderBox: {
    height: 160,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    backgroundColor: Colors.cardSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    gap: 6,
  },
  placeholderText: { ...Typography.bodySmall, color: Colors.textMuted },
  btnRow: { flexDirection: 'row', gap: 10 },
  resultCard: { padding: 16, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  predictedLabel: { ...Typography.h3, color: Colors.primary, marginTop: 8 },
  reasonText: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 4 },
  fallbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 10,
  },
  fallbackText: { ...Typography.bodySmall, color: '#92400E', flex: 1 },
  categoryCard: { padding: 16, marginBottom: 14 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSecondary,
  },
  catChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySurface },
  catChipText: { ...Typography.bodySmall, fontWeight: '600', color: Colors.textSecondary },
  catChipTextActive: { color: Colors.primary },
});
