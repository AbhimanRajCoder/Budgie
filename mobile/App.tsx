import React, { useCallback, useEffect, useState } from 'react';
import { AppState, AppStateStatus, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as LocalAuthentication from 'expo-local-authentication';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BudgieMascot } from './src/components/BudgieMascot';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { TactileButton } from './src/components/TactileButton';
import { XpToast } from './src/components/XpToast';
import { AppProvider, useApp } from './src/context/AppContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { spacing } from './src/theme/colors';

function AppShell() {
  const { user, settings, colors, logout, gamification } = useApp();
  const [isLocked, setIsLocked] = useState(false);

  const promptUnlock = useCallback(async () => {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Budgie',
      fallbackLabel: 'Use Passcode',
    });
    if (res.success) {
      setIsLocked(false);
    }
  }, []);

  useEffect(() => {
    if (user && settings.biometricLockEnabled) {
      setIsLocked(true);
      promptUnlock();
    } else {
      setIsLocked(false);
    }
  }, [user, settings.biometricLockEnabled, promptUnlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'background' && user && settings.biometricLockEnabled) {
        setIsLocked(true);
      } else if (nextState === 'active' && isLocked && user && settings.biometricLockEnabled) {
        promptUnlock();
      }
    });
    return () => sub.remove();
  }, [user, settings.biometricLockEnabled, isLocked, promptUnlock]);

  if (user && settings.biometricLockEnabled && isLocked) {
    return (
      <SafeAreaView style={[styles.lockSafe, { backgroundColor: colors.background }]}>
        <StatusBar style={settings.themeMode === 'dark' ? 'light' : 'dark'} />
        <View style={styles.lockBox}>
          <BudgieMascot
            size="lg"
            mood="happy"
            accessory={gamification.equippedAccessory}
            message="Budgie is locked to keep your finances private."
          />
          <Text style={[styles.lockTitle, { color: colors.text }]}>Welcome back</Text>
          <TactileButton
            label="Unlock Budgie"
            onPress={promptUnlock}
            style={{ width: '100%', marginTop: spacing.md }}
          />
          <TactileButton
            label="Sign Out"
            variant="ghost"
            onPress={() => {
              setIsLocked(false);
              logout();
            }}
            style={{ width: '100%', marginTop: spacing.sm }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar style={settings.themeMode === 'dark' ? 'light' : 'dark'} />
      <RootNavigator />
      <XpToast />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <AppShell />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  lockSafe: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  lockBox: { alignItems: 'center' },
  lockTitle: { fontSize: 24, fontWeight: '800', marginTop: spacing.sm },
});
