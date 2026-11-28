import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';

export function DailyQuestsCard() {
  const { gamification, colors } = useApp();
  const navigation = useNavigation<any>();
  const quests = gamification.quests;

  const completedCount = quests.filter((q) => q.completed).length;
  const totalXp = quests.reduce((s, q) => s + q.xpReward, 0);
  const earnedXp = quests.filter((q) => q.completed).reduce((s, q) => s + q.xpReward, 0);
  const ratio = totalXp > 0 ? Math.min(earnedXp / totalXp, 1) : 0;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="flash" size={18} color={colors.gold} />
          <Text style={[styles.title, { color: colors.text }]}>Daily Quests</Text>
        </View>
        <Text style={[styles.counter, { color: colors.goldLip }]}>
          {completedCount}/{quests.length} · {earnedXp}/{totalXp} XP
        </Text>
      </View>

      {/* Glossy Gold Progress Track */}
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: colors.gold }]}>
          <View style={styles.gloss} />
        </View>
      </View>

      <View style={styles.list}>
        {quests.map((q) => (
          <View
            key={q.id}
            style={[styles.questRow, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}
          >
            <View
              style={[
                styles.checkBox,
                {
                  backgroundColor: q.completed ? colors.primary : colors.surface,
                  borderColor: q.completed ? colors.primaryLip : colors.borderStrong,
                },
              ]}
            >
              {q.completed && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.questTitle,
                  {
                    color: q.completed ? colors.textSecondary : colors.text,
                    textDecorationLine: q.completed ? 'line-through' : 'none',
                  },
                ]}
              >
                {q.title}
              </Text>
              <Text style={[styles.questSub, { color: colors.goldLip }]}>+{q.xpReward} XP</Text>
            </View>
            {!q.completed && q.actionRoute && (
              <Pressable
                onPress={() => {
                  if (q.actionRoute === 'AddExpenseModal') {
                    navigation.navigate('AddExpenseModal', {});
                  } else {
                    navigation.navigate(q.actionRoute);
                  }
                }}
                style={[styles.goBtn, { backgroundColor: colors.secondary, borderBottomColor: colors.secondaryLip }]}
              >
                <Text style={styles.goText}>GO</Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 16, fontWeight: '800' },
  counter: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: {
    height: 12,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  gloss: {
    height: 4,
    marginHorizontal: 4,
    marginTop: 2,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  list: { gap: spacing.xs + 2 },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    borderWidth: 1.5,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questTitle: { fontSize: 13, fontWeight: '700' },
  questSub: { fontSize: 11, fontWeight: '800' },
  goBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderBottomWidth: 3,
  },
  goText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
});
