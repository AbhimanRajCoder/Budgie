import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BudgieMascot } from '../components/BudgieMascot';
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

  const byDayMap: Record<string, number> = {};
  for (const e of monthExpenses) {
    byDayMap[e.date] = (byDayMap[e.date] || 0) + e.amount;
  }
  const dailyEntries = Object.entries(byDayMap)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 5);
  const maxDaily = Math.max(...dailyEntries.map((d) => d[1]), 1);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Spending Detective</Text>

        <BudgieMascot
          mood="detective"
          accessory={gamification.equippedAccessory}
          message={
            anomalies.length > 0
              ? `Found ${anomalies.length} unusual spending clue(s) and ${recurring.length} repeating bills!`
              : 'Your spending pace is steady and predictable this month!'
          }
        />

        {/* Achievement Collection */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Achievement Collection</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.achRow}>
            {gamification.achievements.map((ach) => (
              <View
                key={ach.id}
                style={[
                  styles.achBadge,
                  {
                    backgroundColor: ach.unlocked ? colors.surfaceRecessed : colors.background,
                    borderColor: ach.unlocked ? ach.color : colors.border,
                    opacity: ach.unlocked ? 1 : 0.45,
                  },
                ]}
              >
                <View
                  style={[
                    styles.achIcon,
                    { backgroundColor: ach.unlocked ? ach.color : colors.border },
                  ]}
                >
                  <Ionicons name={ach.icon as any} size={20} color="#FFFFFF" />
                </View>
                <Text style={[styles.achTitle, { color: colors.text }]} numberOfLines={1}>
                  {ach.title}
                </Text>
                <Text style={[styles.achDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                  {ach.description}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {monthExpenses.length < 3 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>Not enough clues yet</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              Log at least 3 expenses this month to unlock forecasts, anomaly detection, and comparisons.
            </Text>
          </View>
        ) : (
          <>
            {/* Summary & Comparison */}
            <View style={styles.row}>
              <View
                style={[
                  styles.halfCard,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.smallLabel, { color: colors.textSecondary }]}>VS. LAST MONTH</Text>
                <Text
                  style={[
                    styles.bigVal,
                    { color: diffPct > 0 ? colors.danger : colors.primary },
                  ]}
                >
                  {diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`}
                </Text>
                <Text style={[styles.smallSub, { color: colors.textMuted }]}>
                  Last: {formatCurrency(LAST_MONTH_TOTAL, settings.currencySymbol)}
                </Text>
              </View>

              <View
                style={[
                  styles.halfCard,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.smallLabel, { color: colors.textSecondary }]}>MONTH FORECAST</Text>
                <Text style={[styles.bigVal, { color: colors.secondary }]}>
                  {formatCurrency(forecast, settings.currencySymbol)}
                </Text>
                <Text style={[styles.smallSub, { color: colors.textMuted }]}>
                  At current pace
                </Text>
              </View>
            </View>

            {/* Daily Breakdown */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Daily Spend</Text>
              {dailyEntries.map(([day, total]) => (
                <View key={day} style={styles.barRow}>
                  <Text style={[styles.dayLabel, { color: colors.textSecondary }]}>{day.slice(5)}</Text>
                  <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${(total / maxDaily) * 100}%`, backgroundColor: colors.secondary },
                      ]}
                    />
                  </View>
                  <Text style={[styles.dayAmount, { color: colors.text }]}>
                    {formatCurrency(total, settings.currencySymbol)}
                  </Text>
                </View>
              ))}
            </View>

            {/* Category Breakdown */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>By Category</Text>
              {CATEGORIES.map((cat) => {
                const spent = getCategorySpend(expenses, cat.id);
                if (spent === 0) return null;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => navigation.navigate('CategoryDetail', { categoryId: cat.id })}
                    style={styles.catRow}
                  >
                    <View style={[styles.dot, { backgroundColor: cat.color }]} />
                    <Text style={[styles.catLabel, { color: colors.text }]}>{cat.label}</Text>
                    <Text style={[styles.catAmount, { color: colors.text }]}>
                      {formatCurrency(spent, settings.currencySymbol)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Anomalies */}
            {anomalies.length > 0 && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Anomaly Clues</Text>
                {anomalies.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                    style={styles.itemRow}
                  >
                    <Ionicons name="warning" size={18} color={colors.goldLip} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: colors.text }]}>{item.merchant}</Text>
                      <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                        Larger than usual for {CATEGORY_MAP[item.category].label}
                      </Text>
                    </View>
                    <Text style={[styles.itemVal, { color: colors.goldLip }]}>
                      {formatCurrency(item.amount, settings.currencySymbol)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Recurring Charges */}
            {recurring.length > 0 && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Recurring Bills</Text>
                {recurring.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                    style={styles.itemRow}
                  >
                    <Ionicons name="repeat" size={18} color={colors.secondary} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: colors.text }]}>{item.merchant}</Text>
                      <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                        {CATEGORY_MAP[item.category].label} · Monthly
                      </Text>
                    </View>
                    <Text style={[styles.itemVal, { color: colors.text }]}>
                      {formatCurrency(item.amount, settings.currencySymbol)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.md },
  achRow: { gap: spacing.sm },
  achBadge: {
    width: 122,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
  },
  achIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  achTitle: { fontSize: 12, fontWeight: '800', textAlign: 'center' },
  achDesc: { fontSize: 10, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  row: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  halfCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  smallLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  bigVal: { fontSize: 22, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },
  smallSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginBottom: spacing.md,
  },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: spacing.sm },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  dayLabel: { width: 46, fontSize: 12, fontWeight: '700' },
  barTrack: { flex: 1, height: 12, borderRadius: radius.full, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.full },
  dayAmount: { width: 64, textAlign: 'right', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  dot: { width: 12, height: 12, borderRadius: radius.full },
  catLabel: { flex: 1, fontSize: 14, fontWeight: '700' },
  catAmount: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8 },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  itemSub: { fontSize: 12, fontWeight: '600' },
  itemVal: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
