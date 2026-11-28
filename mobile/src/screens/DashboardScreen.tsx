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

export function DashboardScreen() {
  const {
    user,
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
    levelInfo,
    mascotMood,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const monthlyTotal = getMonthlyTotal(expenses);
  const forecast = getMonthEndForecast(expenses);
  const anomalies = getAnomalies(expenses);
  const lastExpense = lastViewedExpenseId
    ? expenses.find((e) => e.id === lastViewedExpenseId)
    : undefined;

  const onTrackCount = budgets.filter(
    (b) => getBudgetHealth(getCategorySpend(expenses, b.category), b) === 'on_track',
  ).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isLoadingData} onRefresh={refreshData} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>
              Lv.{levelInfo.level} · {levelInfo.title}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Hi, {user?.name?.split(' ')[0] || 'Player'}
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('AddExpenseModal', {})}
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: colors.primary,
                borderBottomColor: colors.primaryLip,
                borderBottomWidth: pressed ? 2 : 4,
                transform: [{ translateY: pressed ? 2 : 0 }],
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Add new expense"
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>ADD</Text>
          </Pressable>
        </View>

        {/* Gamified Streak & XP Strip */}
        <View style={styles.statsStrip}>
          <View style={[styles.statPill, { backgroundColor: colors.orangeSoft, borderColor: colors.orange }]}>
            <Ionicons name="flame" size={16} color={colors.orange} />
            <Text style={[styles.statText, { color: colors.orangeLip }]}>
              {gamification.streakDays}d streak
            </Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
            <Ionicons name="flash" size={16} color={colors.goldLip} />
            <Text style={[styles.statText, { color: colors.goldLip }]}>{gamification.xp} XP</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
            <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
            <Text style={[styles.statText, { color: colors.primaryLip }]}>
              {onTrackCount}/{budgets.length} safe
            </Text>
          </View>
        </View>

        {/* Reactive Budgie Mascot */}
        <BudgieMascot mood={mascotMood} accessory={gamification.equippedAccessory} />

        {/* Loading skeleton */}
        {isLoadingData && expenses.length === 0 ? (
          <View style={[styles.skeletonCard, { backgroundColor: colors.skeleton }]} />
        ) : dataError ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
            <Text style={[styles.errorText, { color: colors.danger }]}>{dataError}</Text>
            <TactileButton label="Retry" onPress={refreshData} variant="secondary" />
          </View>
        ) : null}

        {/* Feather Green 3D Hero Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.primary, borderColor: colors.primaryLip },
          ]}
        >
          <Text style={styles.heroLabel}>SPENT THIS MONTH</Text>
          <Text style={styles.heroAmount}>{formatCurrency(monthlyTotal, settings.currencySymbol)}</Text>
          <View style={styles.forecastPill}>
            <Ionicons name="trending-up" size={16} color="#FFFFFF" />
            <Text style={styles.forecastText}>
              At this pace you&apos;ll spend {formatCurrency(forecast, settings.currencySymbol)} by month end.
            </Text>
          </View>
        </View>

        {/* Daily Quests */}
        <DailyQuestsCard />

        {/* Draft Resume Banner */}
        {expenseDraft && (expenseDraft.amount || expenseDraft.merchant) && (
          <Pressable
            onPress={() => navigation.navigate('AddExpenseModal', { expenseId: expenseDraft.id })}
            style={[
              styles.resumeCard,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primaryOutline,
                borderBottomColor: colors.primary,
              },
            ]}
          >
            <Ionicons name="create" size={20} color={colors.primaryLip} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeTitle, { color: colors.text }]}>Unfinished expense draft</Text>
              <Text style={[styles.resumeSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {expenseDraft.merchant || 'Draft'} ·{' '}
                {expenseDraft.amount ? `${settings.currencySymbol}${expenseDraft.amount}` : 'No amount yet'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.primaryLip} />
          </Pressable>
        )}

        {/* Continue Where You Left Off */}
        {lastExpense && (
          <Pressable
            onPress={() => navigation.navigate('ExpenseDetail', { expenseId: lastExpense.id })}
            style={({ pressed }) => [
              styles.resumeCard,
              {
                backgroundColor: colors.secondarySoft,
                borderColor: colors.secondary,
                borderBottomColor: colors.secondaryLip,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="time" size={20} color={colors.secondaryLip} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeTitle, { color: colors.text }]}>Continue where you left off</Text>
              <Text style={[styles.resumeSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {lastExpense.merchant} · {formatCurrency(lastExpense.amount, settings.currencySymbol)} (
                {CATEGORY_MAP[lastExpense.category].label})
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.secondaryLip} />
          </Pressable>
        )}

        {/* Empty state for brand new users */}
        {expenses.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Ready for your first quest?</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Log your first expense to wake Budgie up and earn +10 XP!
            </Text>
            <TactileButton
              label="Log First Expense (+10 XP)"
              onPress={() => navigation.navigate('AddExpenseModal', {})}
              style={{ marginTop: spacing.md, width: '100%' }}
            />
          </View>
        ) : (
          <>
            {/* Unusual Spending Strip */}
            {anomalies.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Unusual Clues</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                  {anomalies.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                      style={[
                        styles.anomalyCard,
                        {
                          backgroundColor: colors.goldSoft,
                          borderColor: colors.gold,
                          borderBottomColor: colors.goldLip,
                        },
                      ]}
                    >
                      <View style={styles.anomalyTop}>
                        <Ionicons name="warning" size={16} color={colors.goldLip} />
                        <Text style={[styles.anomalyTag, { color: colors.goldLip }]}>
                          {CATEGORY_MAP[item.category].label}
                        </Text>
                      </View>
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

            {/* Budget Health Challenges */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Budget Health Challenge</Text>
                <Pressable onPress={() => navigation.navigate('BudgetEditor', {})}>
                  <Text style={[styles.editLink, { color: colors.secondary }]}>EDIT</Text>
                </Pressable>
              </View>
              {budgets.map((budget) => (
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  greeting: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
  headerTitle: { fontSize: 26, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderBottomWidth: 4,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13, letterSpacing: 0.6 },
  statsStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  statText: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  skeletonCard: { height: 140, borderRadius: radius.lg, marginBottom: spacing.md },
  card: { padding: spacing.md, borderRadius: radius.md, borderWidth: 2, marginBottom: spacing.md },
  errorText: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
  heroCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    marginBottom: spacing.md,
  },
  heroLabel: { color: '#D7FFB8', fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  forecastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  forecastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flex: 1 },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginBottom: spacing.md,
  },
  resumeTitle: { fontSize: 14, fontWeight: '800' },
  resumeSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  section: { marginTop: spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginBottom: spacing.sm },
  editLink: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  strip: { gap: spacing.sm, paddingBottom: spacing.sm },
  anomalyCard: {
    width: 164,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  anomalyTop: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  anomalyTag: { fontSize: 11, fontWeight: '800' },
  anomalyMerchant: { fontSize: 14, fontWeight: '800' },
  anomalyAmount: { fontSize: 16, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  emptyCard: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginTop: spacing.md,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  emptySub: { fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 4 },
});
