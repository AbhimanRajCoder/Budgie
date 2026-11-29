import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OfflineBanner } from '../components/OfflineBanner';
import { useApp } from '../context/AppContext';
import { CATEGORIES, CATEGORY_MAP, LAST_MONTH_TOTAL } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';
import {
  formatCurrency,
  getAnomalies,
  getCategorySpend,
  getCurrentMonthExpenses,
  getMonthEndForecast,
  getMonthlyTotal,
  getRecurringExpenses,
} from '../utils/finance';

export function InsightsScreen() {
  const { expenses, colors, settings, gamification } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const monthExpenses = getCurrentMonthExpenses(expenses);
  const thisMonthTotal = getMonthlyTotal(expenses);
  const forecast = getMonthEndForecast(expenses);
  const anomalies = getAnomalies(expenses);
  const recurring = getRecurringExpenses(expenses);
  const diffPct =
    LAST_MONTH_TOTAL > 0
      ? Math.round(((thisMonthTotal - LAST_MONTH_TOTAL) / LAST_MONTH_TOTAL) * 100)
      : 0;

  const categoryShares = CATEGORIES.map((cat) => ({
    ...cat,
    spent: getCategorySpend(expenses, cat.id),
  })).filter((c) => c.spent > 0);

  const byDayMap: Record<string, number> = {};
  for (const e of monthExpenses) {
    byDayMap[e.date] = (byDayMap[e.date] || 0) + e.amount;
  }
  const dailyEntries = Object.entries(byDayMap)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 5);
  const maxDaily = Math.max(...dailyEntries.map((d) => d[1]), 1);

  const statTiles = [
    {
      label: 'THIS MONTH',
      value: formatCurrency(thisMonthTotal, settings.currencySymbol),
      icon: 'wallet',
      color: colors.primary,
    },
    {
      label: 'VS LAST MONTH',
      value: diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`,
      icon: 'trending-up',
      color: diffPct > 0 ? colors.danger : colors.success,
    },
    {
      label: 'FORECAST',
      value: formatCurrency(forecast, settings.currencySymbol),
      icon: 'speedometer',
      color: '#38BDF8',
    },
    {
      label: 'RECURRING',
      value: `${recurring.length} BILLS`,
      icon: 'repeat',
      color: colors.secondary,
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.overline, { color: colors.textSecondary }]}>ANALYTICS ARENA</Text>
        <Text style={[styles.title, { color: colors.text }]}>Spending Detective</Text>

        {/* Matiks 2x2 Stats Overview Grid */}
        <View style={styles.statsGrid}>
          {statTiles.map((tile) => (
            <View
              key={tile.label}
              style={[styles.statTile, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.tileVal, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
                  {tile.value}
                </Text>
                <Text style={[styles.tileLabel, { color: colors.textSecondary }]}>{tile.label}</Text>
              </View>
              <View style={[styles.tileIcon, { backgroundColor: `${tile.color}22` }]}>
                <Ionicons name={tile.icon as any} size={17} color={tile.color} />
              </View>
            </View>
          ))}
        </View>

        {monthExpenses.length < 3 ? (
          <View style={[styles.card, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Not enough clues yet</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              Log at least 3 expenses this month to unlock category breakdown, forecasts, and anomaly detection.
            </Text>
          </View>
        ) : (
          <>
            {/* Stacked Multi-Color Category Share Bar */}
            <View style={[styles.card, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>CATEGORY SHARE</Text>
              <View style={[styles.stackedBar, { backgroundColor: colors.surface }]}>
                {categoryShares.map((cat) => (
                  <View
                    key={cat.id}
                    style={{
                      flex: cat.spent,
                      backgroundColor: cat.color,
                      height: '100%',
                    }}
                  />
                ))}
              </View>
              <View style={styles.legendWrap}>
                {categoryShares.map((cat) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => navigation.navigate('CategoryDetail', { categoryId: cat.id })}
                    style={styles.legendItem}
                  >
                    <View style={[styles.dot, { backgroundColor: cat.color }]} />
                    <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>{cat.label}</Text>
                    <Text style={[styles.legendVal, { color: colors.text }]}>
                      {formatCurrency(cat.spent, settings.currencySymbol)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Daily Spend */}
            <View style={[styles.card, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>RECENT DAILY SPEND</Text>
              {dailyEntries.map(([day, total]) => (
                <View key={day} style={styles.barRow}>
                  <Text style={[styles.dayLabel, { color: colors.textSecondary }]}>{day.slice(5)}</Text>
                  <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${(total / maxDaily) * 100}%`, backgroundColor: colors.success },
                      ]}
                    />
                  </View>
                  <Text style={[styles.dayAmount, { color: colors.text }]}>
                    {formatCurrency(total, settings.currencySymbol)}
                  </Text>
                </View>
              ))}
            </View>

            {/* Anomaly Clues */}
            {anomalies.length > 0 && (
              <View style={[styles.card, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>ANOMALY CLUES</Text>
                {anomalies.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                    style={styles.itemRow}
                  >
                    <Ionicons name="warning" size={17} color={colors.gold} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: colors.text }]}>{item.merchant}</Text>
                      <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                        Larger than usual for {CATEGORY_MAP[item.category].label}
                      </Text>
                    </View>
                    <Text style={[styles.itemVal, { color: colors.gold }]}>
                      {formatCurrency(item.amount, settings.currencySymbol)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}

        {/* 3-Column Trophy Shelf */}
        <Text style={[styles.overline, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
          TROPHY SHELF
        </Text>
        <View style={styles.trophyGrid}>
          {gamification.achievements.map((ach) => (
            <View
              key={ach.id}
              style={[
                styles.achBadge,
                {
                  backgroundColor: colors.surfaceRecessed,
                  borderColor: ach.unlocked ? ach.color : colors.border,
                  opacity: ach.unlocked ? 1 : 0.4,
                },
              ]}
            >
              <View style={[styles.achIcon, { backgroundColor: ach.unlocked ? `${ach.color}22` : colors.surface }]}>
                <Ionicons name={ach.icon as any} size={18} color={ach.unlocked ? ach.color : colors.textMuted} />
              </View>
              <Text style={[styles.achTitle, { color: colors.text }]} numberOfLines={1}>
                {ach.title}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  overline: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 26, fontWeight: '900', marginBottom: spacing.md },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statTile: {
    width: '48.6%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  tileVal: { fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8, marginTop: 2 },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 4 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: spacing.md },
  stackedBar: {
    height: 12,
    borderRadius: radius.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
    marginBottom: spacing.md,
  },
  legendWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '47%',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 12, fontWeight: '600', flex: 1 },
  legendVal: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  dayLabel: { width: 44, fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  barTrack: { flex: 1, height: 8, borderRadius: radius.full, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.full },
  dayAmount: { width: 64, textAlign: 'right', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8 },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  itemSub: { fontSize: 12 },
  itemVal: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  trophyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  achBadge: {
    width: '31.5%',
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  achIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  achTitle: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
});
