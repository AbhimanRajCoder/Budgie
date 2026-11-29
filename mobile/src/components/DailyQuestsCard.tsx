import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { playSound } from '../utils/sounds';

export function DailyQuestsCard() {
  const { gamification, colors, settings } = useApp();
  const navigation = useNavigation<any>();
  const quests = gamification.quests;

  const completedCount = quests.filter((q) => q.completed).length;
  const totalXp = quests.reduce((s, q) => s + q.xpReward, 0);
  const earnedXp = quests.filter((q) => q.completed).reduce((s, q) => s + q.xpReward, 0);
  const ratio = totalXp > 0 ? Math.min(earnedXp / totalXp, 1) : 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="flash" size={16} color={colors.gold} />
          <Text style={[styles.title, { color: colors.text }]}>TODAY&apos;S CHALLENGES</Text>
        </View>
        <Text style={[styles.counter, { color: colors.primary }]}>
          {completedCount}/{quests.length} · {earnedXp}/{totalXp} XP
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceRecessed }]}>
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: colors.success }]} />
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
                  borderColor: q.completed ? colors.primary : colors.borderStrong,
                },
              ]}
            >
              {q.completed && <Ionicons name="checkmark" size={13} color="#121212" />}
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
              <Text style={[styles.questSub, { color: colors.gold }]}>+{q.xpReward} XP</Text>
            </View>
            {!q.completed && q.actionRoute && (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  playSound('tap', settings.soundEnabled);
                  if (q.actionRoute === 'AddExpenseModal') {
                    navigation.navigate('AddExpenseModal', {});
                  } else {
                    navigation.navigate(q.actionRoute);
                  }
                }}
                style={({ pressed }) => [
                  styles.goBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.secondary,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  },
                ]}
              >
                <Text style={[styles.goText, { color: colors.text }]}>GO</Text>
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
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  counter: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: {
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  list: { gap: spacing.xs + 2 },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questTitle: { fontSize: 13, fontWeight: '600' },
  questSub: { fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] },
  goBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1.5,
  },
  goText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
});
