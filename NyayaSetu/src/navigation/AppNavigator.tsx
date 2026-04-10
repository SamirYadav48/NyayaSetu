// src/navigation/AppNavigator.tsx
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { isLoggedIn } from '../services/authService';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import LandingScreen from '../screens/Landingpage';
import LoginPage from '../screens/LoginPage';
import TabNavigator from './TabNavigator'; 
import RegisterScreen from '../screens/RegisterScreen';
import AskBotScreen from '../screens/AskBotScreen';


const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const [loggedIn, setLoggedIn] = useState<boolean>(false);
  const [loading, setLoading]   = useState<boolean>(true);
  

  useEffect(() => {
    isLoggedIn().then((result) => {
      setLoggedIn(result);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={loggedIn ? 'MainApp' : 'Landingpage'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Landingpage" component={LandingScreen} />
        <Stack.Screen name="LoginPage"   component={LoginPage} />
        <Stack.Screen name="MainApp"     component={TabNavigator} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="AskBot" component={AskBotScreen} options={{ headerShown: false }}/>
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }}/>
        
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;