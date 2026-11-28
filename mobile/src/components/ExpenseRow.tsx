import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_MAP } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { Expense } from '../types';
import { formatCurrency } from '../utils/finance';

interface Props {
  expense: Expense;
  onPress: () => void;
}

export function ExpenseRow({ expense, onPress }: Props) {
  const { colors, settings } = useApp();
  const meta = CATEGORY_MAP[expense.category];

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderBottomColor: colors.borderStrong,
          borderBottomWidth: pressed ? 2 : 3,
          transform: [{ translateY: pressed ? 1 : 0 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${expense.merchant}, ${formatCurrency(expense.amount, settings.currencySymbol)}, ${meta.label}`}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: meta.color, borderBottomColor: meta.lipColor },
        ]}
      >
        <Ionicons name={meta.icon as any} size={20} color="#FFFFFF" />
      </View>

      <View style={styles.mid}>
        <View style={styles.merchantRow}>
          <Text style={[styles.merchant, { color: colors.text }]} numberOfLines={1}>
            {expense.merchant}
          </Text>
          {expense.receiptUri && (
            <Ionicons name="image" size={14} color={colors.secondary} />
          )}
          {expense.isAnomaly && (
            <View style={[styles.tag, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.tagText, { color: colors.goldLip }]}>UNUSUAL</Text>
            </View>
          )}
        </View>
        <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
          {meta.label} · {expense.date}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.text }]}>
          -{formatCurrency(expense.amount, settings.currencySymbol)}
        </Text>
        {expense.syncStatus !== 'synced' && (
          <Text
            style={[
              styles.syncLabel,
              {
                color:
                  expense.syncStatus === 'failed'
                    ? colors.danger
                    : expense.syncStatus === 'syncing'
                    ? colors.secondary
                    : colors.orange,
              },
            ]}
          >
            {expense.syncStatus === 'pending'
              ? 'PENDING'
              : expense.syncStatus === 'syncing'
              ? 'SYNCING…'
              : 'FAILED'}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mid: {
    flex: 1,
  },
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  merchant: {
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  sub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  syncLabel: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: 0.4,
  },
});
