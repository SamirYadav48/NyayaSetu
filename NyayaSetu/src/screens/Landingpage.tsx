// src/screens/Landingpage.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useLanguage } from '../context/LanguageContext'; 

const LandingScreen = ({ navigation }: any) => {
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const { setLanguage } = useLanguage(); // ← add this

  const handleContinue = () => {
    setLanguage(selectedLanguage as 'English' | 'Nepali'); 
    navigation.navigate('LoginPage');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      
      {/* Logo Section */}
      <View style={styles.logoContainer}>
        <View style={styles.logoBox}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>⚖️</Text>
          </View>
        </View>
        <Text style={styles.title}>NyayaSetu</Text>
        <Text style={styles.subtitle}>Justice for Everyone</Text>
      </View>

      {/* Language Selection Section */}
      <View style={styles.languageSection}>
        <Text style={styles.languageTitle}>SELECT LANGUAGE</Text>
        
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={[
              styles.languageButton,
              selectedLanguage === 'Nepali' && styles.languageButtonActive,
            ]}
            onPress={() => setSelectedLanguage('Nepali')}>
            <Text style={[
              styles.languageButtonText,
              selectedLanguage === 'Nepali' && styles.languageButtonTextActive,
            ]}>
              Nepali
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.languageButton,
              selectedLanguage === 'English' && styles.languageButtonActive,
            ]}
            onPress={() => setSelectedLanguage('English')}>
            <Text style={[
              styles.languageButtonText,
              selectedLanguage === 'English' && styles.languageButtonTextActive,
            ]}>
              English
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinue}>
          <Text style={styles.continueButtonText}>
            {selectedLanguage === 'Nepali' ? 'जारी राख्नुहोस् →' : 'Continue →'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// paste your existing styles unchanged
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f0f0', justifyContent: 'space-between' },
  logoContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
  logoBox: {
    width: 180, height: 180, backgroundColor: '#ffffff', borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 12, elevation: 8, marginBottom: 40,
  },
  logoCircle: {
    width: 140, height: 140, backgroundColor: '#0f3d4d',
    borderRadius: 20, justifyContent: 'center', alignItems: 'center',
  },
  logoText: { fontSize: 60 },
  title: { fontSize: 42, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 8, letterSpacing: -1 },
  subtitle: { fontSize: 18, color: '#6b7280', fontWeight: '500' },
  languageSection: {
    backgroundColor: '#ffffff', borderTopLeftRadius: 30, borderTopRightRadius: 30,
    paddingHorizontal: 24, paddingTop: 32, paddingBottom: 40,
    shadowColor: '#000', shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1, shadowRadius: 12, elevation: 10,
  },
  languageTitle: {
    fontSize: 13, fontWeight: '700', color: '#6b7280',
    letterSpacing: 1.5, marginBottom: 20, textAlign: 'center',
  },
  buttonGroup: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  languageButton: { flex: 1, paddingVertical: 18, borderRadius: 16, backgroundColor: '#f3f4f6', alignItems: 'center' },
  languageButtonActive: { backgroundColor: '#2563eb' },
  languageButtonText: { fontSize: 17, fontWeight: '600', color: '#6b7280' },
  languageButtonTextActive: { color: '#ffffff' },
  continueButton: {
    backgroundColor: '#2563eb', paddingVertical: 18, borderRadius: 16, alignItems: 'center',
    shadowColor: '#2563eb', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  continueButtonText: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
});

export default LandingScreen;