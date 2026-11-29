import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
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
import { CategoryId, ExpenseFilters, RootStackParamList } from '../types';

const PAGE_SIZE = 10;

const DATE_RANGES: { id: ExpenseFilters['dateRange']; label: string }[] = [
  { id: 'all', label: 'All time' },
  { id: 'last_7_days', label: '7 days' },
  { id: 'last_30_days', label: '30 days' },
  { id: 'this_month', label: 'This month' },
];

export function ExpensesScreen() {
  const { expenses, filters, updateFilters, colors, isLoadingData, dataError, refreshData } = useApp();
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

  const paginated = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Expenses</Text>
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
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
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

      {/* Date Range Chips */}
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
      </ScrollView>

      {/* Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        style={styles.chipsScroll}
      >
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
            ALL CATEGORIES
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
              <Text
                style={[styles.chipText, { color: active ? colors.text : colors.textSecondary }]}
              >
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
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={paginated}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={isLoadingData}
          onRefresh={refreshData}
          onEndReached={() => {
            if (visibleCount < filtered.length) {
              setVisibleCount((c) => c + PAGE_SIZE);
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <ExpenseRow
              expense={item}
              onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
            />
          )}
          ListEmptyComponent={
            <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="receipt-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching expenses</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Try clearing filters or add a new expense.
              </Text>
            </View>
          }
          ListFooterComponent={
            visibleCount < filtered.length ? (
              <Text style={[styles.footerMore, { color: colors.textMuted }]}>
                Loading more ({paginated.length} of {filtered.length})…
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
  title: { fontSize: 26, fontWeight: '800' },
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
    height: 46,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600' },
  chipsScroll: { maxHeight: 42, marginBottom: spacing.xs + 2 },
  chipsRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyBox: {
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: spacing.sm },
  emptySub: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  retryBtn: { marginTop: spacing.md, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.sm },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  footerMore: { textAlign: 'center', fontSize: 12, paddingVertical: spacing.md },
});
