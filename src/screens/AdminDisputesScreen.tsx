// src/screens/AdminDisputesScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { ApiPayment, PaymentApiService } from '../services/paymentApiService';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

export const AdminDisputesScreen: React.FC = () => {
  const navigation = useNavigation();
  const [disputes, setDisputes] = useState<ApiPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProof, setSelectedProof] = useState<{ uri: string; headers: Record<string, string> } | null>(null);
  const [resolvingItem, setResolvingItem] = useState<ApiPayment | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    try {
      const list = await PaymentApiService.getDisputedPayments();
      setDisputes(list);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load disputed payments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    PaymentApiService.getDisputedPayments()
      .then((list) => {
        if (active) setDisputes(list);
      })
      .catch((e: any) => {
        if (active) Alert.alert('Error', e.message || 'Could not load disputed payments.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePreviewProof = async (paymentId: string) => {
    try {
      const src = await PaymentApiService.getProofImageSource(paymentId);
      setSelectedProof(src);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load screenshot.');
    }
  };

  const handleResolve = async (decision: 'CONFIRMED' | 'REJECTED') => {
    if (!resolvingItem || !decisionNote.trim() || submitting) {
      Alert.alert('Note Required', 'Please enter a resolution note for the audit log.');
      return;
    }

    setSubmitting(true);
    try {
      await PaymentApiService.resolveDispute(resolvingItem._id, decision, decisionNote.trim());
      setResolvingItem(null);
      setDecisionNote('');
      await loadDisputes();
      Alert.alert('Dispute Resolved', `Payment marked as ${decision}.`);
    } catch (e: any) {
      Alert.alert('Resolution Failed', e.message || 'Could not resolve dispute.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Admin Dispute Center"
        subtitle="Review proofs & resolve payment disputes"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadDisputes} />}
      >
        {disputes.length === 0 && !loading ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="shield-checkmark-outline" size={40} color={Colors.primary} />
            <Text style={styles.emptyTitle}>No Disputed Payments</Text>
            <Text style={styles.emptySub}>All manual payment settlements are clear.</Text>
          </Card>
        ) : (
          disputes.map((item) => {
            const bookingCode = item.bookingId?.bookingId || 'N/A';
            const sellerName = item.userId?.name || item.userId?.email || 'Seller';
            const isOpen = item.status === 'DISPUTED';

            return (
              <Card key={item._id} style={styles.disputeCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.bookingCode}>Order #{bookingCode}</Text>
                  <Badge
                    label={item.status}
                    color={isOpen ? '#DC2626' : item.status === 'CONFIRMED' ? '#059669' : '#D97706'}
                    backgroundColor={isOpen ? '#FEF2F2' : item.status === 'CONFIRMED' ? '#ECFDF5' : '#FEF3C7'}
                  />
                </View>

                <Text style={styles.amountText}>₹{item.amount} ({item.method})</Text>
                <Text style={styles.metaText}>Seller: {sellerName}</Text>
                <Text style={styles.reasonText}>
                  Dispute Reason: {item.dispute?.reason || 'Not specified'}
                </Text>

                {item.dispute?.resolutionNote ? (
                  <Text style={styles.resolutionText}>
                    Decision Note: {item.dispute.resolutionNote}
                  </Text>
                ) : null}

                <View style={styles.actionsRow}>
                  {item.proofImage ? (
                    <Button
                      title="View Screenshot"
                      variant="outline"
                      onPress={() => handlePreviewProof(item._id)}
                      style={{ flex: 1 }}
                    />
                  ) : null}

                  {isOpen ? (
                    <Button
                      title="Resolve Dispute"
                      onPress={() => setResolvingItem(item)}
                      style={{ flex: 1 }}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Proof Screenshot Preview Modal */}
      <Modal visible={!!selectedProof} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Payment Screenshot</Text>
            {selectedProof ? (
              <Image source={selectedProof} style={styles.proofImage} resizeMode="contain" />
            ) : null}
            <Button title="Close" onPress={() => setSelectedProof(null)} style={{ marginTop: 14 }} />
          </View>
        </View>
      </Modal>

      {/* Admin Resolve Dispute Modal */}
      <Modal visible={!!resolvingItem} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Resolve Payment Dispute</Text>
            <Text style={styles.modalSub}>
              Record your decision note for Order #{resolvingItem?.bookingId?.bookingId || ''}:
            </Text>
            <TextInput
              style={styles.noteInput}
              value={decisionNote}
              onChangeText={setDecisionNote}
              placeholder="Enter resolution details..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <Button
                title="Confirm Payment"
                loading={submitting}
                onPress={() => handleResolve('CONFIRMED')}
                style={{ flex: 1 }}
              />
              <Button
                title="Reject Proof"
                variant="outline"
                loading={submitting}
                onPress={() => handleResolve('REJECTED')}
                style={{ flex: 1 }}
              />
            </View>
            <Button
              title="Cancel"
              variant="outline"
              onPress={() => {
                setResolvingItem(null);
                setDecisionNote('');
              }}
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: 16, paddingBottom: 40 },
  emptyCard: { padding: 28, alignItems: 'center', gap: 8 },
  emptyTitle: { ...Typography.h3, color: Colors.text, marginTop: 6 },
  emptySub: { ...Typography.bodySmall, color: Colors.textSecondary },
  disputeCard: { padding: 16, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookingCode: { ...Typography.h4, color: Colors.text },
  amountText: { ...Typography.h3, color: Colors.primary, marginTop: 6 },
  metaText: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 4 },
  reasonText: { ...Typography.bodyMedium, color: Colors.text, marginTop: 8 },
  resolutionText: { ...Typography.bodySmall, color: Colors.primaryDark, marginTop: 6, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: Colors.card, borderRadius: 16, padding: 18 },
  modalTitle: { ...Typography.h3, color: Colors.text, marginBottom: 8 },
  modalSub: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: 10 },
  proofImage: { width: '100%', height: 280, borderRadius: 12, backgroundColor: Colors.borderLight },
  noteInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    color: Colors.text,
    backgroundColor: Colors.cardSecondary,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
