import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { OfflineBanner } from '../components/OfflineBanner';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { AppSettings, RootStackParamList } from '../types';

const CURRENCIES: AppSettings['currencySymbol'][] = ['₹', '$', '€', '£'];

export function SettingsScreen() {
  const {
    user,
    logout,
    colors,
    settings,
    updateSettings,
    pendingQueue,
    manualSyncNow,
    forceOfflineSim,
    setForceOfflineSim,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [notifDenied, setNotifDenied] = useState(false);

  const handleToggleAlerts = async (next: boolean) => {
    if (!next) {
      updateSettings({ alertsEnabled: false });
      return;
    }

    Alert.alert(
      'Enable Budget Alerts',
      'Budgie uses notifications to warn you when a category reaches 80% or goes over budget.',
      [
        { text: 'Not Now', style: 'cancel' },
        {
          text: 'Allow',
          onPress: async () => {
            const { status } = await Notifications.requestPermissionsAsync();
            if (status === 'granted') {
              setNotifDenied(false);
              updateSettings({ alertsEnabled: true });
            } else {
              setNotifDenied(true);
              updateSettings({ alertsEnabled: false });
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

        {/* Profile */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.name, { color: colors.text }]}>{user?.name}</Text>
          <Text style={[styles.email, { color: colors.textSecondary }]}>{user?.email}</Text>
        </View>

        {/* Preferences */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PREFERENCES</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.row}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Dark Theme</Text>
            <Switch
              value={settings.themeMode === 'dark'}
              onValueChange={(v) => updateSettings({ themeMode: v ? 'dark' : 'light' })}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <Text style={[styles.rowTitle, { color: colors.text, marginBottom: spacing.sm }]}>Currency</Text>
          <View style={styles.currencyRow}>
            {CURRENCIES.map((sym) => {
              const active = settings.currencySymbol === sym;
              return (
                <Pressable
                  key={sym}
                  onPress={() => updateSettings({ currencySymbol: sym })}
                  style={[
                    styles.currencyChip,
                    {
                      backgroundColor: active ? colors.primary : colors.background,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.text, fontWeight: '700' }}>
                    {sym}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Budgets & Alerts */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>BUDGETS & ALERTS</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable
            onPress={() => navigation.navigate('BudgetEditor', {})}
            style={styles.row}
          >
            <Text style={[styles.rowTitle, { color: colors.text }]}>Edit Monthly Budgets</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Budget Alerts</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Warn at threshold and over-budget
              </Text>
            </View>
            <Switch value={settings.alertsEnabled} onValueChange={handleToggleAlerts} />
          </View>

          {notifDenied && (
            <View style={[styles.deniedBox, { backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.deniedText, { color: colors.text }]}>
                Notifications are blocked. Enable them in system settings to receive budget alerts.
              </Text>
              <Pressable onPress={() => Linking.openSettings()}>
                <Text style={[styles.openSettings, { color: colors.primary }]}>Open Settings</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Sync & Offline QA */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SYNC & OFFLINE</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.row}>
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Pending Sync</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {pendingQueue.length} {pendingQueue.length === 1 ? 'change' : 'changes'} queued
              </Text>
            </View>
            <Pressable
              onPress={manualSyncNow}
              style={[styles.syncBtn, { backgroundColor: colors.primarySoft }]}
            >
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Sync Now</Text>
            </Pressable>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Simulate Offline Mode</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Test offline queue, banners & retries
              </Text>
            </View>
            <Switch value={forceOfflineSim} onValueChange={setForceOfflineSim} />
          </View>
        </View>

        {/* Sign Out */}
        <Pressable
          onPress={logout}
          style={({ pressed }) => [
            styles.logoutBtn,
            { backgroundColor: colors.dangerSoft, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.lg },
  name: { fontSize: 17, fontWeight: '700' },
  email: { fontSize: 13, marginTop: 2 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: spacing.md },
  currencyRow: { flexDirection: 'row', gap: spacing.sm },
  currencyChip: {
    width: 44,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deniedBox: {
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
  },
  deniedText: { fontSize: 12 },
  openSettings: { fontSize: 13, fontWeight: '700', marginTop: 6 },
  syncBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.sm },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 14,
    borderRadius: radius.md,
    marginTop: spacing.lg,
  },
  logoutText: { fontSize: 15, fontWeight: '700' },
});
