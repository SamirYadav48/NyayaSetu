// src/navigation/TabNavigator.tsx
import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import CitizenHomeScreen from '../screens/HomeScreen';
import QueryHistoryScreen from '../screens/QueryHistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { useLanguage, translations } from '../context/LanguageContext';

const Tab = createBottomTabNavigator();

const TabNavigator = () => {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#F1F5F9',
          backgroundColor: '#FFFFFF',
          paddingBottom: 8,
          height: 60,
        },
        tabBarActiveTintColor: '#1D4ED8',
        tabBarInactiveTintColor: '#64748B',
      }}
    >
      <Tab.Screen
        name="Home"
        component={CitizenHomeScreen}
        options={{
          tabBarLabel: t.home,
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="History"
        component={QueryHistoryScreen}
        options={{
          tabBarLabel: t.history,
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>🕘</Text>,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarLabel: t.profile,
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>👤</Text>,
        }}
      />
    </Tab.Navigator>
  );
};

export default TabNavigator;