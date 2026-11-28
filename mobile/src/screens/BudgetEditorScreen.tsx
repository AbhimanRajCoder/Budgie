import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { CategoryId, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'BudgetEditor'>;

export function BudgetEditorScreen({ route, navigation }: Props) {
  const { budgets, updateBudget, colors, settings } = useApp();
  const focusCategory = route.params?.categoryId;

  const [limits, setLimits] = useState<Record<CategoryId, string>>(() => {
    const map = {} as Record<CategoryId, string>;
    for (const cat of CATEGORIES) {
      const b = budgets.find((item) => item.category === cat.id);
      map[cat.id] = b ? String(b.limit) : '0';
    }
    return map;
  });

  const [thresholds, setThresholds] = useState<Record<CategoryId, string>>(() => {
    const map = {} as Record<CategoryId, string>;
    for (const cat of CATEGORIES) {
      const b = budgets.find((item) => item.category === cat.id);
      map[cat.id] = b ? String(b.warningThreshold) : '80';
    }
    return map;
  });

  const handleSaveAll = () => {
    for (const cat of CATEGORIES) {
      const limitVal = parseFloat(limits[cat.id]) || 0;
      const warnVal = Math.min(Math.max(parseInt(thresholds[cat.id], 10) || 80, 10), 100);
      updateBudget(cat.id, limitVal, warnVal);
    }
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {CATEGORIES.map((cat) => {
          const isHighlighted = focusCategory === cat.id;
          return (
            <View
              key={cat.id}
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: isHighlighted ? colors.primary : colors.border,
                  borderWidth: isHighlighted ? 2 : 1,
                },
              ]}
            >
              <Text style={[styles.catLabel, { color: colors.text }]}>{cat.label}</Text>
              <View style={styles.inputsRow}>
                <View style={styles.inputCol}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Monthly Limit ({settings.currencySymbol})
                  </Text>
                  <TextInput
                    value={limits[cat.id]}
                    onChangeText={(val) => setLimits((prev) => ({ ...prev, [cat.id]: val }))}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                    ]}
                  />
                </View>

                <View style={styles.inputCol}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Warn at (%)</Text>
                  <TextInput
                    value={thresholds[cat.id]}
                    onChangeText={(val) => setThresholds((prev) => ({ ...prev, [cat.id]: val }))}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                    ]}
                  />
                </View>
              </View>
            </View>
          );
        })}

        <Pressable
          onPress={handleSaveAll}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.primary,
              borderBottomWidth: pressed ? 2 : 4,
              borderBottomColor: colors.primaryLip,
              transform: [{ translateY: pressed ? 2 : 0 }],
            },
          ]}
        >
          <Text style={styles.saveText}>Save Budgets</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  catLabel: { fontSize: 15, fontWeight: '700', marginBottom: spacing.sm },
  inputsRow: { flexDirection: 'row', gap: spacing.md },
  inputCol: { flex: 1 },
  fieldLabel: { fontSize: 12, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
  },
  saveBtn: {
    marginTop: spacing.md,
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
