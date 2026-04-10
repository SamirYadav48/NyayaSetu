import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { forgotPassword } from '../services/authService';

const ForgotPasswordScreen = ({ navigation }: any) => {
  const { language } = useLanguage();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const t = {
    English: {
      title: 'Forgot Password',
      subtitle: 'Enter your email and we will send you a reset link',
      email: 'Email Address',
      send: 'Send Reset Link',
      back: 'Back to Login',
      successTitle: '📧 Email Sent!',
      successMsg: 'Check your inbox for the password reset link.',
    },
    Nepali: {
      title: 'पासवर्ड बिर्सनुभयो',
      subtitle: 'आफ्नो इमेल हाल्नुहोस् र हामी रिसेट लिङ्क पठाउनेछौं',
      email: 'इमेल ठेगाना',
      send: 'रिसेट लिङ्क पठाउनुहोस्',
      back: 'लगिनमा फर्कनुहोस्',
      successTitle: '📧 इमेल पठाइयो!',
      successMsg: 'पासवर्ड रिसेट लिङ्कको लागि आफ्नो इमेल जाँच गर्नुहोस्।',
    },
  }[language];

  const handleSend = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }

    try {
      setLoading(true);
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.successContainer}>
          <Text style={styles.successIcon}>📧</Text>
          <Text style={styles.successTitle}>{t.successTitle}</Text>
          <Text style={styles.successMsg}>{t.successMsg}</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.navigate('LoginPage')}
          >
            <Text style={styles.backButtonText}>{t.back}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>

        {/* Back Button */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backRow}
        >
          <Text style={styles.backArrow}>←</Text>
          <Text style={styles.backText}>{t.back}</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.title}>{t.title}</Text>
        <Text style={styles.subtitle}>{t.subtitle}</Text>

        {/* Email Input */}
        <Text style={styles.label}>{t.email}</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="youremail@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        {/* Send Button */}
        <TouchableOpacity
          style={[styles.sendButton, loading && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#FFFFFF" />
            : <Text style={styles.sendButtonText}>{t.send}</Text>
          }
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, padding: 24 },
  backRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  backArrow: { fontSize: 20, color: '#1D4ED8', marginRight: 8 },
  backText: { color: '#1D4ED8', fontWeight: '600', fontSize: 15 },
  title: { fontSize: 28, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#64748B', marginBottom: 32, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  input: {
    borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, padding: 14,
    fontSize: 15, marginBottom: 24,
    backgroundColor: '#F9FAFB',
  },
  sendButton: {
    backgroundColor: '#1D4ED8',
    padding: 16, borderRadius: 14,
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#93C5FD' },
  sendButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  successContainer: {
    flex: 1, alignItems: 'center',
    justifyContent: 'center', padding: 32,
  },
  successIcon: { fontSize: 64, marginBottom: 20 },
  successTitle: {
    fontSize: 24, fontWeight: '800',
    color: '#0F172A', marginBottom: 12,
  },
  successMsg: {
    fontSize: 15, color: '#64748B',
    textAlign: 'center', lineHeight: 22,
    marginBottom: 32,
  },
  backButton: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 14,
  },
  backButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});

export default ForgotPasswordScreen;