import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';

export function XpToast() {
  const { xpToast, colors } = useApp();
  const translateY = useRef(new Animated.Value(-24)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (xpToast) {
      translateY.setValue(-24);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [xpToast, translateY, opacity]);

  if (!xpToast) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      <View style={[styles.pill, { backgroundColor: colors.gold, borderBottomColor: colors.goldLip }]}>
        <Ionicons name="sparkles" size={16} color="#3C3C3C" />
        <Text style={styles.text}>
          +{xpToast.amount} XP · {xpToast.label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 4,
  },
  text: {
    color: '#3C3C3C',
    fontSize: 13,
    fontWeight: '800',
  },
});
