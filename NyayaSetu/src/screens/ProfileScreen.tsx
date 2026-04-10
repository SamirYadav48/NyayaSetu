// src/screens/ProfileScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  SafeAreaView, Alert, ActivityIndicator, Switch,
} from 'react-native';
import { getUserProfile, logout } from '../services/authService';
import { useLanguage, translations } from '../context/LanguageContext';

const ProfileScreen = ({ navigation }: any) => {
  const { language, setLanguage } = useLanguage();
  const t = translations[language];
  const [user, setUser]       = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  getUserProfile()
    .then(setUser)
    .catch((err) => {
      console.error('Profile error:', err.message);
      Alert.alert('Profile Error', err.message); // ← shows exact error
    })
    .finally(() => setLoading(false));
}, []);

  const handleLogout = async () => {
    Alert.alert(
      language === 'English' ? 'Log Out' : 'लग आउट',
      language === 'English' ? 'Are you sure?' : 'के तपाईं निश्चित हुनुहुन्छ?',
      [
        { text: language === 'English' ? 'Cancel' : 'रद्द गर्नुहोस्', style: 'cancel' },
        {
          text: t.logout,
          style: 'destructive',
          onPress: async () => {
            await logout();
            navigation.replace('Landingpage');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {language === 'English' ? 'Profile & Settings' : 'प्रोफाइल र सेटिङ'}
        </Text>
      </View>

      {/* Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.full_name ? user.full_name[0].toUpperCase() : '👤'}
          </Text>
        </View>
        <View>
          <Text style={styles.userName}>{user?.full_name || 'User'}</Text>
          <Text style={styles.userContact}>{user?.email || user?.phone}</Text>
          <View style={styles.citizenBadge}>
            <Text style={styles.citizenText}>Citizen</Text>
          </View>
        </View>
      </View>

      {/* Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {language === 'English' ? 'PREFERENCES' : 'प्राथमिकताहरू'}
        </Text>
        <View style={styles.card}>

          {/* Language Toggle */}
          <View style={styles.row}>
            <Text style={styles.rowIcon}>🌐</Text>
            <Text style={styles.rowLabel}>
              {language === 'English' ? 'App Language' : 'एप भाषा'}
            </Text>
            <View style={styles.langToggle}>
              <TouchableOpacity
                onPress={() => setLanguage('English')}
                style={[styles.langBtn, language === 'English' && styles.langBtnActive]}
              >
                <Text style={[styles.langBtnText, language === 'English' && styles.langBtnTextActive]}>
                  EN
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLanguage('Nepali')}
                style={[styles.langBtn, language === 'Nepali' && styles.langBtnActive]}
              >
                <Text style={[styles.langBtnText, language === 'Nepali' && styles.langBtnTextActive]}>
                  NP
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.row}>
            <Text style={styles.rowIcon}>📍</Text>
            <Text style={styles.rowLabel}>
              {language === 'English' ? 'Region Laws' : 'क्षेत्र कानून'}
            </Text>
            <Text style={styles.rowValue}>Bagmati {'>'}</Text>
          </TouchableOpacity>

        </View>
      </View>

      {/* Support */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {language === 'English' ? 'SUPPORT & LEGAL' : 'समर्थन र कानुनी'}
        </Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.row}>
            <Text style={styles.rowIcon}>❓</Text>
            <Text style={styles.rowLabel}>
              {language === 'English' ? 'Help & Support' : 'मद्दत र समर्थन'}
            </Text>
            <Text style={styles.rowValue}>{'>'}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row}>
            <Text style={styles.rowIcon}>🛡️</Text>
            <Text style={styles.rowLabel}>
              {language === 'English' ? 'Privacy Policy' : 'गोपनीयता नीति'}
            </Text>
            <Text style={styles.rowValue}>{'>'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>⇥  {t.logout}</Text>
      </TouchableOpacity>

      <Text style={styles.version}>NyayaSetu v1.0.0</Text>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F1F5F9' },
  header: { padding: 20, backgroundColor: '#F1F5F9' },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', margin: 16,
    borderRadius: 16, padding: 16, gap: 16,
  },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#1D4ED8' },
  userName: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  userContact: { fontSize: 14, color: '#64748B', marginTop: 2 },
  citizenBadge: {
    marginTop: 6, backgroundColor: '#EEF2FF',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, alignSelf: 'flex-start',
  },
  citizenText: { fontSize: 12, fontWeight: '600', color: '#1D4ED8' },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#94A3B8', marginBottom: 8 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 4 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  rowIcon: { fontSize: 20, marginRight: 12 },
  rowLabel: { flex: 1, fontSize: 16, color: '#0F172A' },
  rowValue: { fontSize: 14, color: '#64748B' },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginHorizontal: 14 },
  langToggle: { flexDirection: 'row', gap: 8 },
  langBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB',
  },
  langBtnActive: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  langBtnText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  langBtnTextActive: { color: '#FFFFFF' },
  logoutButton: {
    margin: 16, backgroundColor: '#FFFFFF',
    borderRadius: 16, padding: 18, alignItems: 'center',
  },
  logoutText: { fontSize: 16, fontWeight: '700', color: '#EF4444' },
  version: { textAlign: 'center', color: '#94A3B8', fontSize: 12, marginTop: 8 },
});

export default ProfileScreen;