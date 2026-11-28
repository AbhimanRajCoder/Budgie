import React, { useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';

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
  const { colors } = useApp();
  const [pressed, setPressed] = useState(false);

  const palette = {
    primary: { bg: colors.primary, lip: colors.primaryLip, text: '#FFFFFF', border: colors.primaryLip },
    secondary: { bg: colors.secondary, lip: colors.secondaryLip, text: '#FFFFFF', border: colors.secondaryLip },
    gold: { bg: colors.gold, lip: colors.goldLip, text: '#3C3C3C', border: colors.goldLip },
    danger: { bg: colors.danger, lip: colors.dangerLip, text: '#FFFFFF', border: colors.dangerLip },
    ghost: { bg: colors.surface, lip: colors.borderStrong, text: colors.secondary, border: colors.border },
  }[variant];

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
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
          backgroundColor: palette.bg,
          borderColor: variant === 'ghost' ? palette.border : palette.lip,
          borderWidth: variant === 'ghost' ? 2 : 0,
          borderBottomWidth: pressed ? 2 : 4,
          borderBottomColor: palette.lip,
          transform: [{ translateY: pressed ? 2 : 0 }],
          opacity: disabled ? 0.55 : 1,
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
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
