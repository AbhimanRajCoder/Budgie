import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createNavigationContainerRef,
  DarkTheme,
  LinkingOptions,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { AddExpenseModal } from '../screens/AddExpenseModal';
import { AssistantScreen } from '../screens/AssistantScreen';
import { BudgetEditorScreen } from '../screens/BudgetEditorScreen';
import { CategoryDetailScreen } from '../screens/CategoryDetailScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ExpenseDetailScreen } from '../screens/ExpenseDetailScreen';
import { ExpensesScreen } from '../screens/ExpensesScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { ReceiptPreviewModal } from '../screens/ReceiptPreviewModal';
import { SettingsScreen } from '../screens/SettingsScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignupScreen } from '../screens/auth/SignupScreen';
import { AuthStackParamList, CategoryId, MainTabParamList, RootStackParamList } from '../types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['budgie://'],
  config: {
    screens: {
      MainTabs: {
        screens: {
          Dashboard: 'dashboard',
          Expenses: 'expenses',
          Assistant: 'assistant',
          Insights: 'insights',
          Settings: 'settings',
        },
      },
      ExpenseDetail: 'expense/:expenseId',
      CategoryDetail: 'category/:categoryId',
      BudgetEditor: 'budgets',
    },
  },
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

function MainTabNavigator() {
  const { colors } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64,
        },
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
            Dashboard: 'home-outline',
            Expenses: 'list-outline',
            Assistant: 'chatbubble-ellipses-outline',
            Insights: 'analytics-outline',
            Settings: 'settings-outline',
          };
          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Expenses" component={ExpensesScreen} />
      <Tab.Screen name="Assistant" component={AssistantScreen} />
      <Tab.Screen name="Insights" component={InsightsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { isHydrated, user, colors } = useApp();

  useEffect(() => {
    if (!user) return;

    const handleResponse = (response: Notifications.NotificationResponse | null) => {
      const catId = response?.notification.request.content.data?.categoryId as CategoryId | undefined;
      if (catId && navigationRef.isReady()) {
        navigationRef.navigate('CategoryDetail', { categoryId: catId });
      }
    };

    // Cold-start tap handling
    Notifications.getLastNotificationResponseAsync().then(handleResponse).catch(() => {});

    // Background/foreground tap handling
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => sub.remove();
  }, [user]);

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const navTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: colors.background,
      card: colors.tabBar,
      border: colors.border,
      text: colors.text,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} linking={linking}>
      <RootStack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '800', fontSize: 17 },
        }}
      >
        {!user ? (
          <RootStack.Screen
            name="Auth"
            component={AuthNavigator}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <RootStack.Screen
              name="MainTabs"
              component={MainTabNavigator}
              options={{ headerShown: false }}
            />
            <RootStack.Screen
              name="ExpenseDetail"
              component={ExpenseDetailScreen}
              options={{ title: 'Expense Detail' }}
            />
            <RootStack.Screen
              name="CategoryDetail"
              component={CategoryDetailScreen}
              options={{ title: 'Category' }}
            />
            <RootStack.Screen
              name="BudgetEditor"
              component={BudgetEditorScreen}
              options={{ title: 'Edit Budgets' }}
            />
            <RootStack.Screen
              name="AddExpenseModal"
              component={AddExpenseModal}
              options={{ presentation: 'modal', title: 'Expense' }}
            />
            <RootStack.Screen
              name="ReceiptPreviewModal"
              component={ReceiptPreviewModal}
              options={{ presentation: 'modal', title: 'Receipt Preview' }}
            />
          </>
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
