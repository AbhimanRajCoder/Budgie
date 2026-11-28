import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { MascotAccessory, MascotMood } from '../types';

interface Props {
  mood?: MascotMood;
  accessory?: MascotAccessory;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

const MOOD_COPY: Record<MascotMood, string> = {
  happy: 'Looking sharp! Keep logging to grow your streak.',
  celebrating: 'Woohoo! Quest progress & XP unlocked!',
  detective: 'I spotted a few interesting spending clues!',
  shocked: 'Whoa! A budget crossed 100% — let’s rebalance!',
  sleeping: 'Zzz... Log an expense to wake me up!',
};

export function BudgieMascot({ mood = 'happy', accessory = 'none', message, size = 'md' }: Props) {
  const { colors } = useApp();

  const dim = size === 'sm' ? 42 : size === 'lg' ? 68 : 54;
  const bg =
    mood === 'shocked'
      ? colors.danger
      : mood === 'celebrating'
      ? colors.gold
      : mood === 'detective'
      ? colors.secondary
      : mood === 'sleeping'
      ? colors.purple
      : colors.primary;

  const lip =
    mood === 'shocked'
      ? colors.dangerLip
      : mood === 'celebrating'
      ? colors.goldLip
      : mood === 'detective'
      ? colors.secondaryLip
      : mood === 'sleeping'
      ? colors.purpleLip
      : colors.primaryLip;

  const eyeChar =
    mood === 'sleeping' ? '—  —' : mood === 'shocked' ? 'O  O' : mood === 'celebrating' ? '★  ★' : '•  •';

  const accessoryIcon =
    accessory === 'shades'
      ? 'glasses'
      : accessory === 'crown'
      ? 'trophy'
      : accessory === 'detective_cap'
      ? 'search'
      : accessory === 'wizard_hat'
      ? 'sparkles'
      : null;

  const speech = message || MOOD_COPY[mood];

  if (size === 'sm') {
    return (
      <View style={[styles.avatar, { width: dim, height: dim, backgroundColor: bg, borderBottomColor: lip }]}>
        <Text style={[styles.eyes, { fontSize: 11 }]}>{eyeChar}</Text>
        <View style={[styles.beak, { backgroundColor: colors.gold }]} />
        {accessoryIcon && (
          <View style={[styles.accBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name={accessoryIcon as any} size={11} color={colors.text} />
          </View>
        )}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
      ]}
    >
      <View style={[styles.avatar, { width: dim, height: dim, backgroundColor: bg, borderBottomColor: lip }]}>
        <Text style={[styles.eyes, { fontSize: size === 'lg' ? 16 : 13 }]}>{eyeChar}</Text>
        <View style={[styles.beak, { backgroundColor: colors.gold }]} />
        {accessoryIcon && (
          <View style={[styles.accBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name={accessoryIcon as any} size={13} color={colors.text} />
          </View>
        )}
      </View>
      <View style={styles.bubble}>
        <Text style={[styles.name, { color: colors.textSecondary }]}>BUDGIE</Text>
        <Text style={[styles.speech, { color: colors.text }]}>{speech}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginBottom: spacing.md,
  },
  avatar: {
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyes: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1,
  },
  beak: {
    width: 10,
    height: 7,
    borderRadius: 4,
    marginTop: 2,
  },
  accBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    flex: 1,
  },
  name: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  speech: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 19,
  },
});
