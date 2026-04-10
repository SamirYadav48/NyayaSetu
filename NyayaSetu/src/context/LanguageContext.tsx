// src/context/LanguageContext.tsx
import React, { createContext, useContext, useState } from 'react';

type Language = 'English' | 'Nepali';

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'English',
  setLanguage: () => {},
});

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [language, setLanguage] = useState<Language>('English');

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

// Translations
export const translations = {
  English: {
    greeting: 'Namaste, Citizen',
    subGreeting: 'How can we help you with your legal questions today?',
    typeQuestion: 'Type Question',
    typeSubtitle: 'Write to us in your own language',
    voiceQuery: 'Voice Query',
    voiceSubtitle: 'Record your legal query instantly',
    findLawyer: 'Find a Lawyer',
    connectExperts: 'Connect with local experts',
    browse: 'Browse',
    recentQueries: 'Recent Queries',
    viewAll: 'View All',
    pending: 'Pending',
    resolved: 'Resolved',
    home: 'Home',
    history: 'History',
    help: 'Help',
    settings: 'Settings',
    profile: 'Profile',
    logout: 'Log Out',
  },
  Nepali: {
    greeting: 'नमस्ते, नागरिक',
    subGreeting: 'आज हम तपाईंको कानुनी प्रश्नमा कसरी मद्दत गर्न सक्छौं?',
    typeQuestion: 'प्रश्न टाइप गर्नुहोस्',
    typeSubtitle: 'आफ्नै भाषामा लेख्नुहोस्',
    voiceQuery: 'आवाज क्वेरी',
    voiceSubtitle: 'तुरुन्त कानुनी क्वेरी रेकर्ड गर्नुहोस्',
    findLawyer: 'वकिल खोज्नुहोस्',
    connectExperts: 'स्थानीय विशेषज्ञसँग जोडिनुहोस्',
    browse: 'हेर्नुहोस्',
    recentQueries: 'हालका प्रश्नहरू',
    viewAll: 'सबै हेर्नुहोस्',
    pending: 'विचाराधीन',
    resolved: 'समाधान भयो',
    home: 'गृह',
    history: 'इतिहास',
    help: 'मद्दत',
    settings: 'सेटिङ',
    profile: 'प्रोफाइल',
    logout: 'लग आउट',
  },
};