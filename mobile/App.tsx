import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { HabitDetailScreen } from './src/screens/HabitDetailScreen';
import { HabitFormScreen } from './src/screens/HabitFormScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RemindersScreen } from './src/screens/RemindersScreen';
import { StatsRemindersScreen } from './src/screens/StatsRemindersScreen';
import { TodayScreen, type RootStackParamList } from './src/screens/TodayScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
type MainTabParamList = {
  Today: undefined;
  Habits: undefined;
  AddHabit: undefined;
  StatsReminders: undefined;
  Profile: undefined;
};
const Tab = createBottomTabNavigator<MainTabParamList>();

function ReminderButton({
  navigation,
}: {
  navigation: BottomTabNavigationProp<MainTabParamList>;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Eslatmalarni ochish"
      onPress={() =>
        navigation
          .getParent<NativeStackNavigationProp<RootStackParamList>>()
          ?.navigate('Reminders')
      }
      style={{ paddingHorizontal: 16, paddingVertical: 8 }}
    >
      <Text style={{ color: '#3843FF', fontSize: 20 }}>🔔</Text>
    </TouchableOpacity>
  );
}

function AddHabitTabScreen() {
  return null;
}

function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Today"
      screenOptions={{
        tabBarActiveTintColor: '#3843FF',
        tabBarInactiveTintColor: '#64748B',
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: 64,
          paddingTop: 5,
          paddingBottom: 4,
          borderTopColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTitleStyle: { fontWeight: '700', color: '#0F172A' },
      }}
    >
      <Tab.Screen
        name="Today"
        component={TodayScreen}
        options={({ navigation }) => ({
          title: 'Bugungi reja',
          tabBarLabel: 'Bugun',
          headerRight: () => (
            <ReminderButton navigation={navigation} />
          ),
          tabBarIcon: ({ color }: { color: string }) => (
            <Text style={{ color, fontSize: 17 }}>⌂</Text>
          ),
        })}
      />
      <Tab.Screen
        name="Habits"
        component={HabitsScreen}
        options={({ navigation }) => ({
          title: 'Odatlarim',
          tabBarLabel: 'Odatlar',
          headerRight: () => <ReminderButton navigation={navigation} />,
          tabBarIcon: ({ color }: { color: string }) => (
            <Text style={{ color, fontSize: 17 }}>◈</Text>
          ),
        })}
      />
      <Tab.Screen
        name="AddHabit"
        component={AddHabitTabScreen}
        options={({ navigation }) => ({
          title: 'Yangi odat',
          tabBarLabel: '',
          headerShown: false,
          tabBarButton: () => (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Yangi odat qo‘shish"
              onPress={() =>
                navigation
                  .getParent<NativeStackNavigationProp<RootStackParamList>>()
                  ?.navigate('HabitForm', {})
              }
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: '#3843FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 26, lineHeight: 30 }}>+</Text>
              </View>
            </TouchableOpacity>
          ),
        })}
      />
      <Tab.Screen
        name="StatsReminders"
        component={StatsRemindersScreen}
        options={({ navigation }) => ({
          title: 'Statistika',
          tabBarLabel: 'Statistika',
          headerRight: () => <ReminderButton navigation={navigation} />,
          tabBarIcon: ({ color }: { color: string }) => (
            <Text style={{ color, fontSize: 16 }}>▥</Text>
          ),
        })}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={({ navigation }) => ({
          title: 'Profil',
          tabBarLabel: 'Profil',
          headerRight: () => <ReminderButton navigation={navigation} />,
          tabBarIcon: ({ color }: { color: string }) => (
            <Text style={{ color, fontSize: 16 }}>◉</Text>
          ),
        })}
      />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
        }}
      >
        <ActivityIndicator size="large" color="#3843FF" />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#0F172A',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="HabitDetail"
        component={HabitDetailScreen}
        options={{ title: 'Odat tafsiloti' }}
      />
      <Stack.Screen
        name="HabitForm"
        component={HabitFormScreen}
        options={{ title: 'Odat formasi' }}
      />
      <Stack.Screen
        name="Reminders"
        component={RemindersScreen}
        options={{ title: 'Eslatmalar' }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
