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
          opacity: pressed ? 0.8 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${expense.merchant}, ${formatCurrency(expense.amount, settings.currencySymbol)}, ${meta.label}`}
    >
      <View style={[styles.iconBox, { backgroundColor: `${meta.color}20` }]}>
        <Ionicons name={meta.icon as any} size={20} color={meta.color} />
      </View>

      <View style={styles.mid}>
        <View style={styles.merchantRow}>
          <Text style={[styles.merchant, { color: colors.text }]} numberOfLines={1}>
            {expense.merchant}
          </Text>
          {expense.receiptUri && (
            <Ionicons name="image-outline" size={14} color={colors.textMuted} />
          )}
          {expense.isAnomaly && (
            <View style={[styles.tag, { backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.tagText, { color: colors.warning }]}>Unusual</Text>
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
                    ? colors.primary
                    : colors.warning,
              },
            ]}
          >
            {expense.syncStatus === 'pending'
              ? 'Pending'
              : expense.syncStatus === 'syncing'
              ? 'Syncing…'
              : 'Failed'}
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
    minHeight: 64,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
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
    fontWeight: '600',
    flexShrink: 1,
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  syncLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
