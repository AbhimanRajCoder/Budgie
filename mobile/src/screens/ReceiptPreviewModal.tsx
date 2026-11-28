import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ReceiptPreviewModal'>;

export function ReceiptPreviewModal({ route, navigation }: Props) {
  const { uri, onConfirm, readOnly } = route.params;
  const { colors } = useApp();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: '#000000' }]} edges={['bottom']}>
      <View style={styles.imageWrap}>
        <Image source={{ uri }} style={styles.image} resizeMode="contain" />
      </View>

      <View style={styles.footer}>
        {readOnly ? (
          <Pressable
            onPress={() => navigation.goBack()}
            style={[styles.btn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.btnText}>Close</Text>
          </Pressable>
        ) : (
          <View style={styles.row}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={[styles.btn, { backgroundColor: '#374151', flex: 1 }]}
            >
              <Text style={styles.btnText}>Retake / Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onConfirm?.(uri);
                navigation.goBack();
              }}
              style={[styles.btn, { backgroundColor: colors.primary, flex: 1 }]}
            >
              <Text style={styles.btnText}>Use Photo</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  imageWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.md },
  image: { width: '100%', height: '100%' },
  footer: { padding: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  btn: {
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
