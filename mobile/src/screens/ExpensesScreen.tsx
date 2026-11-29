import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExpenseRow } from '../components/ExpenseRow';
import { OfflineBanner } from '../components/OfflineBanner';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { CategoryId, Expense, ExpenseFilters, RootStackParamList } from '../types';
import { formatCurrency } from '../utils/finance';

const PAGE_SIZE = 15;

const DATE_RANGES: { id: ExpenseFilters['dateRange']; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'last_7_days', label: '7D' },
  { id: 'last_30_days', label: '30D' },
  { id: 'this_month', label: 'Month' },
];

function formatDayLabel(iso: string): string {
  const today = new Date().toISOString().split('T')[0];
  const yest = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (iso === today) return 'TODAY';
  if (iso === yest) return 'YESTERDAY';
  return iso;
}

export function ExpensesScreen() {
  const { expenses, filters, updateFilters, colors, settings, isLoadingData, dataError, refreshData } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const now = new Date();
    const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    return expenses.filter((item) => {
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      if (filters.dateRange === 'this_month' && !item.date.startsWith(currentYm)) return false;
      if (filters.dateRange === 'last_7_days' || filters.dateRange === 'last_30_days') {
        const diffDays = (now.getTime() - new Date(item.date).getTime()) / (1000 * 60 * 60 * 24);
        const maxDays = filters.dateRange === 'last_7_days' ? 7 : 30;
        if (diffDays > maxDays) return false;
      }
      if (q) {
        const hay = `${item.merchant} ${item.note || ''} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, filters]);

  const sections = useMemo(() => {
    const slice = filtered.slice(0, visibleCount);
    const map: Record<string, Expense[]> = {};
    for (const item of slice) {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    }
    return Object.entries(map)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, items]) => ({
        date,
        title: formatDayLabel(date),
        total: items.reduce((s, e) => s + e.amount, 0),
        data: items,
      }));
  }, [filtered, visibleCount]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <View style={styles.header}>
        <View>
          <Text style={[styles.overline, { color: colors.textSecondary }]}>ACTIVITY FEED</Text>
          <Text style={[styles.title, { color: colors.text }]}>Expenses</Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate('AddExpenseModal', {})}
          style={[styles.addBtn, { backgroundColor: colors.surface, borderColor: colors.secondary }]}
          accessibilityRole="button"
          accessibilityLabel="Add expense"
        >
          <Ionicons name="add" size={20} color={colors.primary} />
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={filters.query}
            onChangeText={(q) => updateFilters({ query: q })}
            placeholder="Search merchant or note..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {filters.query.length > 0 && (
            <Pressable onPress={() => updateFilters({ query: '' })} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Date Range + Category Filter Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        style={styles.chipsScroll}
      >
        {DATE_RANGES.map((dr) => {
          const active = filters.dateRange === dr.id;
          return (
            <Pressable
              key={dr.id}
              onPress={() => updateFilters({ dateRange: dr.id })}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.surface : colors.surfaceRecessed,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? colors.primary : colors.textSecondary }]}>
                {dr.label.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}

        <View style={[styles.vDivider, { backgroundColor: colors.border }]} />

        <Pressable
          onPress={() => updateFilters({ category: 'all' })}
          style={[
            styles.chip,
            {
              backgroundColor: filters.category === 'all' ? colors.secondarySoft : colors.surfaceRecessed,
              borderColor: filters.category === 'all' ? colors.secondary : colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: filters.category === 'all' ? colors.text : colors.textSecondary },
            ]}
          >
            ALL
          </Text>
        </Pressable>

        {CATEGORIES.map((cat) => {
          const active = filters.category === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => updateFilters({ category: active ? 'all' : (cat.id as CategoryId) })}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.secondarySoft : colors.surfaceRecessed,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? colors.text : colors.textSecondary }]}>
                {cat.label.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoadingData && expenses.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : dataError ? (
        <View style={styles.center}>
          <Text style={[styles.emptyTitle, { color: colors.danger }]}>{dataError}</Text>
          <Pressable onPress={refreshData} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.listContent}
          refreshing={isLoadingData}
          onRefresh={refreshData}
          onEndReached={() => {
            if (visibleCount < filtered.length) {
              setVisibleCount((c) => c + PAGE_SIZE);
            }
          }}
          onEndReachedThreshold={0.4}
          renderSectionHeader={({ section }) => (
            <View style={styles.secHeader}>
              <Text style={[styles.secTitle, { color: colors.textSecondary }]}>{section.title}</Text>
              <Text style={[styles.secTotal, { color: colors.text }]}>
                {formatCurrency(section.total, settings.currencySymbol)}
              </Text>
            </View>
          )}
          renderItem={({ item, index, section }) => {
            const isFirst = index === 0;
            const isLast = index === section.data.length - 1;
            return (
              <View
                style={[
                  styles.groupedBox,
                  {
                    backgroundColor: colors.surfaceRecessed,
                    borderColor: colors.border,
                    borderTopWidth: isFirst ? 1 : 0,
                    borderBottomWidth: isLast ? 1 : 0,
                    borderTopLeftRadius: isFirst ? radius.md : 0,
                    borderTopRightRadius: isFirst ? radius.md : 0,
                    borderBottomLeftRadius: isLast ? radius.md : 0,
                    borderBottomRightRadius: isLast ? radius.md : 0,
                    marginBottom: isLast ? spacing.md : 0,
                  },
                ]}
              >
                <ExpenseRow
                  grouped
                  isLast={isLast}
                  expense={item}
                  onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.emptyBox, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
              <Ionicons name="receipt-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching expenses</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Try clearing filters or tap + to log an expense.
              </Text>
            </View>
          }
          ListFooterComponent={
            visibleCount < filtered.length ? (
              <Text style={[styles.footerMore, { color: colors.textMuted }]}>
                Loading more ({Math.min(visibleCount, filtered.length)} of {filtered.length})…
              </Text>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  overline: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 26, fontWeight: '900' },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: { paddingHorizontal: spacing.lg, marginBottom: spacing.sm + 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600' },
  chipsScroll: { maxHeight: 42, marginBottom: spacing.sm },
  chipsRow: { paddingHorizontal: spacing.lg, gap: spacing.xs + 2, alignItems: 'center' },
  vDivider: { width: 1, height: 18, marginHorizontal: 4 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  secHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs + 2,
    paddingHorizontal: 2,
  },
  secTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  secTotal: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  groupedBox: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyBox: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: spacing.sm },
  emptySub: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  retryBtn: { marginTop: spacing.md, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.sm },
  retryText: { color: '#121212', fontWeight: '800' },
  footerMore: { textAlign: 'center', fontSize: 12, paddingVertical: spacing.md },
});
