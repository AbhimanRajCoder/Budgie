import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { XpToast } from './src/components/XpToast';
import { AppProvider, useApp } from './src/context/AppContext';
import { RootNavigator } from './src/navigation/RootNavigator';

function AppShell() {
  const { settings } = useApp();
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
