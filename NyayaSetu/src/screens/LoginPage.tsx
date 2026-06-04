// src/screens/LoginPage.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput,
  TouchableOpacity, SafeAreaView, StatusBar,
  ActivityIndicator, Alert,
} from 'react-native';
import { login } from '../services/authService';
import { useLanguage } from '../context/LanguageContext'; // ← add
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

const LoginPage = ({ navigation }: Props) => {
  const { language } = useLanguage(); // ← add
  const [emailOrPhone, setEmailOrPhone] = useState<string>('');
  const [password, setPassword]         = useState<string>('');
  const [secureText, setSecureText]     = useState<boolean>(true);
  const [loading, setLoading]           = useState<boolean>(false);

  // ← add translations
  const t = {
    English: {
      welcome: 'Welcome Back',
      emailOrPhone: 'Email or Phone Number',
      emailPlaceholder: 'Enter your email or phone',
      password: 'Password',
      passwordPlaceholder: 'Enter your password',
      forgot: 'Forgot Password?',
      login: 'Login →',
      or: 'or',
      createAccount: 'Create Account',
      guest: 'Continue as Guest',
      missingFields: 'Please enter your email/phone and password.',
      loginFailed: 'Login Failed',
    },
    Nepali: {
      welcome: 'स्वागत छ',
      emailOrPhone: 'इमेल वा फोन नम्बर',
      emailPlaceholder: 'इमेल वा फोन लेख्नुहोस्',
      password: 'पासवर्ड',
      passwordPlaceholder: 'पासवर्ड लेख्नुहोस्',
      forgot: 'पासवर्ड बिर्सनुभयो?',
      login: 'लगिन →',
      or: 'वा',
      createAccount: 'खाता बनाउनुहोस्',
      guest: 'पाहुनाको रूपमा जारी राख्नुहोस्',
      missingFields: 'इमेल/फोन र पासवर्ड लेख्नुहोस्।',
      loginFailed: 'लगिन असफल',
    },
  }[language];

  const handleLogin = async () => {
  if (!emailOrPhone.trim() || !password.trim()) {
    Alert.alert(t.loginFailed, t.missingFields);
    return;
  }
  try {
    setLoading(true);
    const data = await login({ emailOrPhone, password });
    console.log('Login success:', data.user);
    // UT44: Verify tokens stored in AsyncStorage
    const access = await AsyncStorage.getItem('access_token');
    const refresh = await AsyncStorage.getItem('refresh_token');
    console.log('UT44 - ACCESS TOKEN:', access);
    console.log('UT44 - REFRESH TOKEN:', refresh);

    navigation.replace('MainApp');
  } catch (err: any) {

    // ← handle unverified email
    if (err.email_not_verified) {
      Alert.alert(
        '📧 Email Not Verified',
        'Please verify your email before logging in.',
        [
          {
            text: 'Resend Email',
            onPress: async () => {
              try {
                const { resendVerification } = await import('../services/authService');
                await resendVerification(err.email);
                Alert.alert('✅ Sent!', 'Verification email resent. Check your inbox.');
              } catch {
                Alert.alert('Error', 'Could not resend email.');
              }
            }
          },
          { text: 'OK' }
        ]
      );
    } else {
      Alert.alert(t.loginFailed, err.message);
    }
  } finally {
    setLoading(false);
  }
};

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>

        {/* Logo */}
        <View style={styles.logoWrapper}>
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>⚖️</Text>
          </View>
          <Text style={styles.appName}>NyayaSetu</Text>
          <Text style={styles.tagline}>
            {language === 'English' ? 'Your Bridge to Justice' : 'न्यायको सेतु'}
          </Text>
        </View>

        <Text style={styles.welcome}>{t.welcome}</Text>

        {/* Email*/}
        <Text style={styles.label}>{t.emailOrPhone}</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder={t.emailPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={emailOrPhone}
            onChangeText={setEmailOrPhone}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />
          <Text style={styles.inputIcon}>✉️</Text>
        </View>

        {/* Password */}
        <Text style={styles.label}>{t.password}</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder={t.passwordPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={secureText}
            style={styles.input}
          />
          <TouchableOpacity onPress={() => setSecureText(!secureText)}>
            <Text style={styles.inputIcon}>{secureText ? '👁️' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        {/* Forgot Password */}
          <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgot}>{t.forgot}</Text>
          </TouchableOpacity>

        {/* Login Button */}
        <TouchableOpacity
          style={[styles.loginButton, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#FFFFFF" size="small" />
            : <Text style={styles.loginText}>{t.login}</Text>
          }
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.or}>{t.or}</Text>
          <View style={styles.divider} />
        </View>

        {/* Create Account */}
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.createText}>{t.createAccount}</Text>
        </TouchableOpacity>  
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, paddingHorizontal: 24 },
  logoWrapper: { alignItems: 'center', marginTop: 30, marginBottom: 30 },
  logoBox: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: '#E6EEFF',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  logoIcon: { fontSize: 32 },
  appName: { fontSize: 28, fontWeight: '700', color: '#111827' },
  tagline: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  welcome: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 24 },
  label: { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F9FAFB', borderRadius: 14,
    borderWidth: 1, borderColor: '#E5E7EB',
    paddingHorizontal: 16, marginBottom: 18,
  },
  input: { flex: 1, height: 52, fontSize: 16, color: '#111827' },
  inputIcon: { fontSize: 18, color: '#9CA3AF' },
  forgot: { textAlign: 'right', color: '#2563EB', fontWeight: '600', marginBottom: 24 },
  loginButton: {
    backgroundColor: '#1D4ED8', height: 56, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
    shadowColor: '#1D4ED8', shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  loginText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  divider: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  or: { marginHorizontal: 10, color: '#9CA3AF', fontWeight: '600' },
  createButton: {
    borderWidth: 2, borderColor: '#1D4ED8', height: 56,
    borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 28,
  },
  createText: { color: '#1D4ED8', fontSize: 18, fontWeight: '700' },
  bottomIcons: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginBottom: 24 },
  circleIcon: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center',
  },
  iconText: { fontSize: 20 },
  guest: { textAlign: 'center', fontSize: 16, fontWeight: '600', color: '#6B7280' },
});

export default LoginPage;
