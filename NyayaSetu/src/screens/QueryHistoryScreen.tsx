// src/screens/QueryHistoryScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { BOT_BASE } from '../config';



type Query = {
  id: number;
  question: string;
  answer: string;
  law: string;
  date: string;
};

const QueryHistoryScreen = ({ navigation }: any) => {
  const { language } = useLanguage();
  const [queries, setQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  const t = {
    English: {
      title: 'Query History',
      empty: 'No queries yet',
      emptySubtitle: 'Your legal questions will appear here once you ask them',
      askNow: 'Ask a Question →',
      thisMonth: 'THIS MONTH',
      question: 'Question',
      answer: 'Answer',
      law: 'Law',
    },
    Nepali: {
      title: 'क्वेरी इतिहास',
      empty: 'अहिलेसम्म कुनै प्रश्न छैन',
      emptySubtitle: 'तपाईंले प्रश्न सोधेपछि यहाँ देखिनेछ',
      askNow: 'प्रश्न सोध्नुहोस् →',
      thisMonth: 'यो महिना',
      question: 'प्रश्न',
      answer: 'उत्तर',
      law: 'कानून',
    },
  }[language];

  const fetchHistory = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      const response = await fetch(`${BOT_BASE}/history/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (response.ok) {
        setQueries(data.queries);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ← Refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchHistory();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t.title}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1D4ED8" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.title}</Text>
        <Text style={styles.countBadge}>{queries.length}</Text>
      </View>

      {queries.length === 0 ? (
        // ── Empty State ───────────────────────────────
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>{t.empty}</Text>
          <Text style={styles.emptySubtitle}>{t.emptySubtitle}</Text>
          <TouchableOpacity
            style={styles.askButton}
            onPress={() => navigation.navigate('AskBot')}
          >
            <Text style={styles.askButtonText}>{t.askNow}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // ── Query List ────────────────────────────────
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#1D4ED8']}
            />
          }
        >
          <Text style={styles.monthLabel}>{t.thisMonth}</Text>

          {queries.map((query) => (
            <TouchableOpacity
              key={query.id}
              style={styles.queryCard}
              onPress={() => setExpanded(expanded === query.id ? null : query.id)}
            >
              {/* Top row */}
              <View style={styles.queryTop}>
                <View style={styles.lawBadge}>
                  <Text style={styles.lawText}>⚖️ {query.law || 'Legal'}</Text>
                </View>
                <Text style={styles.queryDate}>{query.date}</Text>
              </View>

              {/* Question */}
              <Text style={styles.queryTitle}>{query.question}</Text>

              {/* Expanded answer */}
              {expanded === query.id && (
                <View style={styles.answerSection}>
                  <View style={styles.divider} />
                  <Text style={styles.answerLabel}>⚖️ {t.answer}</Text>
                  <Text style={styles.answerText}>{query.answer}</Text>
                </View>
              )}

              {/* Bottom row */}
              <View style={styles.queryBottom}>
                <Text style={styles.tapHint}>
                  {expanded === query.id ? '▲ Hide answer' : '▼ Show answer'}
                </Text>
              </View>

            </TouchableOpacity>
          ))}

        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AskBot')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20, paddingBottom: 12,
    borderBottomWidth: 1, borderColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 22, fontWeight: '800',
    color: '#0F172A', flex: 1,
  },
  countBadge: {
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF', fontWeight: '700',
    fontSize: 13, paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: 20,
  },
  loadingContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1, alignItems: 'center',
    justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 80,
  },
  emptyIcon: { fontSize: 64, marginBottom: 20 },
  emptyTitle: {
    fontSize: 20, fontWeight: '800',
    color: '#0F172A', marginBottom: 10, textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15, color: '#64748B',
    textAlign: 'center', lineHeight: 22, marginBottom: 28,
  },
  askButton: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 14,
  },
  askButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  container: { padding: 16, paddingBottom: 100 },
  monthLabel: {
    fontSize: 12, fontWeight: '700',
    color: '#94A3B8', marginBottom: 12, letterSpacing: 0.5,
  },
  queryCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16,
    padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#000', shadowOpacity: 0.04,
    shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  queryTop: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 10,
  },
  lawBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  lawText: { fontSize: 12, fontWeight: '600', color: '#1D4ED8' },
  queryDate: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  queryTitle: {
    fontSize: 15, fontWeight: '700',
    color: '#0F172A', lineHeight: 22, marginBottom: 8,
  },
  answerSection: { marginTop: 8 },
  divider: {
    height: 1, backgroundColor: '#F1F5F9', marginBottom: 12,
  },
  answerLabel: {
    fontSize: 12, fontWeight: '700',
    color: '#64748B', marginBottom: 6,
  },
  answerText: {
    fontSize: 14, color: '#1E293B',
    lineHeight: 22, marginBottom: 8,
  },
  queryBottom: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'flex-end', marginTop: 4,
  },
  tapHint: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#1D4ED8', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#1D4ED8', shadowOpacity: 0.4,
    shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  fabText: { color: '#FFFFFF', fontSize: 28, fontWeight: '300' },
});

export default QueryHistoryScreen;
