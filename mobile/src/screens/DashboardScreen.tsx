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
import { BudgetProgressBar } from '../components/BudgetProgressBar';
import { OfflineBanner } from '../components/OfflineBanner';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';
import {
  formatCurrency,
  getAnomalies,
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
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const monthlyTotal = getMonthlyTotal(expenses);
  const forecast = getMonthEndForecast(expenses);
  const anomalies = getAnomalies(expenses);
  const lastExpense = lastViewedExpenseId
    ? expenses.find((e) => e.id === lastViewedExpenseId)
    : undefined;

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
              Hi, {user?.name?.split(' ')[0] || 'there'}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Dashboard</Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('AddExpenseModal', {})}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Add new expense"
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>

        {/* Loading skeleton */}
        {isLoadingData && expenses.length === 0 ? (
          <View style={[styles.skeletonCard, { backgroundColor: colors.skeleton }]} />
        ) : dataError ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
            <Text style={[styles.errorText, { color: colors.danger }]}>{dataError}</Text>
            <Pressable onPress={refreshData} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Monthly Total & Forecast */}
        <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.heroLabel}>Spent this month</Text>
          <Text style={styles.heroAmount}>{formatCurrency(monthlyTotal, settings.currencySymbol)}</Text>
          <View style={styles.forecastPill}>
            <Ionicons name="trending-up-outline" size={15} color="#FFFFFF" />
            <Text style={styles.forecastText}>
              At this pace you&apos;ll spend {formatCurrency(forecast, settings.currencySymbol)} by month end.
            </Text>
          </View>
        </View>

        {/* Draft Resume Banner */}
        {expenseDraft && (expenseDraft.amount || expenseDraft.merchant) && (
          <Pressable
            onPress={() => navigation.navigate('AddExpenseModal', { expenseId: expenseDraft.id })}
            style={[styles.resumeCard, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
          >
            <Ionicons name="create-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeTitle, { color: colors.text }]}>Unfinished expense draft</Text>
              <Text style={[styles.resumeSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {expenseDraft.merchant || 'Draft'} · {expenseDraft.amount ? `${settings.currencySymbol}${expenseDraft.amount}` : 'No amount yet'}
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
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="time-outline" size={20} color={colors.primary} />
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

        {/* Empty state for brand new users */}
        {expenses.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="sparkles-outline" size={32} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No expenses yet</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Tap Add above or ask Budgie to log your first purchase in seconds.
            </Text>
          </View>
        ) : (
          <>
            {/* Unusual Spending Strip */}
            {anomalies.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Unusual Spending</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                  {anomalies.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                      style={[
                        styles.anomalyCard,
                        { backgroundColor: colors.warningSoft, borderColor: colors.warning },
                      ]}
                    >
                      <View style={styles.anomalyTop}>
                        <Ionicons name="warning-outline" size={16} color={colors.warning} />
                        <Text style={[styles.anomalyTag, { color: colors.warning }]}>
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

            {/* Category Budgets */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Monthly Budgets</Text>
                <Pressable onPress={() => navigation.navigate('BudgetEditor', {})}>
                  <Text style={[styles.editLink, { color: colors.primary }]}>Edit</Text>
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
    marginBottom: spacing.lg,
  },
  greeting: { fontSize: 13, fontWeight: '500' },
  headerTitle: { fontSize: 26, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  skeletonCard: { height: 140, borderRadius: radius.lg, marginBottom: spacing.md },
  card: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.md },
  errorText: { fontSize: 14, marginBottom: spacing.sm },
  retryBtn: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.sm },
  retryText: { color: '#FFFFFF', fontWeight: '600' },
  heroCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
  },
  heroLabel: { color: '#DBEAFE', fontSize: 13, fontWeight: '600' },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  forecastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  forecastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600', flex: 1 },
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
  resumeSub: { fontSize: 12, marginTop: 2 },
  section: { marginTop: spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: spacing.sm },
  editLink: { fontSize: 14, fontWeight: '600' },
  strip: { gap: spacing.sm, paddingBottom: spacing.sm },
  anomalyCard: {
    width: 160,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  anomalyTop: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  anomalyTag: { fontSize: 11, fontWeight: '700' },
  anomalyMerchant: { fontSize: 14, fontWeight: '700' },
  anomalyAmount: { fontSize: 16, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  emptyCard: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: spacing.sm },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 4 },
});
