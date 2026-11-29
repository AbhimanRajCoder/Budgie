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

type Props = NativeStackScreenProps<AuthStackParamList, 'Signup'>;

export function SignupScreen({ navigation }: Props) {
  const { signup, colors, settings } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    setError(null);
    setLoading(true);
    playSound('tap', settings.soundEnabled);
    const res = await signup(name, email, password);
    setLoading(false);
    if (!res.ok) {
      playSound('error', settings.soundEnabled);
      setError(res.error || 'Unable to create account.');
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
        <View style={[styles.card, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.text }]}>CREATE PLAYER</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Track every rupee, protect your streak, and level up.
          </Text>

          {error && (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          )}

          <Text style={[styles.label, { color: colors.textSecondary }]}>FULL NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Aarav Sharma"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
          />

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
            placeholder="At least 6 characters"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
          />

          <Pressable
            onPress={handleSignup}
            disabled={loading}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.primary,
                transform: [{ scale: pressed ? 0.96 : 1 }],
                opacity: loading ? 0.65 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#121212" />
            ) : (
              <Text style={styles.buttonText}>START PLAYING</Text>
            )}
          </Pressable>

          <Pressable onPress={() => navigation.goBack()} style={styles.linkRow}>
            <Text style={[styles.linkText, { color: colors.textSecondary }]}>
              Already in the arena? <Text style={{ color: colors.primary, fontWeight: '800' }}>Log in</Text>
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
  card: {
    padding: spacing.lg + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  heading: { fontSize: 15, fontWeight: '900', letterSpacing: 1.2 },
  sub: { fontSize: 13, fontWeight: '500', marginTop: 4, marginBottom: spacing.md },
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
    alignItems: 'center',
  },
  buttonText: { color: '#121212', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  linkRow: { marginTop: spacing.lg, alignItems: 'center' },
  linkText: { fontSize: 13, fontWeight: '600' },
});
