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
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TactileButton } from '../components/TactileButton';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/mockData';
import { radius, spacing } from '../theme/colors';
import { CategoryId, ReceiptUploadStatus, RootStackParamList } from '../types';
import { playSound } from '../utils/sounds';

type Props = NativeStackScreenProps<RootStackParamList, 'AddExpenseModal'>;

const QUICK_MERCHANTS = ['Starbucks', 'Uber', 'Swiggy', 'BigBasket', 'Netflix'];
const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'DEL'];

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

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'active' && permissionBlocked) {
        const perm = await ImagePicker.getCameraPermissionsAsync();
        if (perm.granted) setPermissionBlocked(false);
      }
    });
    return () => sub.remove();
  }, [permissionBlocked]);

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
          { text: 'Save Draft & Leave', onPress: () => navigation.dispatch(e.data.action) },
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

  const handleKey = (key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    playSound('tap', settings.soundEnabled);
    if (key === 'DEL') {
      setAmount((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.' && amount.includes('.')) return;
    if (amount.length >= 8) return;
    setAmount((prev) => (prev === '0' && key !== '.' ? key : prev + key));
  };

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
            if (!perm.canAskAgain) setPermissionBlocked(true);
            Alert.alert('Permission Needed', 'You can still enter all expense details manually without a photo.');
            return;
          }

          setPermissionBlocked(false);
          const result =
            source === 'camera'
              ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
              : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });

          if (!result.canceled && result.assets[0]?.uri) {
            navigation.navigate('ReceiptPreviewModal', {
              uri: result.assets[0].uri,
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
      playSound('error', settings.soundEnabled);
      Alert.alert('Invalid Amount', 'Tap an amount greater than 0 on the keypad.');
      return;
    }
    if (!merchant.trim()) {
      playSound('error', settings.soundEnabled);
      Alert.alert('Missing Merchant', 'Enter or tap a merchant name.');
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
        {/* Hero Amount Display */}
        <View style={styles.amountBox}>
          <Text style={[styles.overline, { color: colors.textSecondary }]}>ENTER AMOUNT</Text>
          <Text style={[styles.amountDisplay, { color: amount ? colors.primary : colors.textMuted }]}>
            {settings.currencySymbol}
            {amount || '0'}
          </Text>
        </View>

        {/* Category Horizontal Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => {
                  playSound('tap', settings.soundEnabled);
                  setCategory(cat.id);
                }}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? `${cat.color}26` : colors.surfaceRecessed,
                    borderColor: active ? cat.color : colors.border,
                  },
                ]}
              >
                <Ionicons name={cat.icon as any} size={14} color={active ? cat.color : colors.textSecondary} />
                <Text style={{ color: active ? colors.text : colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Matiks 3x4 Speed-Duel Keypad */}
        <View style={styles.keypad}>
          {NUMPAD_KEYS.map((key) => (
            <Pressable
              key={key}
              onPress={() => handleKey(key)}
              style={({ pressed }) => [
                styles.keyBtn,
                {
                  backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
                  borderColor: colors.border,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              {key === 'DEL' ? (
                <Ionicons name="backspace-outline" size={22} color={colors.text} />
              ) : (
                <Text style={[styles.keyText, { color: colors.text }]}>{key}</Text>
              )}
            </Pressable>
          ))}
        </View>

        {/* Quick Merchant Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.merchantChips}>
          {QUICK_MERCHANTS.map((m) => (
            <Pressable
              key={m}
              onPress={() => {
                playSound('tap', settings.soundEnabled);
                setMerchant(m);
              }}
              style={[
                styles.mChip,
                {
                  backgroundColor: merchant === m ? colors.secondarySoft : colors.surfaceRecessed,
                  borderColor: merchant === m ? colors.secondary : colors.border,
                },
              ]}
            >
              <Text style={{ color: merchant === m ? colors.text : colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
                {m}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Merchant, Date, Note & Receipt Row */}
        <View style={[styles.metaCard, { backgroundColor: colors.surfaceRecessed, borderColor: colors.border }]}>
          <TextInput
            value={merchant}
            onChangeText={setMerchant}
            placeholder="Merchant (e.g. Starbucks)"
            placeholderTextColor={colors.textMuted}
            style={[styles.metaInput, { color: colors.text, borderBottomColor: colors.border }]}
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note (optional)"
            placeholderTextColor={colors.textMuted}
            style={[styles.metaInput, { color: colors.text, borderBottomColor: colors.border }]}
          />
          <View style={styles.metaBottomRow}>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textMuted}
              style={[styles.dateInput, { color: colors.textSecondary }]}
            />
            <Pressable
              onPress={() => handlePickReceipt('camera')}
              style={[styles.receiptPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Ionicons name="camera" size={15} color={colors.primary} />
              <Text style={[styles.receiptPillText, { color: colors.text }]}>CAMERA</Text>
            </Pressable>
            <Pressable
              onPress={() => handlePickReceipt('gallery')}
              style={[styles.receiptPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Ionicons name="images" size={15} color={colors.secondary} />
              <Text style={[styles.receiptPillText, { color: colors.text }]}>GALLERY</Text>
            </Pressable>
          </View>
        </View>

        {permissionBlocked && (
          <Pressable
            onPress={() => Linking.openSettings()}
            style={[styles.blockedBanner, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
          >
            <Text style={[styles.blockedText, { color: colors.gold }]}>
              Camera/photo permission blocked. Tap to Open Settings.
            </Text>
          </Pressable>
        )}

        {receiptUri && (
          <View style={styles.previewWrap}>
            <Image source={{ uri: receiptUri }} style={styles.previewImg} />
          </View>
        )}

        <TactileButton
          label={existing ? 'Update Expense' : 'Save Expense (+10 XP)'}
          onPress={handleSave}
          variant="secondary"
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  amountBox: { alignItems: 'center', paddingVertical: spacing.md },
  overline: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  amountDisplay: { fontSize: 44, fontWeight: '900', marginTop: 4, fontVariant: ['tabular-nums'] },
  catRow: { gap: spacing.xs + 2, paddingVertical: spacing.sm },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  keyBtn: {
    width: '31.5%',
    height: 50,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  merchantChips: { gap: spacing.xs + 2, marginBottom: spacing.sm + 2 },
  mChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  metaCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  metaInput: {
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '600',
    borderBottomWidth: 1,
  },
  metaBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: 10,
  },
  dateInput: { flex: 1, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  receiptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  receiptPillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  blockedBanner: { marginTop: spacing.sm, padding: spacing.sm, borderRadius: radius.sm, borderWidth: 1 },
  blockedText: { fontSize: 12, fontWeight: '700' },
  previewWrap: { marginTop: spacing.sm },
  previewImg: { width: '100%', height: 140, borderRadius: radius.sm },
});
