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
import { TactileButton } from '../components/TactileButton';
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
    if (expense) setLastViewedExpenseId(expense.id);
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
        <View style={styles.hero}>
          <View style={[styles.iconBox, { backgroundColor: `${meta.color}22`, borderColor: meta.color }]}>
            <Ionicons name={meta.icon as any} size={26} color={meta.color} />
          </View>
          <Text style={[styles.amount, { color: colors.primary }]}>
            -{formatCurrency(expense.amount, settings.currencySymbol)}
          </Text>
          <Text style={[styles.merchant, { color: colors.text }]}>{expense.merchant}</Text>
          <View style={[styles.catBadge, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
            <Text style={[styles.catText, { color: colors.textSecondary }]}>
              {meta.label.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Clean Hairline Key-Value Table */}
        <View style={[styles.table, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
          <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Date</Text>
            <Text style={[styles.value, { color: colors.text }]}>{expense.date}</Text>
          </View>
          <View style={[styles.tableRow, { borderBottomColor: expense.note ? colors.border : 'transparent' }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Sync Status</Text>
            <Text style={[styles.value, { color: colors.success }]}>
              {expense.syncStatus.toUpperCase()}
            </Text>
          </View>
          {expense.note ? (
            <View style={[styles.tableRow, { borderBottomColor: 'transparent' }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Note</Text>
              <Text style={[styles.value, { color: colors.text }]}>{expense.note}</Text>
            </View>
          ) : null}
        </View>

        {expense.receiptUri && (
          <View style={[styles.receiptCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
            <View style={styles.receiptHeader}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>RECEIPT</Text>
              <Text style={[styles.receiptBadge, { color: colors.primary }]}>
                {expense.receiptStatus === 'saved' ? 'SAVED IN CLOUD' : 'LOCAL'}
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
      </ScrollView>

      {/* Sticky Bottom Dual-CTA Bar */}
      <View style={[styles.bottomBar, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <TactileButton
          label="Edit"
          variant="primary"
          onPress={() => navigation.navigate('AddExpenseModal', { expenseId: expense.id })}
          style={{ flex: 1 }}
        />
        <TactileButton
          label="Delete"
          variant="danger"
          onPress={handleDelete}
          style={{ flex: 1 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, fontWeight: '700' },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', paddingVertical: spacing.md },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  amount: { fontSize: 40, fontWeight: '900', fontVariant: ['tabular-nums'] },
  merchant: { fontSize: 20, fontWeight: '800', marginTop: 4 },
  catBadge: {
    marginTop: spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  catText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  table: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: spacing.md,
  },
  label: { fontSize: 12, fontWeight: '700' },
  value: { fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
  receiptCard: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  receiptHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  receiptBadge: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  receiptImg: { width: '100%', height: 220, borderRadius: radius.sm },
  bottomBar: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    padding: spacing.lg,
    borderTopWidth: 1,
  },
});
