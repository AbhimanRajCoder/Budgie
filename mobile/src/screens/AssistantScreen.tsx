import React, { useRef } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BudgieMascot } from '../components/BudgieMascot';
import { OfflineBanner } from '../components/OfflineBanner';
import { useApp } from '../context/AppContext';
import { radius, spacing } from '../theme/colors';
import { ChatMessage, RootStackParamList } from '../types';

const SUGGESTIONS = [
  'coffee 120 at Starbucks',
  'uber 340 yesterday',
  'How much did I spend on food this month?',
  'Set food budget 6000',
];

export function AssistantScreen() {
  const {
    chatMessages,
    chatDraft,
    saveChatDraft,
    sendChatMessage,
    isAssistantTyping,
    colors,
    gamification,
    mascotMood,
  } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const handleSend = () => {
    if (!chatDraft.trim()) return;
    sendChatMessage(chatDraft);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.sender === 'user';
    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowRight : styles.msgRowLeft]}>
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: isUser ? colors.userBubble : colors.assistantBubble,
              borderColor: isUser ? colors.secondary : colors.border,
              borderWidth: 1,
              borderLeftWidth: isUser ? 1 : 3,
              borderLeftColor: isUser ? colors.secondary : colors.primary,
            },
          ]}
        >
          <Text
            style={[
              styles.bubbleText,
              { color: isUser ? colors.userBubbleText : colors.assistantBubbleText },
            ]}
          >
            {item.text}
          </Text>

          {item.card && (
            <View
              style={[
                styles.confirmCard,
                { backgroundColor: colors.primarySoft, borderColor: colors.primaryOutline },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.text }]}>{item.card.title}</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                {item.card.subtitle}
              </Text>
              {item.card.actionLabel && (
                <Pressable
                  onPress={() => {
                    if (item.card?.expenseId) {
                      navigation.navigate('ExpenseDetail', { expenseId: item.card.expenseId });
                    } else if (item.card?.category) {
                      navigation.navigate('CategoryDetail', { categoryId: item.card.category });
                    }
                  }}
                  style={styles.cardAction}
                >
                  <Text style={[styles.cardActionText, { color: colors.primaryLip }]}>
                    {item.card.actionLabel.toUpperCase()} →
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {isUser && (
          <View style={styles.statusRow}>
            {item.status === 'failed' ? (
              <Pressable onPress={() => sendChatMessage(item.text, item.id)} style={styles.retryRow}>
                <Ionicons name="alert-circle" size={13} color={colors.danger} />
                <Text style={[styles.statusText, { color: colors.danger }]}>
                  Failed · Tap to retry
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.statusText, { color: colors.textMuted }]}>
                {item.status === 'sending'
                  ? 'Sending…'
                  : item.status === 'sent'
                  ? 'Sent'
                  : 'Delivered'}
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <BudgieMascot size="sm" mood={mascotMood} accessory={gamification.equippedAccessory} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>Ask Budgie</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Gemini AI · Grounded in your live data
          </Text>
        </View>
        <View style={[styles.ragBadge, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <Text style={[styles.ragText, { color: colors.primary }]}>RAG</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={listRef}
          data={chatMessages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isAssistantTyping ? (
              <View style={[styles.msgRow, styles.msgRowLeft]}>
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: colors.assistantBubble,
                      borderColor: colors.border,
                      borderBottomColor: colors.borderStrong,
                      borderWidth: 2,
                      borderBottomWidth: 3,
                    },
                  ]}
                >
                  <Text style={[styles.typingText, { color: colors.textSecondary }]}>
                    Budgie is thinking…
                  </Text>
                </View>
              </View>
            ) : undefined
          }
        />

        {/* Lingot Lime Outlined Suggestion Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.suggestionsRow}
          style={styles.suggestionsScroll}
        >
          {SUGGESTIONS.map((s) => (
            <Pressable
              key={s}
              onPress={() => sendChatMessage(s)}
              style={[
                styles.suggestionChip,
                { backgroundColor: colors.surface, borderColor: colors.primaryOutline },
              ]}
            >
              <Text style={[styles.suggestionText, { color: colors.primaryLip }]}>{s}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Input Bar */}
        <View style={[styles.inputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <TextInput
            value={chatDraft}
            onChangeText={saveChatDraft}
            placeholder='Try "coffee 120 at Starbucks"...'
            placeholderTextColor={colors.textMuted}
            multiline
            style={[
              styles.input,
              { color: colors.text, backgroundColor: colors.surfaceRecessed, borderColor: colors.border },
            ]}
          />
          <Pressable
            onPress={handleSend}
            disabled={!chatDraft.trim()}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor: chatDraft.trim() ? colors.primary : colors.border,
                borderBottomColor: chatDraft.trim() ? colors.primaryLip : colors.borderStrong,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 12, fontWeight: '600' },
  ragBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  ragText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  listContent: { padding: spacing.lg, gap: spacing.md },
  msgRow: { marginBottom: spacing.xs },
  msgRowRight: { alignItems: 'flex-end' },
  msgRowLeft: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 3,
    borderRadius: radius.md,
  },
  bubbleText: { fontSize: 15, fontWeight: '500', lineHeight: 21 },
  typingText: { fontSize: 14, fontStyle: 'italic', fontWeight: '600' },
  confirmCard: {
    marginTop: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    borderWidth: 2,
  },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  cardSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  cardAction: { marginTop: spacing.xs + 2 },
  cardActionText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  statusRow: { marginTop: 4, paddingHorizontal: 4 },
  retryRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  suggestionsScroll: { maxHeight: 44 },
  suggestionsRow: { paddingHorizontal: spacing.md, gap: spacing.xs, alignItems: 'center' },
  suggestionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  suggestionText: { fontSize: 12, fontWeight: '700' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
