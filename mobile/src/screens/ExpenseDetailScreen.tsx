import React, { useEffect } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';
import { formatCurrency } from '../utils/finance';

type Props = NativeStackScreenProps<RootStackParamList, 'ExpenseDetail'>;

export function ExpenseDetailScreen({ route, navigation }: Props) {
  const { expenseId } = route.params;
  const { expenses, deleteExpense, setLastViewedExpenseId, colors, settings } = useApp();
  const expense = expenses.find((e) => e.id === expenseId);

  useEffect(() => {
    if (expense) {
      setLastViewedExpenseId(expense.id);
    }
  }, [expense, setLastViewedExpenseId]);

  if (!expense) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.center}>
          <Text style={[styles.notFound, { color: colors.text }]}>Expense not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const meta = CATEGORY_MAP[expense.category];

  const handleDelete = () => {
    Alert.alert('Delete Expense', `Delete "${expense.merchant}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense(expense.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.iconBox, { backgroundColor: `${meta.color}20` }]}>
            <Ionicons name={meta.icon as any} size={28} color={meta.color} />
          </View>
          <Text style={[styles.amount, { color: colors.text }]}>
            {formatCurrency(expense.amount, settings.currencySymbol)}
          </Text>
          <Text style={[styles.merchant, { color: colors.text }]}>{expense.merchant}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {meta.label} · {expense.date}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.detailRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Sync Status</Text>
            <Text style={[styles.value, { color: colors.text }]}>{expense.syncStatus}</Text>
          </View>
          {expense.note ? (
            <View style={[styles.detailRow, { marginTop: spacing.sm }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Note</Text>
              <Text style={[styles.value, { color: colors.text }]}>{expense.note}</Text>
            </View>
          ) : null}
        </View>

        {expense.receiptUri && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.receiptHeader}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Receipt</Text>
              <Text style={[styles.receiptBadge, { color: colors.primary }]}>
                {expense.receiptStatus === 'saved'
                  ? 'Saved on server'
                  : expense.receiptStatus === 'uploading'
                  ? 'Uploading…'
                  : 'Not uploaded yet'}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                navigation.navigate('ReceiptPreviewModal', {
                  uri: expense.receiptUri!,
                  readOnly: true,
                })
              }
            >
              <Image source={{ uri: expense.receiptUri }} style={styles.receiptImg} />
            </Pressable>
          </View>
        )}

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => navigation.navigate('AddExpenseModal', { expenseId: expense.id })}
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="create-outline" size={18} color="#FFFFFF" />
            <Text style={styles.actionText}>Edit</Text>
          </Pressable>

          <Pressable
            onPress={handleDelete}
            style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
          >
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
            <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, fontWeight: '600' },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  amount: { fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  merchant: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  meta: { fontSize: 13, marginTop: 2 },
  card: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  label: { fontSize: 13, fontWeight: '600' },
  value: { fontSize: 14, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
  receiptHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  receiptBadge: { fontSize: 12, fontWeight: '700' },
  receiptImg: { width: '100%', height: 220, borderRadius: radius.sm },
  actionsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  actionText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
