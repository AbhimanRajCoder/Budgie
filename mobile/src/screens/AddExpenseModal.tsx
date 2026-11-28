import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { CategoryId, ReceiptUploadStatus, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddExpenseModal'>;

export function AddExpenseModal({ route, navigation }: Props) {
  const { expenseId, prefillCategory } = route.params || {};
  const {
    expenses,
    addOrUpdateExpense,
    expenseDraft,
    saveExpenseDraft,
    colors,
    settings,
  } = useApp();

  const existing = expenseId ? expenses.find((e) => e.id === expenseId) : undefined;
  const savedSuccessfully = useRef(false);

  const [amount, setAmount] = useState(
    existing ? String(existing.amount) : expenseDraft?.amount || '',
  );
  const [category, setCategory] = useState<CategoryId>(
    existing?.category || prefillCategory || expenseDraft?.category || 'food',
  );
  const [merchant, setMerchant] = useState(
    existing?.merchant || expenseDraft?.merchant || '',
  );
  const [date, setDate] = useState(
    existing?.date || expenseDraft?.date || new Date().toISOString().split('T')[0],
  );
  const [note, setNote] = useState(existing?.note || expenseDraft?.note || '');
  const [receiptUri, setReceiptUri] = useState<string | undefined>(
    existing?.receiptUri || expenseDraft?.receiptUri,
  );
  const [receiptStatus, setReceiptStatus] = useState<ReceiptUploadStatus>(
    existing?.receiptStatus || expenseDraft?.receiptStatus || 'none',
  );
  const [permissionBlocked, setPermissionBlocked] = useState(false);

  // Auto-save draft when typing (C1, C3)
  useEffect(() => {
    if (existing || savedSuccessfully.current) return;
    if (amount || merchant || note || receiptUri) {
      saveExpenseDraft({
        id: expenseId,
        amount,
        category,
        merchant,
        date,
        note,
        receiptUri,
        receiptStatus,
      });
    }
  }, [amount, category, merchant, date, note, receiptUri, receiptStatus, existing, expenseId, saveExpenseDraft]);

  // Recheck permission if user returns from Settings (C5)
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'active' && permissionBlocked) {
        const perm = await ImagePicker.getCameraPermissionsAsync();
        if (perm.granted) setPermissionBlocked(false);
      }
    });
    return () => sub.remove();
  }, [permissionBlocked]);

  // Warn before discarding unsaved changes (C2)
  useEffect(() => {
    const hasUnsaved = !savedSuccessfully.current && (amount.trim().length > 0 || merchant.trim().length > 0);
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (!hasUnsaved) return;
      e.preventDefault();
      Alert.alert(
        'Discard changes?',
        'Your draft is auto-saved if you keep it, or you can discard it.',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Save Draft & Leave',
            onPress: () => navigation.dispatch(e.data.action),
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              saveExpenseDraft(null);
              navigation.dispatch(e.data.action);
            },
          },
        ],
      );
    });
    return unsub;
  }, [navigation, amount, merchant, saveExpenseDraft]);

  const handlePickReceipt = (source: 'camera' | 'gallery') => {
    const reason =
      source === 'camera'
        ? 'Budgie needs camera access to snap a photo of your receipt.'
        : 'Budgie needs photo library access so you can attach a saved receipt.';

    Alert.alert('Receipt Photo Access', reason, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue',
        onPress: async () => {
          const perm =
            source === 'camera'
              ? await ImagePicker.requestCameraPermissionsAsync()
              : await ImagePicker.requestMediaLibraryPermissionsAsync();

          if (!perm.granted) {
            if (!perm.canAskAgain) {
              setPermissionBlocked(true);
            }
            Alert.alert(
              'Permission Needed',
              'No problem — you can still enter all expense details manually without a photo.',
            );
            return;
          }

          setPermissionBlocked(false);
          const result =
            source === 'camera'
              ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
              : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });

          if (!result.canceled && result.assets[0]?.uri) {
            const pickedUri = result.assets[0].uri;
            navigation.navigate('ReceiptPreviewModal', {
              uri: pickedUri,
              onConfirm: (confirmedUri) => {
                setReceiptUri(confirmedUri);
                setReceiptStatus('not_uploaded');
              },
            });
          }
        },
      },
    ]);
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an amount greater than 0.');
      return;
    }
    if (!merchant.trim()) {
      Alert.alert('Missing Merchant', 'Please enter a merchant or description.');
      return;
    }

    savedSuccessfully.current = true;
    saveExpenseDraft(null);
    await addOrUpdateExpense(
      {
        amount: parsedAmount,
        category,
        merchant: merchant.trim(),
        date: date.trim() || new Date().toISOString().split('T')[0],
        note: note.trim() || undefined,
        receiptUri,
        receiptStatus,
      },
      existing?.id,
    );
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Amount ({settings.currencySymbol})
        </Text>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          style={[
            styles.amountInput,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Merchant</Text>
        <TextInput
          value={merchant}
          onChangeText={setMerchant}
          placeholder="e.g. Starbucks, Uber, BigBasket"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
        <View style={styles.catGrid}>
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategory(cat.id)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#FFFFFF' : colors.text, fontSize: 12, fontWeight: '600' }}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Date (YYYY-MM-DD)</Text>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="2026-11-28"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Note (optional)</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add a quick note..."
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Receipt (optional)</Text>
        <View style={styles.receiptRow}>
          <Pressable
            onPress={() => handlePickReceipt('camera')}
            style={[styles.receiptBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="camera-outline" size={18} color={colors.primary} />
            <Text style={[styles.receiptBtnText, { color: colors.text }]}>Take Photo</Text>
          </Pressable>
          <Pressable
            onPress={() => handlePickReceipt('gallery')}
            style={[styles.receiptBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="images-outline" size={18} color={colors.primary} />
            <Text style={[styles.receiptBtnText, { color: colors.text }]}>Gallery</Text>
          </Pressable>
        </View>

        {permissionBlocked && (
          <Pressable
            onPress={() => Linking.openSettings()}
            style={[styles.blockedBanner, { backgroundColor: colors.warningSoft }]}
          >
            <Text style={[styles.blockedText, { color: colors.text }]}>
              Camera/photo permission is blocked. Tap here to Open Settings.
            </Text>
          </Pressable>
        )}

        {receiptUri && (
          <View style={styles.previewWrap}>
            <Image source={{ uri: receiptUri }} style={styles.previewImg} />
            <Text style={[styles.receiptStatusText, { color: colors.textSecondary }]}>
              Status: {receiptStatus === 'saved' ? 'Saved' : 'Not uploaded yet'}
            </Text>
          </View>
        )}

        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.primary,
              borderBottomWidth: pressed ? 2 : 4,
              borderBottomColor: colors.primaryLip,
              transform: [{ translateY: pressed ? 2 : 0 }],
            },
          ]}
        >
          <Text style={styles.saveText}>{existing ? 'Update Expense' : 'Save Expense'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { fontSize: 13, fontWeight: '600', marginTop: spacing.md, marginBottom: 6 },
  amountInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 28,
    fontWeight: '800',
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 15,
  },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  catChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  receiptRow: { flexDirection: 'row', gap: spacing.sm },
  receiptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  receiptBtnText: { fontSize: 14, fontWeight: '600' },
  blockedBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
  },
  blockedText: { fontSize: 12, fontWeight: '600' },
  previewWrap: { marginTop: spacing.sm, alignItems: 'center' },
  previewImg: { width: '100%', height: 160, borderRadius: radius.sm },
  receiptStatusText: { fontSize: 12, marginTop: 4 },
  saveBtn: {
    marginTop: spacing.xl,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
