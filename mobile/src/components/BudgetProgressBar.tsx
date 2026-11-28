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
      ? colors.gold
      : colors.primary;

  const badgeBg =
    health === 'over_budget'
      ? colors.dangerSoft
      : health === 'close_to_limit'
      ? colors.goldSoft
      : colors.primarySoft;

  const healthLabel =
    health === 'over_budget'
      ? 'OVER'
      : health === 'close_to_limit'
      ? 'CLOSE'
      : 'ON TRACK';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderBottomColor: colors.borderStrong,
          borderBottomWidth: pressed && onPress ? 2 : 4,
          transform: [{ translateY: pressed && onPress ? 2 : 0 }],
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
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: meta.color, borderBottomColor: meta.lipColor },
            ]}
          >
            <Ionicons name={meta.icon as any} size={17} color="#FFFFFF" />
          </View>
          <Text style={[styles.label, { color: colors.text }]}>{meta.label}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.badgeText, { color: health === 'close_to_limit' ? colors.goldLip : barColor }]}>
            {healthLabel}
          </Text>
        </View>
      </View>

      {/* Glossy Duolingo-style Progress Bar */}
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: barColor }]}>
          {ratio > 0.04 && <View style={styles.gloss} />}
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.amountText, { color: colors.textSecondary }]}>
          {formatCurrency(spent, settings.currencySymbol)} / {formatCurrency(budget.limit, settings.currencySymbol)}
        </Text>
        <Text style={[styles.pctText, { color: health === 'close_to_limit' ? colors.goldLip : barColor }]}>
          {pct}%
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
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
    width: 34,
    height: 34,
    borderRadius: 10,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  track: {
    height: 16,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  gloss: {
    height: 4,
    marginHorizontal: 5,
    marginTop: 3,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs + 2,
  },
  amountText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  pctText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
