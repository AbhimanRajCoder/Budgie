import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';

export function OfflineBanner() {
  const {
    isOffline,
    pendingQueue,
    syncBannerMessage,
    manualSyncNow,
    activeInAppAlert,
    dismissInAppAlert,
    colors,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View>
      {isOffline && (
        <View style={[styles.banner, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
          <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
          <Text style={[styles.text, { color: colors.text }]} numberOfLines={1}>
            Showing saved data — offline
            {pendingQueue.length > 0 ? ` · ${pendingQueue.length} waiting to sync` : ''}
          </Text>
        </View>
      )}

      {!isOffline && pendingQueue.length > 0 && (
        <Pressable
          onPress={manualSyncNow}
          style={[styles.banner, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
        >
          <Ionicons name="sync-outline" size={16} color={colors.primary} />
          <Text style={[styles.text, { color: colors.text }]}>
            {pendingQueue.length} {pendingQueue.length === 1 ? 'change' : 'changes'} waiting to sync · Tap to sync
          </Text>
        </Pressable>
      )}

      {syncBannerMessage && (
        <View style={[styles.banner, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
          <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
          <Text style={[styles.text, { color: colors.text }]}>{syncBannerMessage}</Text>
        </View>
      )}

      {activeInAppAlert && (
        <Pressable
          onPress={() => {
            const cat = activeInAppAlert.category;
            dismissInAppAlert();
            if (cat) {
              navigation.navigate('CategoryDetail', { categoryId: cat });
            }
          }}
          style={[
            styles.banner,
            {
              backgroundColor:
                activeInAppAlert.type === 'budget_exceeded' ? colors.dangerSoft : colors.warningSoft,
              borderColor:
                activeInAppAlert.type === 'budget_exceeded' ? colors.danger : colors.warning,
            },
          ]}
        >
          <Ionicons
            name="notifications-outline"
            size={16}
            color={activeInAppAlert.type === 'budget_exceeded' ? colors.danger : colors.warning}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.alertTitle, { color: colors.text }]}>{activeInAppAlert.title}</Text>
            <Text style={[styles.alertBody, { color: colors.textSecondary }]}>{activeInAppAlert.body}</Text>
          </View>
          <Pressable onPress={dismissInAppAlert} hitSlop={10} accessibilityLabel="Dismiss alert">
            <Ionicons name="close" size={16} color={colors.textSecondary} />
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  alertBody: {
    fontSize: 12,
    marginTop: 1,
  },
});
