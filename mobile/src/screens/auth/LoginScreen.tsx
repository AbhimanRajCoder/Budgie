import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { radius, spacing } from '../../theme/colors';
import { AuthStackParamList } from '../../types';
import { playSound } from '../../utils/sounds';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login, colors, settings } = useApp();
  const [email, setEmail] = useState('aarav@budgie.app');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    playSound('tap', settings.soundEnabled);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) {
      playSound('error', settings.soundEnabled);
      setError(res.error || 'Unable to sign in.');
    } else {
      playSound('success', settings.soundEnabled);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.brand}>
          <View style={[styles.logoBox, { backgroundColor: '#141414', borderColor: colors.border }]}>
            <Text style={styles.logoGlyph}>o/o</Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>BUDGIE</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            GAMIFIED PERSONAL FINANCE ARENA
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.text }]}>ENTER ARENA</Text>

          {error && (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          )}

          <Text style={[styles.label, { color: colors.textSecondary }]}>EMAIL</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>PASSWORD</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
          />

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.surface,
                borderColor: colors.secondary,
                transform: [{ scale: pressed ? 0.96 : 1 }],
                opacity: loading ? 0.65 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={[styles.buttonText, { color: colors.text }]}>LOG IN</Text>
            )}
          </Pressable>

          <Pressable onPress={() => navigation.navigate('Signup')} style={styles.linkRow}>
            <Text style={[styles.linkText, { color: colors.textSecondary }]}>
              New to Budgie? <Text style={{ color: colors.primary, fontWeight: '800' }}>Create account</Text>
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  brand: { alignItems: 'center', marginBottom: spacing.xl },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logoGlyph: { color: '#B8FF47', fontSize: 22, fontWeight: '900', letterSpacing: -1 },
  title: { fontSize: 30, fontWeight: '900', letterSpacing: 2 },
  subtitle: { fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginTop: 4 },
  card: {
    padding: spacing.lg + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  heading: { fontSize: 14, fontWeight: '800', letterSpacing: 1.2, marginBottom: spacing.md },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  errorText: { fontSize: 13, fontWeight: '600', flex: 1 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 6, marginTop: spacing.md },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    fontWeight: '600',
  },
  button: {
    marginTop: spacing.xl,
    paddingVertical: 15,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '800', letterSpacing: 1 },
  linkRow: { marginTop: spacing.lg, alignItems: 'center' },
  linkText: { fontSize: 13, fontWeight: '600' },
});
