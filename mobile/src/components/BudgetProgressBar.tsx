import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_MAP } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { Budget } from '../types';
import { formatCurrency, getBudgetHealth } from '../utils/finance';

interface Props {
  budget: Budget;
  spent: number;
  onPress?: () => void;
}

export function BudgetProgressBar({ budget, spent, onPress }: Props) {
  const { colors, settings } = useApp();
  const meta = CATEGORY_MAP[budget.category];
  const health = getBudgetHealth(spent, budget);
  const ratio = budget.limit > 0 ? Math.min(spent / budget.limit, 1) : 0;
  const pct = budget.limit > 0 ? Math.round((spent / budget.limit) * 100) : 0;

  const barColor =
    health === 'over_budget'
      ? colors.danger
      : health === 'close_to_limit'
      ? colors.warning
      : colors.success;

  const healthLabel =
    health === 'over_budget'
      ? 'Over budget'
      : health === 'close_to_limit'
      ? 'Close to limit'
      : 'On track';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed && onPress ? 0.85 : 1,
        },
      ]}
      accessibilityRole={onPress ? 'button' : 'none'}
      accessibilityLabel={`${meta.label} budget: ${formatCurrency(spent, settings.currencySymbol)} of ${formatCurrency(
        budget.limit,
        settings.currencySymbol,
      )}`}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconWrap, { backgroundColor: `${meta.color}20` }]}>
            <Ionicons name={meta.icon as any} size={18} color={meta.color} />
          </View>
          <Text style={[styles.label, { color: colors.text }]}>{meta.label}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: `${barColor}20` }]}>
          <Text style={[styles.badgeText, { color: barColor }]}>{healthLabel}</Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: barColor }]} />
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.amountText, { color: colors.textSecondary }]}>
          {formatCurrency(spent, settings.currencySymbol)} / {formatCurrency(budget.limit, settings.currencySymbol)}
        </Text>
        <Text style={[styles.pctText, { color: barColor }]}>{pct}%</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  track: {
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs + 2,
  },
  amountText: {
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  pctText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
