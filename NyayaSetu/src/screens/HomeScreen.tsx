// src/screens/HomeScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useLanguage, translations } from '../context/LanguageContext';
import { getUserProfile } from '../services/authService';''
import { BOT_BASE } from '../config';



const LanguageSelector = () => {
  const { language, setLanguage } = useLanguage();
  return (
    <View style={styles.languageRow}>
      {(['English', 'Nepali'] as const).map(lang => (
        <TouchableOpacity
          key={lang}
          onPress={() => setLanguage(lang)}
          style={[
            styles.languagePill,
            language === lang && styles.languagePillActive,
          ]}
        >
          <Text style={[
            styles.languageText,
            language === lang && styles.languageTextActive,
          ]}>
            {language === lang ? '✓ ' : ''}{lang}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const CitizenHomeScreen = ({ navigation }: any) => {
  const { language } = useLanguage();
  const t = translations[language];
  const [user, setUser] = useState<any>(null);
  const [queries, setQueries] = useState<any[]>([]);

  const fetchQueries = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      const response = await fetch(`${BOT_BASE}/history/`,{
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        // ← only show last 3 queries on home screen
        setQueries(data.queries.slice(0, 3));
      }
    } catch (err) {
      console.error('Failed to fetch queries:', err);
    }
  };

  // ← Refreshes every time user comes back to home screen
  useFocusEffect(
    useCallback(() => {
      getUserProfile().then(setUser).catch(console.error);
      fetchQueries();
    }, [])
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.menuIcon}>☰</Text>
        <Text style={styles.headerTitle}>NyayaSetu</Text>
        <TouchableOpacity
          style={styles.profileIcon}
          onPress={() => navigation.navigate('ProfileTab')}
        >
          <Text>👤</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* Greeting */}
        <Text style={styles.greeting}>
          {language === 'English' ? 'Namaste' : 'नमस्ते'}
          {user ? `, ${user.full_name || user.email}` : '!'} 👋
        </Text>
        <Text style={styles.subGreeting}>{t.subGreeting}</Text>

        {/* Language Selector */}
        <LanguageSelector />

        {/* Action Cards */}
        <View style={styles.cardRow}>
          <TouchableOpacity
            style={styles.typeCard}
            onPress={() => navigation.navigate('AskBot')}
          >
            <View style={styles.iconCircleLight}>
              <Text>⌨️</Text>
            </View>
            <Text style={styles.cardTitle}>{t.typeQuestion}</Text>
            <Text style={styles.cardSubtitle}>{t.typeSubtitle}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.voiceCard}
            onPress={() => navigation.navigate('AskBot')}
          >
            <View style={styles.iconCircleDark}>
              <Text style={{ color: '#FFFFFF' }}>🎤</Text>
            </View>
            <Text style={styles.voiceTitle}>{t.voiceQuery}</Text>
            <Text style={styles.voiceSubtitle}>{t.voiceSubtitle}</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Queries */}
        <View style={styles.recentHeader}>
          <Text style={styles.recentTitle}>{t.recentQueries}</Text>
          {queries.length > 0 && (
            <TouchableOpacity onPress={() => navigation.navigate('History')}>
              <Text style={styles.viewAll}>{t.viewAll}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Empty state or query list */}
        {queries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>
              {language === 'English' ? 'No queries yet' : 'अहिलेसम्म कुनै प्रश्न छैन'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {language === 'English'
                ? 'Ask your first legal question using the cards above'
                : 'माथिका कार्डहरू प्रयोग गरेर आफ्नो पहिलो प्रश्न सोध्नुहोस्'}
            </Text>
            <TouchableOpacity
              style={styles.askButton}
              onPress={() => navigation.navigate('AskBot')}
            >
              <Text style={styles.askButtonText}>
                {language === 'English' ? 'Ask a Question →' : 'प्रश्न सोध्नुहोस् →'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          queries.map((query, i) => (
            <TouchableOpacity
              key={i}
              style={styles.queryCard}
              onPress={() => navigation.navigate('AskBot')}
            >
              <View style={styles.queryIconGreen}>
                <Text>📄</Text>
              </View>
              <View style={{ flex: 1 }}>
                {/* ← changed from query.title to query.question */}
                <Text
                  style={styles.queryTitle}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {query.question}
                </Text>
                <Text style={styles.queryDate}>{query.date}</Text>
              </View>
              {/* ← law badge instead of resolved/pending */}
              <View style={styles.lawBadge}>
                <Text style={styles.lawText}>
                  {query.law || 'Legal'}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    justifyContent: 'space-between',
    borderBottomWidth: 1, borderColor: '#F1F5F9',
  },
  menuIcon: { fontSize: 22 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#1D4ED8' },
  profileIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center',
  },
  container: { padding: 20, paddingBottom: 140 },
  greeting: { fontSize: 28, fontWeight: '800', color: '#0F172A' },
  subGreeting: { fontSize: 16, color: '#64748B', marginTop: 6, lineHeight: 22 },
  languageRow: { flexDirection: 'row', marginTop: 20, gap: 12 },
  languagePill: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 24, borderWidth: 1, borderColor: '#E5E7EB',
  },
  languagePillActive: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  languageText: { fontWeight: '600', color: '#111827' },
  languageTextActive: { color: '#FFFFFF' },
  cardRow: { flexDirection: 'row', marginTop: 24, gap: 16 },
  typeCard: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: 20,
    padding: 16, borderWidth: 1, borderColor: '#EEF2FF',
  },
  voiceCard: { flex: 1, backgroundColor: '#1D4ED8', borderRadius: 20, padding: 16 },
  iconCircleLight: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#EEF2FF',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  iconCircleDark: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  cardSubtitle: { fontSize: 14, color: '#64748B', marginTop: 6 },
  voiceTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  voiceSubtitle: { fontSize: 14, color: '#DBEAFE', marginTop: 6 },
  recentHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 28,
  },
  recentTitle: { fontSize: 18, fontWeight: '800' },
  viewAll: { color: '#2563EB', fontWeight: '700' },
  emptyState: {
    alignItems: 'center', marginTop: 32,
    padding: 24, backgroundColor: '#F8FAFC',
    borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9',
  },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  emptySubtitle: {
    fontSize: 14, color: '#64748B', textAlign: 'center',
    lineHeight: 20, marginBottom: 20,
  },
  askButton: {
    backgroundColor: '#1D4ED8', paddingHorizontal: 24,
    paddingVertical: 12, borderRadius: 12,
  },
  askButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  queryCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 16, padding: 16, marginTop: 14,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  queryIconGreen: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: '#064E3B',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  queryTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  queryDate: { fontSize: 13, color: '#64748B', marginTop: 2 },
  lawBadge: {
    backgroundColor: '#EEF2FF', paddingHorizontal: 10,
    paddingVertical: 6, borderRadius: 20,
  },
  lawText: { color: '#1D4ED8', fontWeight: '700', fontSize: 11 },
});

export default CitizenHomeScreen;
