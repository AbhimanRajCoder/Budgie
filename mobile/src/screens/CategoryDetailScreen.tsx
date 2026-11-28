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
import { getCategorySpend } from '../utils/finance';

type Props = NativeStackScreenProps<RootStackParamList, 'CategoryDetail'>;

export function CategoryDetailScreen({ route, navigation }: Props) {
  const { categoryId } = route.params;
  const { expenses, budgets, colors, setCurrentViewedCategory } = useApp();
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

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={categoryExpenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <BudgetProgressBar
              budget={budget}
              spent={spent}
              onPress={() => navigation.navigate('BudgetEditor', { categoryId })}
            />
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
                <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                <Text style={[styles.addText, { color: colors.primary }]}>Add</Text>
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
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  addInline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addText: { fontSize: 14, fontWeight: '700' },
  emptyBox: {
    padding: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14 },
});
