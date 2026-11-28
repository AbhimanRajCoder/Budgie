import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, LinkingOptions, NavigationContainer } from '@react-navigation/native';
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
import { AuthStackParamList, MainTabParamList, RootStackParamList } from '../types';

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
          borderTopWidth: 2,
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
  const { isHydrated, user, colors, settings } = useApp();

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const navTheme = settings.themeMode === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer theme={navTheme} linking={linking}>
      <RootStack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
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
