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
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BudgieMascot } from '../components/BudgieMascot';
import { OfflineBanner } from '../components/OfflineBanner';
import { TactileButton } from '../components/TactileButton';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { AppSettings, MascotAccessory, RootStackParamList } from '../types';
import { playSound, SoundEffectName } from '../utils/sounds';

const SOUND_PREVIEW_LIST: { id: SoundEffectName; label: string }[] = [
  { id: 'tap', label: 'Tap' },
  { id: 'success', label: 'Save' },
  { id: 'xp', label: '+XP' },
  { id: 'levelUp', label: 'Level Up' },
  { id: 'alert', label: 'Alert' },
  { id: 'error', label: 'Error' },
];

const CURRENCIES: AppSettings['currencySymbol'][] = ['₹', '$', '€', '£'];

const ACCESSORIES: { id: MascotAccessory; label: string }[] = [
  { id: 'none', label: 'Classic' },
  { id: 'shades', label: 'Shades' },
  { id: 'detective_cap', label: 'Detective' },
  { id: 'crown', label: 'Crown' },
  { id: 'wizard_hat', label: 'Wizard' },
];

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
    gamification,
    levelInfo,
    equipAccessory,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [notifDenied, setNotifDenied] = useState(false);

  const handleToggleBiometric = async (next: boolean) => {
    if (!next) {
      updateSettings({ biometricLockEnabled: false });
      return;
    }

    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      Alert.alert(
        'Biometrics Unavailable',
        'Set up Face ID or Fingerprint in your device settings to use biometric lock.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ],
      );
      return;
    }

    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Confirm your identity to enable Biometric Lock',
      fallbackLabel: 'Use Passcode',
    });

    if (res.success) {
      updateSettings({ biometricLockEnabled: true });
    } else {
      Alert.alert('Authentication Cancelled', 'Biometric lock was not enabled.');
    }
  };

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

        {/* Matiks Blush Rank Banner with Overlapping Avatar & XP Bar */}
        <View style={[styles.rankBanner, { backgroundColor: colors.blush, borderColor: colors.border }]}>
          <BudgieMascot size="sm" mood="happy" accessory={gamification.equippedAccessory} />
          <View style={styles.rankTextWrap}>
            <Text style={styles.rankOverline}>PLAYER TIER · LV.{levelInfo.level}</Text>
            <Text style={styles.rankTitle}>{levelInfo.title.toUpperCase()}</Text>
            <View style={styles.xpBarTrack}>
              <View style={[styles.xpBarFill, { width: `${levelInfo.progressRatio * 100}%` }]} />
            </View>
            <Text style={styles.rankSub}>
              {user?.name} · {gamification.xp} XP
            </Text>
          </View>
        </View>

        {/* Mascot Accessories */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>BUDGIE ACCESSORIES</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
          ]}
        >
          <View style={styles.currencyRow}>
            {ACCESSORIES.map((acc) => {
              const unlocked = gamification.unlockedAccessories.includes(acc.id);
              const equipped = gamification.equippedAccessory === acc.id;
              return (
                <Pressable
                  key={acc.id}
                  disabled={!unlocked}
                  onPress={() => equipAccessory(acc.id)}
                  style={[
                    styles.accChip,
                    {
                      backgroundColor: equipped ? colors.primarySoft : colors.surfaceRecessed,
                      borderColor: equipped ? colors.primary : colors.border,
                      opacity: unlocked ? 1 : 0.45,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: equipped ? colors.primaryLip : colors.text,
                      fontSize: 12,
                      fontWeight: '800',
                    }}
                  >
                    {unlocked ? acc.label : `🔒 ${acc.label}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Preferences */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PREFERENCES</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Sound Effects (6 Micro-Sounds)</Text>
            <Switch
              value={settings.soundEnabled}
              onValueChange={(v) => updateSettings({ soundEnabled: v })}
            />
          </View>

          {settings.soundEnabled && (
            <View style={[styles.currencyRow, { marginTop: spacing.sm }]}>
              {SOUND_PREVIEW_LIST.map((snd) => (
                <Pressable
                  key={snd.id}
                  onPress={() => playSound(snd.id, true)}
                  style={[styles.accChip, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>
                    ♪ {snd.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Biometric Lock</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Require Face ID or Fingerprint on reopen
              </Text>
            </View>
            <Switch
              value={settings.biometricLockEnabled}
              onValueChange={handleToggleBiometric}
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
                      backgroundColor: active ? colors.primary : colors.surfaceRecessed,
                      borderColor: active ? colors.primaryLip : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.text, fontWeight: '800' }}>
                    {sym}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Budgets & Alerts */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>BUDGETS & ALERTS</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
          ]}
        >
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
            <View style={[styles.deniedBox, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.deniedText, { color: colors.text }]}>
                Notifications are blocked. Enable them in system settings to receive budget alerts.
              </Text>
              <Pressable onPress={() => Linking.openSettings()}>
                <Text style={[styles.openSettings, { color: colors.secondary }]}>Open Settings</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Sync & Offline QA */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SYNC & OFFLINE</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, borderBottomColor: colors.borderStrong },
          ]}
        >
          <View style={styles.row}>
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Pending Sync</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {pendingQueue.length} {pendingQueue.length === 1 ? 'change' : 'changes'} queued
              </Text>
            </View>
            <Pressable
              onPress={manualSyncNow}
              style={[styles.syncBtn, { backgroundColor: colors.secondarySoft, borderColor: colors.secondary }]}
            >
              <Text style={{ color: colors.secondaryLip, fontWeight: '800', fontSize: 12 }}>SYNC NOW</Text>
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
        <TactileButton
          label="Sign Out"
          onPress={logout}
          variant="danger"
          icon={<Ionicons name="log-out-outline" size={18} color="#FFFFFF" />}
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.lg },
  rankBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  rankTextWrap: { flex: 1 },
  rankOverline: { color: '#121212', fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  rankTitle: { color: '#121212', fontSize: 20, fontWeight: '900', letterSpacing: 0.5, marginTop: 2 },
  xpBarTrack: {
    height: 6,
    backgroundColor: 'rgba(18,18,18,0.18)',
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: 6,
    marginBottom: 4,
  },
  xpBarFill: {
    height: '100%',
    backgroundColor: '#121212',
    borderRadius: radius.full,
  },
  rankSub: { color: '#2C2C2C', fontSize: 11, fontWeight: '700' },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
  },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  rowSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  divider: { height: 2, marginVertical: spacing.md },
  currencyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  currencyChip: {
    width: 46,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  deniedBox: {
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
  },
  deniedText: { fontSize: 12, fontWeight: '600' },
  openSettings: { fontSize: 13, fontWeight: '800', marginTop: 6 },
  syncBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 2,
  },
});
