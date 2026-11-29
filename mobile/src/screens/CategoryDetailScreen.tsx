import React, { useEffect, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BudgetProgressBar } from '../components/BudgetProgressBar';
import { ExpenseRow } from '../components/ExpenseRow';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';
import { formatCurrency, getCategorySpend } from '../utils/finance';

type Props = NativeStackScreenProps<RootStackParamList, 'CategoryDetail'>;

export function CategoryDetailScreen({ route, navigation }: Props) {
  const { categoryId } = route.params;
  const { expenses, budgets, colors, settings, setCurrentViewedCategory, activeInAppAlert } = useApp();
  const meta = CATEGORY_MAP[categoryId];
  const budget = budgets.find((b) => b.category === categoryId) || {
    category: categoryId,
    limit: 0,
    warningThreshold: 80,
  };

  useEffect(() => {
    setCurrentViewedCategory(categoryId);
    navigation.setOptions({ title: meta.label });
    return () => setCurrentViewedCategory(null);
  }, [categoryId, meta.label, navigation, setCurrentViewedCategory]);

  const categoryExpenses = useMemo(
    () => expenses.filter((e) => e.category === categoryId),
    [expenses, categoryId],
  );
  const spent = getCategorySpend(expenses, categoryId);

  // Build 7-day mini chart data for this category
  const miniChartDays = useMemo(() => {
    const days: { date: string; label: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const dayTotal = categoryExpenses
        .filter((e) => e.date === iso)
        .reduce((s, e) => s + e.amount, 0);
      days.push({
        date: iso,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
        total: dayTotal,
      });
    }
    return days;
  }, [categoryExpenses]);

  const maxDaySpend = Math.max(...miniChartDays.map((d) => d.total), 1);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={categoryExpenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            {activeInAppAlert?.category === categoryId && (
              <View
                style={[
                  styles.inlineHighlight,
                  { backgroundColor: colors.goldSoft, borderColor: colors.gold },
                ]}
              >
                <Ionicons name="notifications" size={16} color={colors.goldLip} />
                <Text style={[styles.inlineHighlightText, { color: colors.text }]}>
                  {activeInAppAlert.title} — {activeInAppAlert.body}
                </Text>
              </View>
            )}

            <BudgetProgressBar
              budget={budget}
              spent={spent}
              onPress={() => navigation.navigate('BudgetEditor', { categoryId })}
            />

            {/* Mini 7-day Spending Chart */}
            <View
              style={[
                styles.chartCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderBottomColor: colors.borderStrong,
                },
              ]}
            >
              <View style={styles.chartHeader}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Last 7 Days</Text>
                <Text style={[styles.chartSub, { color: colors.textSecondary }]}>
                  Peak: {formatCurrency(maxDaySpend === 1 && categoryExpenses.length === 0 ? 0 : maxDaySpend, settings.currencySymbol)}
                </Text>
              </View>
              <View style={styles.barsRow}>
                {miniChartDays.map((day) => {
                  const pct = day.total > 0 ? Math.max((day.total / maxDaySpend) * 100, 12) : 6;
                  return (
                    <View key={day.date} style={styles.barCol}>
                      <View style={[styles.barTrack, { backgroundColor: colors.surfaceRecessed }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: `${pct}%`,
                              backgroundColor: day.total > 0 ? meta.color : colors.border,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barLabel, { color: colors.textSecondary }]}>
                        {day.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.subHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Expenses ({categoryExpenses.length})
              </Text>
              <Pressable
                onPress={() =>
                  navigation.navigate('AddExpenseModal', { prefillCategory: categoryId })
                }
                style={styles.addInline}
              >
                <Ionicons name="add-circle" size={18} color={colors.primary} />
                <Text style={[styles.addText, { color: colors.primary }]}>ADD</Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <ExpenseRow
            expense={item}
            onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
          />
        )}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderBottomColor: colors.borderStrong,
              },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No expenses in {meta.label} yet.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  headerWrap: { marginBottom: spacing.sm },
  inlineHighlight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    borderWidth: 2,
    marginBottom: spacing.sm,
  },
  inlineHighlightText: { fontSize: 12, fontWeight: '700', flex: 1 },
  chartCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginTop: spacing.xs,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  chartTitle: { fontSize: 14, fontWeight: '800' },
  chartSub: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 74,
    gap: 6,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%' },
  barTrack: {
    flex: 1,
    width: '100%',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 10, fontWeight: '700', marginTop: 4 },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  addInline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addText: { fontSize: 13, fontWeight: '800', letterSpacing: 0.4 },
  emptyBox: {
    padding: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14, fontWeight: '600' },
});
