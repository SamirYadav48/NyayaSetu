// src/screens/ForgotPasswordScreen.tsx
import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { AUTH_BASE } from '../config';



type Step = 'email' | 'otp' | 'password';

const ForgotPasswordScreen = ({ navigation }: any) => {
  const { language } = useLanguage();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Refs for OTP boxes so we can auto-focus next box
  const otpRefs = useRef<(TextInput | null)[]>([]);

  const t = {
    English: {
      title1: 'Forgot Password',
      subtitle1: 'Enter your email and we will send you a 6-digit code',
      title2: 'Enter Code',
      subtitle2: `We sent a 6-digit code to`,
      title3: 'New Password',
      subtitle3: 'Enter your new password below',
      email: 'Email Address',
      send: 'Send Code',
      verify: 'Verify Code',
      reset: 'Reset Password',
      back: 'Back to Login',
      resend: 'Resend Code',
      newPassword: 'New Password',
      confirmPassword: 'Confirm Password',
      success: '✅ Password reset successfully!',
      successMsg: 'You can now login with your new password.',
      login: 'Go to Login',
    },
    Nepali: {
      title1: 'पासवर्ड बिर्सनुभयो',
      subtitle1: 'आफ्नो इमेल हाल्नुहोस् र हामी ६-अंकको कोड पठाउनेछौं',
      title2: 'कोड हाल्नुहोस्',
      subtitle2: 'हामीले ६-अंकको कोड पठाएका छौं',
      title3: 'नयाँ पासवर्ड',
      subtitle3: 'तल नयाँ पासवर्ड हाल्नुहोस्',
      email: 'इमेल ठेगाना',
      send: 'कोड पठाउनुहोस्',
      verify: 'कोड प्रमाणित गर्नुहोस्',
      reset: 'पासवर्ड रिसेट गर्नुहोस्',
      back: 'लगिनमा फर्कनुहोस्',
      resend: 'कोड पुनः पठाउनुहोस्',
      newPassword: 'नयाँ पासवर्ड',
      confirmPassword: 'पासवर्ड पुष्टि गर्नुहोस्',
      success: '✅ पासवर्ड सफलतापूर्वक रिसेट भयो!',
      successMsg: 'अब नयाँ पासवर्डले लगिन गर्नुहोस्।',
      login: 'लगिनमा जानुहोस्',
    },
  }[language];

  // ── Step 1: Send OTP ───────────────────────────────
  const handleSendOTP = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }
    if (!email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE}/forgot-password-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert('Error', data.error || 'Something went wrong');
        return;
      }

      setStep('otp');
    } catch (err) {
      Alert.alert('Connection Error', 'Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ─────────────────────────────
  const handleVerifyOTP = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      Alert.alert('Error', 'Please enter the complete 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE}/verify-reset-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otpString }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert('Error', data.error || 'Invalid or expired code');
        return;
      }

      setStep('password');
    } catch (err) {
      Alert.alert('Connection Error', 'Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: Reset Password ─────────────────────────
  const handleResetPassword = async () => {
    if (!newPassword.trim() || !confirmPassword.trim()) {
      Alert.alert('Error', 'Please fill in both password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE}/reset-password-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.join(''),
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert('Error', data.error || 'Could not reset password');
        return;
      }

      Alert.alert(
        '✅ Success!',
        'Your password has been reset. You can now login.',
        [{ text: 'Go to Login', onPress: () => navigation.navigate('LoginPage') }]
      );
    } catch (err) {
      Alert.alert('Connection Error', 'Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── OTP input handler ──────────────────────────────
  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next box when a digit is entered
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    // Go back to previous box on backspace
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // ── Step indicators ────────────────────────────────
  const renderSteps = () => (
    <View style={styles.stepsRow}>
      {['email', 'otp', 'password'].map((s, i) => (
        <View key={s} style={styles.stepItem}>
          <View style={[
            styles.stepDot,
            step === s && styles.stepDotActive,
            (
              (step === 'otp' && i === 0) ||
              (step === 'password' && i <= 1)
            ) && styles.stepDotDone,
          ]}>
            <Text style={[
              styles.stepDotText,
              (step === s || (step === 'otp' && i === 0) || (step === 'password' && i <= 1))
                && styles.stepDotTextActive,
            ]}>
              {(step === 'otp' && i === 0) || (step === 'password' && i <= 1) ? '✓' : i + 1}
            </Text>
          </View>
          {i < 2 && <View style={[
            styles.stepLine,
            (step === 'otp' && i === 0) || (step === 'password' && i <= 1)
              ? styles.stepLineDone : {}
          ]} />}
        </View>
      ))}
    </View>
  );

  // ── Step 1 UI ──────────────────────────────────────
  const renderEmailStep = () => (
    <>
      <Text style={styles.title}>{t.title1}</Text>
      <Text style={styles.subtitle}>{t.subtitle1}</Text>

      <Text style={styles.label}>{t.email}</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="youremail@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!loading}
      />

      <TouchableOpacity
        style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
        onPress={handleSendOTP}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#FFFFFF" />
          : <Text style={styles.primaryButtonText}>{t.send}</Text>
        }
      </TouchableOpacity>
    </>
  );

  // ── Step 2 UI ──────────────────────────────────────
  const renderOTPStep = () => (
    <>
      <Text style={styles.title}>{t.title2}</Text>
      <Text style={styles.subtitle}>{t.subtitle2}</Text>
      <Text style={styles.emailHighlight}>{email}</Text>

      {/* OTP boxes */}
      <View style={styles.otpRow}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            ref={ref => { otpRefs.current[index] = ref; }}
            style={[styles.otpBox, digit ? styles.otpBoxFilled : {}]}
            value={digit}
            onChangeText={value => handleOtpChange(value.replace(/[^0-9]/g, ''), index)}
            onKeyPress={e => handleOtpKeyPress(e, index)}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            editable={!loading}
          />
        ))}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
        onPress={handleVerifyOTP}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#FFFFFF" />
          : <Text style={styles.primaryButtonText}>{t.verify}</Text>
        }
      </TouchableOpacity>

      {/* Resend */}
      <TouchableOpacity
        style={styles.resendButton}
        onPress={handleSendOTP}
        disabled={loading}
      >
        <Text style={styles.resendText}>{t.resend}</Text>
      </TouchableOpacity>
    </>
  );

  // ── Step 3 UI ──────────────────────────────────────
  const renderPasswordStep = () => (
    <>
      <Text style={styles.title}>{t.title3}</Text>
      <Text style={styles.subtitle}>{t.subtitle3}</Text>

      <Text style={styles.label}>{t.newPassword}</Text>
      <View style={styles.passwordRow}>
        <TextInput
          style={styles.passwordInput}
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Min. 8 characters"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          editable={!loading}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>{t.confirmPassword}</Text>
      <View style={styles.passwordRow}>
        <TextInput
          style={styles.passwordInput}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Repeat password"
          secureTextEntry={!showConfirm}
          autoCapitalize="none"
          editable={!loading}
        />
        <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
          <Text style={styles.eyeIcon}>{showConfirm ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>

      {/* Password match indicator */}
      {confirmPassword.length > 0 && (
        <Text style={[
          styles.matchText,
          newPassword === confirmPassword ? styles.matchOk : styles.matchError
        ]}>
          {newPassword === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
        </Text>
      )}

      <TouchableOpacity
        style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
        onPress={handleResetPassword}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#FFFFFF" />
          : <Text style={styles.primaryButtonText}>{t.reset}</Text>
        }
      </TouchableOpacity>
    </>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back button */}
          <TouchableOpacity
            onPress={() => step === 'email' ? navigation.goBack() : setStep(step === 'otp' ? 'email' : 'otp')}
            style={styles.backRow}
          >
            <Text style={styles.backArrow}>←</Text>
            <Text style={styles.backText}>{t.back}</Text>
          </TouchableOpacity>

          {/* Step indicators */}
          {renderSteps()}

          {/* Step content */}
          {step === 'email' && renderEmailStep()}
          {step === 'otp' && renderOTPStep()}
          {step === 'password' && renderPasswordStep()}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flexGrow: 1, padding: 24 },
  backRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  backArrow: { fontSize: 20, color: '#1D4ED8', marginRight: 8 },
  backText: { color: '#1D4ED8', fontWeight: '600', fontSize: 15 },

  // Steps
  stepsRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', marginBottom: 36,
  },
  stepItem: { flexDirection: 'row', alignItems: 'center' },
  stepDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#E2E8F0',
  },
  stepDotActive: { borderColor: '#1D4ED8', backgroundColor: '#EEF2FF' },
  stepDotDone: { borderColor: '#1D4ED8', backgroundColor: '#1D4ED8' },
  stepDotText: { fontSize: 13, fontWeight: '700', color: '#94A3B8' },
  stepDotTextActive: { color: '#1D4ED8' },
  stepLine: { width: 40, height: 2, backgroundColor: '#E2E8F0', marginHorizontal: 4 },
  stepLineDone: { backgroundColor: '#1D4ED8' },

  // Text
  title: { fontSize: 28, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#64748B', marginBottom: 8, lineHeight: 22 },
  emailHighlight: {
    fontSize: 15, fontWeight: '700', color: '#1D4ED8',
    marginBottom: 32,
  },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },

  // Input
  input: {
    borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, padding: 14,
    fontSize: 15, marginBottom: 24,
    backgroundColor: '#F9FAFB',
  },

  // Password input
  passwordRow: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 14,
    backgroundColor: '#F9FAFB', marginBottom: 16,
  },
  passwordInput: { flex: 1, fontSize: 15, paddingVertical: 14 },
  eyeIcon: { fontSize: 20, paddingLeft: 8 },
  matchText: { fontSize: 13, marginBottom: 16, fontWeight: '600' },
  matchOk: { color: '#16A34A' },
  matchError: { color: '#DC2626' },

  // OTP
  otpRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginBottom: 32, marginTop: 16,
  },
  otpBox: {
    width: 48, height: 56, borderRadius: 12,
    borderWidth: 2, borderColor: '#E2E8F0',
    textAlign: 'center', fontSize: 22, fontWeight: '800',
    color: '#0F172A', backgroundColor: '#F9FAFB',
  },
  otpBoxFilled: { borderColor: '#1D4ED8', backgroundColor: '#EEF2FF' },

  // Buttons
  primaryButton: {
    backgroundColor: '#1D4ED8',
    padding: 16, borderRadius: 14,
    alignItems: 'center', marginTop: 8,
  },
  primaryButtonDisabled: { backgroundColor: '#93C5FD' },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  resendButton: { alignItems: 'center', marginTop: 20 },
  resendText: { color: '#1D4ED8', fontWeight: '600', fontSize: 15 },
});

export default ForgotPasswordScreen;