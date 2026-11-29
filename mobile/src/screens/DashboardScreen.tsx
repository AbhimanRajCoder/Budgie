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
        {/* Top Matiks Resource Bar */}
        <View style={styles.topRow}>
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
              <Text style={[styles.resVal, { color: colors.text }]}>{gamification.xp} XP</Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              playSound('tap', settings.soundEnabled);
              navigation.navigate('AddExpenseModal', {});
            }}
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.secondary,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Add new expense"
          >
            <Ionicons name="add" size={18} color={colors.primary} />
            <Text style={[styles.addBtnText, { color: colors.text }]}>LOG</Text>
          </Pressable>
        </View>

        {/* Arena Player Subheader */}
        <View style={styles.playerRow}>
          <Text style={[styles.overline, { color: colors.textSecondary }]}>
            LV.{levelInfo.level} · {levelInfo.title.toUpperCase()}
          </Text>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {user?.name?.split(' ')[0] || 'Player'}&apos;s Arena
          </Text>
        </View>

        <BudgieMascot mood={mascotMood} accessory={gamification.equippedAccessory} />

        {isLoadingData && expenses.length === 0 ? (
          <View style={[styles.skeletonCard, { backgroundColor: colors.skeleton }]} />
        ) : dataError ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
            <Text style={[styles.errorText, { color: colors.danger }]}>{dataError}</Text>
            <TactileButton label="Retry" onPress={refreshData} variant="secondary" />
          </View>
        ) : null}

        {/* Matiks Dark Arena Hero Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surfaceRecessed, borderColor: colors.border },
          ]}
        >
          <View style={styles.heroTopRow}>
            <Text style={[styles.overline, { color: colors.textSecondary }]}>SPENT THIS MONTH</Text>
            <View style={[styles.liveBadge, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
              <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.liveText, { color: colors.success }]}>LIVE</Text>
            </View>
          </View>
          <Text style={[styles.heroAmount, { color: colors.primary }]}>
            {formatCurrency(monthlyTotal, settings.currencySymbol)}
          </Text>
          <View style={[styles.forecastPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="trending-up" size={15} color={colors.secondary} />
            <Text style={[styles.forecastText, { color: colors.textSecondary }]}>
              At this pace you&apos;ll spend{' '}
              <Text style={{ color: colors.text, fontWeight: '800' }}>
                {formatCurrency(forecast, settings.currencySymbol)}
              </Text>{' '}
              by month end.
            </Text>
          </View>
        </View>

        {/* Daily Challenges */}
        <DailyQuestsCard />

        {/* Draft Resume Banner */}
        {expenseDraft && (expenseDraft.amount || expenseDraft.merchant) && (
          <Pressable
            onPress={() => navigation.navigate('AddExpenseModal', { expenseId: expenseDraft.id })}
            style={[
              styles.resumeCard,
              { backgroundColor: colors.surface, borderColor: colors.primary },
            ]}
          >
            <Ionicons name="create" size={18} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeTitle, { color: colors.text }]}>Unfinished expense draft</Text>
              <Text style={[styles.resumeSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {expenseDraft.merchant || 'Draft'} ·{' '}
                {expenseDraft.amount ? `${settings.currencySymbol}${expenseDraft.amount}` : 'No amount yet'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Pressable>
        )}

        {/* Continue Where You Left Off */}
        {lastExpense && (
          <Pressable
            onPress={() => navigation.navigate('ExpenseDetail', { expenseId: lastExpense.id })}
            style={({ pressed }) => [
              styles.resumeCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <Ionicons name="time" size={18} color={colors.secondary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeTitle, { color: colors.text }]}>Continue where you left off</Text>
              <Text style={[styles.resumeSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {lastExpense.merchant} · {formatCurrency(lastExpense.amount, settings.currencySymbol)} (
                {CATEGORY_MAP[lastExpense.category].label})
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        )}

        {expenses.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>READY FOR YOUR FIRST QUEST?</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Log your first expense to wake Budgie up and earn +10 XP.
            </Text>
            <TactileButton
              label="Log First Expense (+10 XP)"
              onPress={() => navigation.navigate('AddExpenseModal', {})}
              variant="secondary"
              style={{ marginTop: spacing.md, width: '100%' }}
            />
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
                      onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                      style={[
                        styles.anomalyCard,
                        { backgroundColor: colors.surface, borderColor: colors.gold },
                      ]}
                    >
                      <View style={styles.anomalyTop}>
                        <Ionicons name="warning" size={14} color={colors.gold} />
                        <Text style={[styles.anomalyTag, { color: colors.gold }]}>
                          {CATEGORY_MAP[item.category].label.toUpperCase()}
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

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.overline, { color: colors.textSecondary }]}>BUDGET HEALTH</Text>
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  resourceRow: { flexDirection: 'row', gap: spacing.xs + 2, flexWrap: 'wrap', flex: 1 },
  resPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  resDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resDotText: { color: '#121212', fontSize: 11, fontWeight: '900' },
  resVal: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1.5,
  },
  addBtnText: { fontWeight: '800', fontSize: 12, letterSpacing: 0.8 },
  playerRow: { marginBottom: spacing.md },
  overline: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  headerTitle: { fontSize: 26, fontWeight: '800', marginTop: 2 },
  skeletonCard: { height: 140, borderRadius: radius.lg, marginBottom: spacing.md },
  card: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.md },
  errorText: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
  heroCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  heroAmount: {
    fontSize: 36,
    fontWeight: '800',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  forecastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  forecastText: { fontSize: 12, fontWeight: '600', flex: 1 },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  resumeTitle: { fontSize: 14, fontWeight: '700' },
  resumeSub: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  section: { marginTop: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  editLink: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  strip: { gap: spacing.sm, paddingBottom: spacing.sm },
  anomalyCard: {
    width: 164,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  anomalyTop: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  anomalyTag: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  anomalyMerchant: { fontSize: 14, fontWeight: '700' },
  anomalyAmount: { fontSize: 16, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  emptyCard: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  emptySub: { fontSize: 13, fontWeight: '500', textAlign: 'center', marginTop: 6 },
});
