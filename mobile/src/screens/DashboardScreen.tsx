import React from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BudgieMascot } from '../components/BudgieMascot';
import { BudgetProgressBar } from '../components/BudgetProgressBar';
import { DailyQuestsCard } from '../components/DailyQuestsCard';
import { OfflineBanner } from '../components/OfflineBanner';
import { TactileButton } from '../components/TactileButton';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';
import {
  formatCurrency,
  getAnomalies,
  getBudgetHealth,
  getCategorySpend,
  getMonthEndForecast,
  getMonthlyTotal,
} from '../utils/finance';
import { playSound } from '../utils/sounds';

export function DashboardScreen() {
  const {
    expenses,
    budgets,
    colors,
    settings,
    isLoadingData,
    dataError,
    refreshData,
    lastViewedExpenseId,
    expenseDraft,
    gamification,
    mascotMood,
  } = useApp();
  const navigation = useNavigation<any>();

  const monthlyTotal = getMonthlyTotal(expenses);
  const forecast = getMonthEndForecast(expenses);
  const anomalies = getAnomalies(expenses);
  const lastExpense = lastViewedExpenseId
    ? expenses.find((e) => e.id === lastViewedExpenseId)
    : undefined;

  const onTrackCount = budgets.filter(
    (b) => getBudgetHealth(getCategorySpend(expenses, b.category), b) === 'on_track',
  ).length;

  // Show top 3 budgets sorted by highest utilization % so Home stays focused
  const topBudgets = [...budgets]
    .sort((a, b) => {
      const pctA = a.limit > 0 ? getCategorySpend(expenses, a.category) / a.limit : 0;
      const pctB = b.limit > 0 ? getCategorySpend(expenses, b.category) / b.limit : 0;
      return pctB - pctA;
    })
    .slice(0, 3);

  const navWithTap = (fn: () => void) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    playSound('tap', settings.soundEnabled);
    fn();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isLoadingData} onRefresh={refreshData} tintColor={colors.primary} />
        }
      >
        {/* Top Matiks Resource Bar */}
        <View style={styles.topRow}>
          <View style={styles.brandMini}>
            <Text style={styles.brandGlyph}>o/o</Text>
          </View>

          <View style={styles.resourceRow}>
            <View style={[styles.resPill, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
              <View style={[styles.resDot, { backgroundColor: colors.success }]}>
                <Text style={styles.resDotText}>{settings.currencySymbol}</Text>
              </View>
              <Text style={[styles.resVal, { color: colors.text }]}>
                {onTrackCount}/{budgets.length}
              </Text>
            </View>

            <View style={[styles.resPill, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
              <View style={[styles.resDot, { backgroundColor: colors.gold }]}>
                <Ionicons name="flame" size={11} color="#121212" />
              </View>
              <Text style={[styles.resVal, { color: colors.text }]}>{gamification.streakDays}</Text>
            </View>

            <View style={[styles.resPill, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
              <View style={[styles.resDot, { backgroundColor: colors.secondary }]}>
                <Ionicons name="flash" size={11} color="#121212" />
              </View>
              <Text style={[styles.resVal, { color: colors.text }]}>{gamification.xp}</Text>
            </View>
          </View>

          <Pressable
            onPress={() => navWithTap(() => navigation.navigate('AddExpenseModal', {}))}
            style={({ pressed }) => [
              styles.quickPlus,
              { backgroundColor: colors.primary, transform: [{ scale: pressed ? 0.92 : 1 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Quick add expense"
          >
            <Ionicons name="add" size={20} color="#121212" />
          </Pressable>
        </View>

        {isLoadingData && expenses.length === 0 ? (
          <View style={[styles.skeletonCard, { backgroundColor: colors.skeleton }]} />
        ) : dataError ? (
          <View style={[styles.errCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.danger }]}>
            <Text style={[styles.errorText, { color: colors.danger }]}>{dataError}</Text>
            <TactileButton label="Retry" onPress={refreshData} variant="secondary" />
          </View>
        ) : null}

        {/* Asymmetric 2-Column Split Hero Bento */}
        <View style={styles.bentoRow}>
          <View style={[styles.bentoLeft, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
            <Text style={[styles.overline, { color: colors.textSecondary }]}>THIS MONTH</Text>
            <Text style={[styles.heroAmount, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(monthlyTotal, settings.currencySymbol)}
            </Text>
            <View style={styles.paceRow}>
              <Ionicons name="trending-up" size={13} color={colors.secondary} />
              <Text style={[styles.paceText, { color: colors.textSecondary }]} numberOfLines={1}>
                Pace: {formatCurrency(forecast, settings.currencySymbol)}
              </Text>
            </View>
          </View>

          <View style={[styles.bentoRight, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
            <BudgieMascot size="sm" mood={mascotMood} accessory={gamification.equippedAccessory} />
            <Text style={[styles.safeRatio, { color: colors.text }]}>
              {onTrackCount}/{budgets.length}
            </Text>
            <Text style={[styles.safeLabel, { color: colors.success }]}>SAFE</Text>
          </View>
        </View>

        {/* 4 Matiks Quick-Action Mode Tiles */}
        <View style={styles.modesGrid}>
          {[
            {
              label: 'LOG',
              icon: 'keypad',
              color: colors.primary,
              onPress: () => navigation.navigate('AddExpenseModal', {}),
            },
            {
              label: 'SCAN',
              icon: 'camera',
              color: '#38BDF8',
              onPress: () => navigation.navigate('AddExpenseModal', {}),
            },
            {
              label: 'ASK',
              icon: 'sparkles',
              color: colors.secondary,
              onPress: () => navigation.navigate('Assistant'),
            },
            {
              label: 'BUDGETS',
              icon: 'shield-checkmark',
              color: colors.gold,
              onPress: () => navigation.navigate('BudgetEditor', {}),
            },
          ].map((tile) => (
            <Pressable
              key={tile.label}
              onPress={() => navWithTap(tile.onPress)}
              style={({ pressed }) => [
                styles.modeTile,
                {
                  backgroundColor: pressed ? colors.surfaceElevated : colors.surfaceRecessed,
                  borderColor: colors.border,
                  transform: [{ scale: pressed ? 0.95 : 1 }],
                },
              ]}
            >
              <View style={[styles.modeIconWrap, { backgroundColor: `${tile.color}1E` }]}>
                <Ionicons name={tile.icon as any} size={20} color={tile.color} />
              </View>
              <Text style={[styles.modeLabel, { color: colors.textSecondary }]}>{tile.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Draft / Continue Compact Strips */}
        {expenseDraft && (expenseDraft.amount || expenseDraft.merchant) && (
          <Pressable
            onPress={() => navWithTap(() => navigation.navigate('AddExpenseModal', { expenseId: expenseDraft.id }))}
            style={[styles.stripCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.primary }]}
          >
            <Ionicons name="create" size={16} color={colors.primary} />
            <Text style={[styles.stripText, { color: colors.text }]} numberOfLines={1}>
              Resume draft: {expenseDraft.merchant || 'Expense'}{' '}
              {expenseDraft.amount ? `(${settings.currencySymbol}${expenseDraft.amount})` : ''}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </Pressable>
        )}

        {lastExpense && (
          <Pressable
            onPress={() => navWithTap(() => navigation.navigate('ExpenseDetail', { expenseId: lastExpense.id }))}
            style={[styles.stripCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}
          >
            <Ionicons name="time" size={16} color={colors.secondary} />
            <Text style={[styles.stripText, { color: colors.text }]} numberOfLines={1}>
              Last viewed: {lastExpense.merchant} · {formatCurrency(lastExpense.amount, settings.currencySymbol)}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        )}

        {/* Daily Challenges */}
        <DailyQuestsCard />

        {expenses.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>READY FOR YOUR FIRST QUEST?</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Tap LOG above to enter your first expense on the keypad (+10 XP).
            </Text>
          </View>
        ) : (
          <>
            {anomalies.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.overline, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
                  UNUSUAL CLUES
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                  {anomalies.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => navWithTap(() => navigation.navigate('ExpenseDetail', { expenseId: item.id }))}
                      style={[styles.anomalyCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.gold }]}
                    >
                      <Text style={[styles.anomalyTag, { color: colors.gold }]}>
                        {CATEGORY_MAP[item.category].label.toUpperCase()}
                      </Text>
                      <Text style={[styles.anomalyMerchant, { color: colors.text }]} numberOfLines={1}>
                        {item.merchant}
                      </Text>
                      <Text style={[styles.anomalyAmount, { color: colors.text }]}>
                        {formatCurrency(item.amount, settings.currencySymbol)}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.overline, { color: colors.textSecondary }]}>TOP BUDGETS</Text>
                <Pressable onPress={() => navWithTap(() => navigation.navigate('BudgetEditor', {}))}>
                  <Text style={[styles.editLink, { color: colors.primary }]}>SEE ALL →</Text>
                </Pressable>
              </View>
              {topBudgets.map((budget) => (
                <BudgetProgressBar
                  key={budget.category}
                  budget={budget}
                  spent={getCategorySpend(expenses, budget.category)}
                  onPress={() => navigation.navigate('CategoryDetail', { categoryId: budget.category })}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  brandMini: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandGlyph: { color: '#B8FF47', fontSize: 12, fontWeight: '900', letterSpacing: -0.5 },
  resourceRow: { flexDirection: 'row', gap: 6, flex: 1 },
  resPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  resDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resDotText: { color: '#121212', fontSize: 10, fontWeight: '900' },
  resVal: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  quickPlus: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonCard: { height: 120, borderRadius: radius.lg, marginBottom: spacing.md },
  errCard: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.md },
  errorText: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  bentoRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  bentoLeft: {
    flex: 2.1,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  bentoRight: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overline: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  heroAmount: {
    fontSize: 32,
    fontWeight: '900',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  paceRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.sm },
  paceText: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  safeRatio: { fontSize: 16, fontWeight: '900', marginTop: 6, fontVariant: ['tabular-nums'] },
  safeLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  modesGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  modeTile: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  stripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: radius.sm,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  stripText: { flex: 1, fontSize: 13, fontWeight: '600' },
  section: { marginTop: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  editLink: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  strip: { gap: spacing.sm, paddingBottom: spacing.xs },
  anomalyCard: {
    width: 150,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  anomalyTag: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8, marginBottom: 4 },
  anomalyMerchant: { fontSize: 14, fontWeight: '700' },
  anomalyAmount: { fontSize: 16, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  emptyCard: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.sm,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  emptySub: { fontSize: 13, fontWeight: '500', textAlign: 'center', marginTop: 6 },
});
