import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  SafeAreaView, StatusBar, ActivityIndicator, Alert,
  ScrollView,
} from 'react-native';
import { signUp } from '../services/authService';
import { useLanguage } from '../context/LanguageContext';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

const PROVINCES = [
  'Koshi', 'Madhesh', 'Bagmati',
  'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim',
];

const RegisterScreen = ({ navigation }: Props) => {
  const { language } = useLanguage();

  const [fullName, setFullName]               = useState('');
  const [emailOrPhone, setEmailOrPhone]       = useState('');
  const [password, setPassword]               = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [province, setProvince]               = useState('Bagmati');
  const [secureText, setSecureText]           = useState(true);
  const [loading, setLoading]                 = useState(false);
  const [showProvinces, setShowProvinces]     = useState(false);

  const t = {
    English: {
      title: 'Create Account',
      subtitle: 'Join NyayaSetu Today',
      fullName: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      emailOrPhone: 'Email or Phone Number',
      emailPlaceholder: 'Enter your email or phone',
      password: 'Password',
      passwordPlaceholder: 'Create a password',
      confirmPassword: 'Confirm Password',
      confirmPlaceholder: 'Confirm your password',
      province: 'Province',
      register: 'Create Account',
      haveAccount: 'Already have an account?',
      login: 'Login',
      back: 'Back',
      langNote: 'App language set to English from your selection',
      errorFill: 'Please fill all fields.',
      errorMatch: 'Passwords do not match.',
      errorLength: 'Password must be at least 8 characters.',
      successTitle: '📧 Check Your Email!',
      successMsg: 'We sent a verification link to your email. Please verify before logging in.',
    },
    Nepali: {
      title: 'खाता बनाउनुहोस्',
      subtitle: 'आज NyayaSetu मा सामेल हुनुहोस्',
      fullName: 'पूरा नाम',
      fullNamePlaceholder: 'आफ्नो पूरा नाम लेख्नुहोस्',
      emailOrPhone: 'इमेल वा फोन नम्बर',
      emailPlaceholder: 'इमेल वा फोन लेख्नुहोस्',
      password: 'पासवर्ड',
      passwordPlaceholder: 'पासवर्ड बनाउनुहोस्',
      confirmPassword: 'पासवर्ड पुष्टि गर्नुहोस्',
      confirmPlaceholder: 'पासवर्ड पुन: लेख्नुहोस्',
      province: 'प्रदेश',
      register: 'खाता बनाउनुहोस्',
      haveAccount: 'पहिले नै खाता छ?',
      login: 'लगिन',
      back: 'फिर्ता',
      langNote: 'एप भाषा नेपालीमा सेट गरिएको छ',
      errorFill: 'सबै फिल्ड भर्नुहोस्।',
      errorMatch: 'पासवर्ड मेल खाएन।',
      errorLength: 'पासवर्ड कम्तीमा ८ अक्षर हुनुपर्छ।',
      successTitle: '📧 इमेल जाँच गर्नुहोस्!',
      successMsg: 'हामीले प्रमाणीकरण लिङ्क पठायौं। लगिन गर्नु अघि इमेल प्रमाणित गर्नुहोस्।',
    },
  }[language];

  const handleRegister = async () => {
    if (!fullName.trim() || !emailOrPhone.trim() || !password.trim()) {
      Alert.alert('Error', t.errorFill);
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', t.errorMatch);
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', t.errorLength);
      return;
    }

    try {
      setLoading(true);
      await signUp({
        emailOrPhone,
        password,
        fullName,
        province,
        preferredLanguage: language,
      });

      
    const isEmail = emailOrPhone.includes('@');

      Alert.alert(
        isEmail ? '📧 Check Your Email!' : '✅ Account Created!',
        isEmail
          ? `We sent a verification link to ${emailOrPhone}. Please verify your email before logging in.`
          : `Your account has been created. Please login.`,
        [
        {
          text: 'OK',
         onPress: () => navigation.replace('LoginPage'),
        },
        ]
      );
    } catch (err: any) {
      Alert.alert('Registration Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Back Button — fixed at top */}
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backBtn}
      >
        <Text style={styles.backText}>← {t.back}</Text>
      </TouchableOpacity>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={true}
      >
        {/* Logo + Title centered */}
        <View style={styles.headerSection}>
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>⚖️</Text>
          </View>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
        </View>

        {/* Full Name */}
        <Text style={styles.label}>{t.fullName}</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder={t.fullNamePlaceholder}
            placeholderTextColor="#9CA3AF"
            value={fullName}
            onChangeText={setFullName}
            style={styles.input}
          />
          <Text style={styles.inputIcon}>👤</Text>
        </View>

        {/* Email or Phone */}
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

        {/* Province Picker */}
        <Text style={styles.label}>{t.province}</Text>
        <TouchableOpacity
          style={styles.inputWrapper}
          onPress={() => setShowProvinces(!showProvinces)}
        >
          <Text style={styles.provinceText}>{province}</Text>
          <Text style={styles.inputIcon}>{showProvinces ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {/* Province Dropdown */}
        {showProvinces && (
          <View style={styles.dropdown}>
            {PROVINCES.map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.dropdownItem,
                  province === p && styles.dropdownItemActive,
                ]}
                onPress={() => {
                  setProvince(p);
                  setShowProvinces(false);
                }}
              >
                <Text style={[
                  styles.dropdownText,
                  province === p && styles.dropdownTextActive,
                ]}>
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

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
            <Text style={styles.inputIcon}>{secureText ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        {/* Confirm Password */}
        <Text style={styles.label}>{t.confirmPassword}</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder={t.confirmPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={secureText}
            style={styles.input}
          />
          <Text style={styles.inputIcon}>🔒</Text>
        </View>

        {/* Language Note */}
        <View style={styles.langNote}>
          <Text style={styles.langNoteText}>🌐 {t.langNote}</Text>
        </View>

        {/* Register Button */}
        <TouchableOpacity
          style={[styles.registerButton, loading && { opacity: 0.7 }]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#FFFFFF" size="small" />
            : <Text style={styles.registerText}>{t.register}</Text>
          }
        </TouchableOpacity>

        {/* Already have account */}
        <View style={styles.loginRow}>
          <Text style={styles.loginHint}>{t.haveAccount} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('LoginPage')}>
            <Text style={styles.loginLink}>{t.login}</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backText: {
    color: '#1D4ED8',
    fontWeight: '600',
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 80,
    flexGrow: 1,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 8,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#E6EEFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoIcon: { fontSize: 32 },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 6,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  input: {
    flex: 1,
    height: 52,
    fontSize: 16,
    color: '#111827',
  },
  provinceText: {
    flex: 1,
    height: 52,
    fontSize: 16,
    color: '#111827',
    lineHeight: 52,
  },
  inputIcon: { fontSize: 18, color: '#9CA3AF' },
  dropdown: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: -14,
    marginBottom: 18,
    overflow: 'hidden',
  },
  dropdownItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownItemActive: { backgroundColor: '#EEF2FF' },
  dropdownText: { fontSize: 16, color: '#111827' },
  dropdownTextActive: { color: '#1D4ED8', fontWeight: '700' },
  langNote: {
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  langNoteText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '600',
  },
  registerButton: {
    backgroundColor: '#1D4ED8',
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  registerText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 20,
  },
  loginHint: { color: '#6B7280', fontSize: 15 },
  loginLink: { color: '#1D4ED8', fontWeight: '700', fontSize: 15 },
});

export default RegisterScreen;
