import React, { useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { playSound } from '../utils/sounds';

interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'gold' | 'danger' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}

export function TactileButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
  icon,
}: Props) {
  const { colors, settings } = useApp();
  const [pressed, setPressed] = useState(false);

  const palette = {
    primary: {
      bg: colors.surface,
      border: colors.secondary, // Matiks lavender 1.5px border CTA
      text: '#FFFFFF',
      borderWidth: 1.5,
    },
    secondary: {
      bg: colors.primary, // Electric lime fill
      border: colors.primary,
      text: '#121212',
      borderWidth: 1,
    },
    gold: {
      bg: colors.goldSoft,
      border: colors.gold,
      text: colors.gold,
      borderWidth: 1.5,
    },
    danger: {
      bg: colors.dangerSoft,
      border: colors.danger,
      text: colors.danger,
      borderWidth: 1.5,
    },
    ghost: {
      bg: colors.surfaceRecessed,
      border: colors.borderStrong,
      text: colors.text,
      borderWidth: 1,
    },
  }[variant];

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    playSound('tap', settings.soundEnabled);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={disabled}
      style={[
        styles.button,
        {
          backgroundColor: pressed ? colors.surfaceElevated : palette.bg,
          borderColor: palette.border,
          borderWidth: palette.borderWidth,
          transform: [{ scale: pressed ? 0.96 : 1 }],
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {icon}
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    minHeight: 48,
  },
  label: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
