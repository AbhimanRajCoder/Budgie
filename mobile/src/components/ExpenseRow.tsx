import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_MAP } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { Expense } from '../types';
import { formatCurrency } from '../utils/finance';
import { playSound } from '../utils/sounds';

interface Props {
  expense: Expense;
  onPress: () => void;
  grouped?: boolean;
  isLast?: boolean;
}

export function ExpenseRow({ expense, onPress, grouped = false, isLast = false }: Props) {
  const { colors, settings } = useApp();
  const meta = CATEGORY_MAP[expense.category];

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        playSound('tap', settings.soundEnabled);
        onPress();
      }}
      style={({ pressed }) => [
        grouped ? styles.groupedRow : styles.cardRow,
        {
          backgroundColor: pressed ? colors.surfaceElevated : grouped ? 'transparent' : colors.surface,
          borderColor: colors.border,
          borderBottomWidth: grouped ? (isLast ? 0 : 1) : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${expense.merchant}, ${formatCurrency(expense.amount, settings.currencySymbol)}, ${meta.label}`}
    >
      <View style={[styles.iconBox, { backgroundColor: `${meta.color}22`, borderColor: meta.color }]}>
        <Ionicons name={meta.icon as any} size={17} color={meta.color} />
      </View>

      <View style={styles.mid}>
        <View style={styles.merchantRow}>
          <Text style={[styles.merchant, { color: colors.text }]} numberOfLines={1}>
            {expense.merchant}
          </Text>
          {expense.receiptUri && <Ionicons name="image" size={13} color={colors.secondary} />}
          {expense.isAnomaly && (
            <View style={[styles.tag, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
              <Text style={[styles.tagText, { color: colors.gold }]}>UNUSUAL</Text>
            </View>
          )}
        </View>
        <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
          {meta.label}
          {!grouped ? ` · ${expense.date}` : expense.note ? ` · ${expense.note}` : ''}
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
                    : colors.gold,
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
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 62,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  groupedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mid: { flex: 1 },
  merchantRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  merchant: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  tagText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  sub: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  right: { alignItems: 'flex-end' },
  amount: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  syncLabel: { fontSize: 9, fontWeight: '800', marginTop: 2, letterSpacing: 0.5 },
});
