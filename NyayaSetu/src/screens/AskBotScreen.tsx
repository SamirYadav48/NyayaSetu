// src/screens/AskBotScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  StatusBar, ScrollView, KeyboardAvoidingView, Platform,
  Alert, ActivityIndicator, Image, Modal, PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../context/LanguageContext';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import Voice from '@react-native-voice/voice';
import { BOT_BASE } from '../config';

type Source = {
  law: string;
  section: string;
  title: string;
};

type QAPair = {
  question: string;
  answer: string;
  law: string;
  sources: Source[];
  isStreaming?: boolean;
  attachment?: {
    type: 'image' | 'pdf';
    uri?: string;
    name?: string;
  };
};

type Attachment = {
  type: 'image' | 'pdf';
  uri: string;
  base64?: string;
  name?: string;
  mimeType?: string;
};

const AskBotScreen = ({ navigation }: any) => {
  const { language } = useLanguage();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversation, setConversation] = useState<QAPair[]>([]);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const t = {
    English: {
      header: 'Legal Assistant',
      title: 'Ask a legal question',
      subtitle: 'Type, upload a document, or use voice.',
      placeholder: 'Describe your legal issue...',
      commonTopics: 'COMMON TOPICS',
      getHelp: 'Ask →',
      loading: 'Analysing your question...',
      transcribing: 'Processing voice...',
      recording: 'Recording... tap mic to stop',
      sources: 'Sources',
      disclaimer: 'AI-generated legal info. Consult a lawyer for professional advice.',
      followUp: 'Ask a follow up question below',
      attachMenu: 'Attach Document',
      camera: 'Take Photo',
      gallery: 'Choose from Gallery',
      pdf: 'Upload PDF',
      cancel: 'Cancel',
      attachedImage: 'Image attached',
      attachedPdf: 'PDF attached',
      remove: '✕',
      placeholderDoc: 'Ask about this document...',
    },
    Nepali: {
      header: 'कानूनी सहायक',
      title: 'कानूनी प्रश्न सोध्नुहोस्',
      subtitle: 'टाइप गर्नुहोस्, कागजात अपलोड गर्नुहोस् वा आवाज प्रयोग गर्नुहोस्।',
      placeholder: 'आफ्नो कानुनी समस्या बताउनुहोस्...',
      commonTopics: 'सामान्य विषयहरू',
      getHelp: 'सोध्नुहोस् →',
      loading: 'विश्लेषण गर्दै...',
      transcribing: 'आवाज प्रशोधन गर्दै...',
      recording: 'रेकर्ड गर्दै... रोक्न थिच्नुहोस्',
      sources: 'स्रोतहरू',
      disclaimer: 'AI-उत्पन्न कानूनी जानकारी। वकिल सम्पर्क गर्नुहोस्।',
      followUp: 'तलको बाकसमा थप प्रश्न सोध्नुहोस्',
      attachMenu: 'कागजात संलग्न गर्नुहोस्',
      camera: 'फोटो खिच्नुहोस्',
      gallery: 'ग्यालेरीबाट छान्नुहोस्',
      pdf: 'PDF अपलोड',
      cancel: 'रद्द गर्नुहोस्',
      attachedImage: 'छवि संलग्न',
      attachedPdf: 'PDF संलग्न',
      remove: '✕',
      placeholderDoc: 'यो कागजातको बारेमा सोध्नुहोस्।',
    },
  }[language];

  const topics = {
    English: [
      'Working hours per day',
      'Overtime payment rules',
      'Maternity leave rights',
      'Termination of employment',
      'Minimum wage Nepal',
      'Labour discrimination',
    ],
    Nepali: [
      'दैनिक काम गर्ने घण्टा',
      'ओभरटाइम भुक्तानी',
      'मातृत्व बिदा अधिकार',
      'रोजगारी समाप्ति',
      'न्यूनतम तलब नेपाल',
      'श्रम भेदभाव',
    ],
  }[language];

  // ── Voice setup ────────────────────────────────────
  useEffect(() => {
    Voice.onSpeechResults = (e: any) => {
      const results = e.value || [];
      const transcript = results[results.length - 1];
      if (transcript?.trim()) {
        setInput(transcript.trim());
      }
      setIsRecording(false);
      setIsTranscribing(false);
    };

    Voice.onSpeechEnd = () => {
      setIsRecording(false);
      setIsTranscribing(false);
    };

    Voice.onSpeechError = (e: any) => {
      setIsRecording(false);
      setIsTranscribing(false);
      const code = String(e?.error?.code || '');
      if (code === '9') {
        Alert.alert('Permission Denied', 'Please allow microphone access in Settings.');
      } else if (code !== '203' && code !== '7' && code !== '5') {
        console.log('Voice error:', e);
      }
    };

    return () => {
      Voice.destroy().then(Voice.removeAllListeners).catch(() => {});
    };
  }, []);

  const requestMicPermission = async () => {
    if (Platform.OS === 'ios') return true;
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone Permission',
          message: 'App needs microphone to record your voice',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  };

  // ── Start recording ────────────────────────────────
  const startRecording = async () => {
    if (isRecording) return;
    const hasPermission = await requestMicPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Please allow microphone access in Settings.');
      return;
    }
    try {
      await Voice.start('en-US');
      setIsRecording(true);
      setIsTranscribing(false);
    } catch (err) {
      console.error('Recording start error:', err);
      Alert.alert('Error', 'Could not start voice recording. Please try again.');
    }
  };

  // ── Stop recording ─────────────────────────────────
  const stopRecording = async () => {
    if (!isRecording) return;
    try {
      await Voice.stop();
    } catch (err) {
      console.error('Stop voice error:', err);
    }
    setIsRecording(false);
    setIsTranscribing(false);
  };

  const handleMicPress = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  // ── Camera ─────────────────────────────────────────
  const handleCamera = () => {
    setShowAttachMenu(false);
    setTimeout(() => {
      launchCamera(
        { mediaType: 'photo', includeBase64: true, quality: 0.7, saveToPhotos: false },
        (response) => {
          if (response.didCancel) return;
          if (response.errorCode) {
            Alert.alert('Camera Error', response.errorMessage || 'Could not open camera');
            return;
          }
          const asset = response.assets?.[0];
          if (asset?.uri) {
            setAttachment({
              type: 'image',
              uri: asset.uri,
              base64: asset.base64 || '',
              mimeType: asset.type || 'image/jpeg',
            });
          }
        }
      );
    }, 500);
  };

  // ── Gallery ────────────────────────────────────────
  const handleGallery = () => {
    setShowAttachMenu(false);
    setTimeout(() => {
      launchImageLibrary(
        { mediaType: 'photo', includeBase64: true, quality: 0.7 },
        (response) => {
          if (response.didCancel) return;
          if (response.errorCode) {
            Alert.alert('Gallery Error', response.errorMessage || 'Could not open gallery');
            return;
          }
          const asset = response.assets?.[0];
          if (asset?.uri) {
            setAttachment({
              type: 'image',
              uri: asset.uri,
              base64: asset.base64 || '',
              mimeType: asset.type || 'image/jpeg',
            });
          }
        }
      );
    }, 500);
  };

  // ── PDF ────────────────────────────────────────────
  const handlePDF = async () => {
    setShowAttachMenu(false);
    setTimeout(async () => {
      try {
        const result = await DocumentPicker.pickSingle({
          type: [DocumentPicker.types.pdf],
          copyTo: 'cachesDirectory',
        });
        const fileUri = result.fileCopyUri || result.uri;
        if (!fileUri) {
          Alert.alert('Error', 'Could not read the PDF file path. Please try again.');
          return;
        }
        setAttachment({
          type: 'pdf',
          uri: fileUri,
          name: result.name || 'document.pdf',
          mimeType: 'application/pdf',
        });
      } catch (err: any) {
        if (!DocumentPicker.isCancel(err)) {
          Alert.alert('Error', 'Could not open the PDF. Please try a different file.');
        }
      }
    }, 500);
  };

  // ── Submit ─────────────────────────────────────────
  const handleGetHelp = async () => {
    if (!input.trim() && !attachment) return;

    const currentQuestion = input.trim() || (
      attachment?.type === 'pdf'
        ? 'Please analyse this legal document and explain what it says and what my rights are.'
        : 'Please analyse this legal document image and explain what it says and what my rights are.'
    );

    setLoading(true);
    setInput('');
    const savedAttachment = attachment;
    setAttachment(null);

    
    setConversation(prev => [...prev, {
      question: currentQuestion,
      answer: '',
      law: '',
      sources: [],
      isStreaming: true,
      attachment: savedAttachment ? {
        type: savedAttachment.type,
        uri: savedAttachment.uri,
        name: savedAttachment.name,
      } : undefined,
    }]);

    
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        Alert.alert('Session Expired', 'Please login again.');
        navigation.navigate('LoginPage');
        return;
      }

      let response: Response;

      if (savedAttachment) {
        const formData = new FormData();
        formData.append('question', currentQuestion);

        if (savedAttachment.type === 'image') {
          formData.append('image', {
            uri: savedAttachment.uri,
            type: savedAttachment.mimeType || 'image/jpeg',
            name: 'photo.jpg',
          } as any);
        } else if (savedAttachment.type === 'pdf') {
          formData.append('pdf', {
            uri: savedAttachment.uri,
            type: 'application/pdf',
            name: savedAttachment.name || 'document.pdf',
          } as any);
        }

        response = await fetch(`${BOT_BASE}/ask/`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData,
        });
      } else {
        response = await fetch(`${BOT_BASE}/ask/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ question: currentQuestion }),
        });
      }

      const data = await response.json();

      if (!response.ok) {
        
        setConversation(prev => prev.slice(0, -1));
        Alert.alert('Error', data.error || 'Something went wrong. Please try again.');
        setInput(currentQuestion);
        return;
      }

      
      setConversation(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          answer: data.answer,
          law: data.law || '',
          sources: data.sources || [],
          isStreaming: false,
        };
        return updated;
      });

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);

    } catch (err: any) {
      console.error('Bot error:', err);
      
      setConversation(prev => prev.slice(0, -1));
      Alert.alert('Connection Error', 'Could not connect to server. Please check your internet connection.');
      setInput(currentQuestion);
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = !!(input.trim() || attachment) && !loading;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F0F2F5" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.header}</Text>
        {conversation.length > 0
          ? <TouchableOpacity onPress={() => setConversation([])}>
              <Text style={styles.clearBtn}>Clear</Text>
            </TouchableOpacity>
          : <View style={{ width: 40 }} />
        }
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {conversation.length === 0 && (
            <>
              <Text style={styles.title}>{t.title}</Text>
              <Text style={styles.subtitle}>{t.subtitle}</Text>
            </>
          )}

          {/* Conversation */}
          {conversation.map((qa, index) => (
            <View key={index} style={styles.qaPair}>

              {/* Question bubble — always shows immediately */}
              <View style={styles.questionBubble}>
                {qa.attachment?.type === 'image' && qa.attachment.uri && (
                  <Image
                    source={{ uri: qa.attachment.uri }}
                    style={styles.attachmentPreview}
                    resizeMode="cover"
                  />
                )}
                {qa.attachment?.type === 'pdf' && (
                  <View style={styles.pdfPreview}>
                    <Text style={styles.pdfPreviewText}>
                      📄 {qa.attachment.name || 'document.pdf'}
                    </Text>
                  </View>
                )}
                <Text style={styles.questionText}>{qa.question}</Text>
              </View>

              {/* Answer bubble — shows spinner while loading, answer when done */}
              <View style={styles.answerBubble}>
                {qa.isStreaming ? (
                  // Loading state
                  <View style={styles.answerLoadingRow}>
                    <ActivityIndicator color="#1D4ED8" size="small" />
                    <Text style={styles.answerLoadingText}>{t.loading}</Text>
                  </View>
                ) : (
                  // Answer ready
                  <>
                    {qa.law ? (
                      <View style={styles.lawBadge}>
                        <Text style={styles.lawBadgeText}>⚖️ {qa.law}</Text>
                      </View>
                    ) : null}
                    <Text style={styles.answerText}>{qa.answer}</Text>
                    {qa.sources?.length > 0 && (
                      <View style={styles.sourcesRow}>
                        <Text style={styles.sourcesLabel}>📚 {t.sources}: </Text>
                        <Text style={styles.sourcesText}>
                          {qa.sources.map((s: any) => `Section ${s.section}`).join(', ')}
                        </Text>
                      </View>
                    )}
                  </>
                )}
                <Text style={styles.disclaimer}>⚠️ {t.disclaimer}</Text>
              </View>
            </View>
          ))}

          {/* Recording indicator */}
          {isRecording && (
            <View style={styles.recordingBubble}>
              <Text>🔴</Text>
              <Text style={styles.recordingText}>{t.recording}</Text>
            </View>
          )}

          {/* Transcribing indicator */}
          {isTranscribing && (
            <View style={styles.loadingBubble}>
              <ActivityIndicator color="#7C3AED" size="small" />
              <Text style={styles.loadingText}>{t.transcribing}</Text>
            </View>
          )}

          {/* Follow up hint */}
          {conversation.length > 0 && !loading && (
            <Text style={styles.followUpHint}>💬 {t.followUp}</Text>
          )}

          {/* Common Topics — only on empty screen */}
          {conversation.length === 0 && (
            <>
              <Text style={styles.topicsLabel}>{t.commonTopics}</Text>
              <View style={styles.topicsGrid}>
                {topics.map((topic) => (
                  <TouchableOpacity
                    key={topic}
                    style={[styles.topicPill, input === topic && styles.topicPillActive]}
                    onPress={() => setInput(topic)}
                    disabled={loading}
                  >
                    <Text style={[styles.topicText, input === topic && styles.topicTextActive]}>
                      {topic}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </ScrollView>

        {/* Attachment Preview Bar */}
        {attachment && (
          <View style={styles.attachmentBar}>
            {attachment.type === 'image' ? (
              <Image source={{ uri: attachment.uri }} style={styles.attachmentThumb} resizeMode="cover" />
            ) : (
              <View style={styles.pdfThumb}>
                <Text style={styles.pdfThumbText}>📄</Text>
              </View>
            )}
            <Text style={styles.attachmentName} numberOfLines={1}>
              {attachment.type === 'image'
                ? t.attachedImage
                : `📄 ${attachment.name || t.attachedPdf}`}
            </Text>
            <TouchableOpacity onPress={() => setAttachment(null)} style={styles.removeBtn}>
              <Text style={styles.removeBtnText}>{t.remove}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TouchableOpacity
            style={styles.attachBtn}
            onPress={() => setShowAttachMenu(true)}
            disabled={loading || isRecording}
          >
            <Text style={styles.attachBtnText}>📎</Text>
          </TouchableOpacity>

          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder={
                isRecording ? t.recording
                : isTranscribing ? t.transcribing
                : attachment ? t.placeholderDoc
                : t.placeholder
              }
              placeholderTextColor={isRecording ? '#EF4444' : '#9CA3AF'}
              value={input}
              onChangeText={setInput}
              multiline
              editable={!loading && !isRecording && !isTranscribing}
            />
            <TouchableOpacity
              style={[
                styles.micBtn,
                isRecording && styles.micBtnRecording,
                isTranscribing && styles.micBtnTranscribing,
              ]}
              onPress={handleMicPress}
              disabled={loading || isTranscribing}
            >
              <Text style={styles.micIcon}>
                {isTranscribing ? '⏳' : isRecording ? '⏹️' : '🎤'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.sendButton, !canSubmit && styles.sendButtonDisabled]}
            onPress={handleGetHelp}
            disabled={!canSubmit}
          >
            <Text style={styles.sendButtonText}>{t.getHelp}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Attach Menu Modal */}
      <Modal
        visible={showAttachMenu}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAttachMenu(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setShowAttachMenu(false)}
          activeOpacity={1}
        >
          <View style={styles.attachMenuCard}>
            <Text style={styles.attachMenuTitle}>{t.attachMenu}</Text>
            <TouchableOpacity style={styles.attachOption} onPress={handleCamera}>
              <Text style={styles.attachOptionText}>{t.camera}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.attachOption} onPress={handleGallery}>
              <Text style={styles.attachOptionText}>{t.gallery}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.attachOption} onPress={handlePDF}>
              <Text style={styles.attachOptionText}>{t.pdf}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelOption} onPress={() => setShowAttachMenu(false)}>
              <Text style={styles.cancelOptionText}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F0F2F5' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    backgroundColor: '#F0F2F5',
  },
  backBtn: { fontSize: 24, color: '#0F172A', fontWeight: '600' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  clearBtn: { fontSize: 14, color: '#EF4444', fontWeight: '600' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748B', marginBottom: 20 },
  qaPair: { marginBottom: 16 },

  // Question bubble
  questionBubble: {
    backgroundColor: '#1D4ED8', borderRadius: 18,
    borderBottomRightRadius: 4, padding: 14,
    marginBottom: 8, alignSelf: 'flex-end', maxWidth: '85%',
  },
  questionText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  attachmentPreview: { width: 200, height: 150, borderRadius: 10, marginBottom: 8 },
  pdfPreview: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8, padding: 8, marginBottom: 8,
  },
  pdfPreviewText: { color: '#FFFFFF', fontSize: 13 },

  // Answer bubble
  answerBubble: {
    backgroundColor: '#FFFFFF', borderRadius: 18,
    borderBottomLeftRadius: 4, padding: 14,
    alignSelf: 'flex-start', maxWidth: '95%',
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#000', shadowOpacity: 0.04,
    shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  answerLoadingRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 4,
  },
  answerLoadingText: { fontSize: 14, color: '#64748B' },
  lawBadge: {
    backgroundColor: '#EEF2FF', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    alignSelf: 'flex-start', marginBottom: 8,
  },
  lawBadgeText: { color: '#1D4ED8', fontWeight: '700', fontSize: 11 },
  answerText: { fontSize: 14, color: '#1E293B', lineHeight: 22 },
  sourcesRow: { flexDirection: 'row', marginTop: 8, flexWrap: 'wrap' },
  sourcesLabel: { fontSize: 12, color: '#64748B', fontWeight: '700' },
  sourcesText: { fontSize: 12, color: '#64748B', flex: 1 },
  disclaimer: { fontSize: 11, color: '#94A3B8', marginTop: 8, fontStyle: 'italic' },

  // Loading / recording bubbles
  loadingBubble: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 18,
    borderBottomLeftRadius: 4, padding: 14,
    alignSelf: 'flex-start', gap: 8,
    borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 16,
  },
  loadingText: { fontSize: 14, color: '#64748B' },
  recordingBubble: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FEF2F2', borderRadius: 18,
    borderBottomLeftRadius: 4, padding: 14,
    alignSelf: 'flex-start', gap: 8,
    borderWidth: 1, borderColor: '#FECACA', marginBottom: 16,
  },
  recordingText: { fontSize: 14, color: '#EF4444', fontWeight: '600' },
  followUpHint: {
    textAlign: 'center', fontSize: 12,
    color: '#94A3B8', marginBottom: 8, fontStyle: 'italic',
  },

  // Topics
  topicsLabel: {
    fontSize: 12, fontWeight: '700',
    color: '#94A3B8', letterSpacing: 1, marginBottom: 12, marginTop: 8,
  },
  topicsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  topicPill: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 12, backgroundColor: '#FFFFFF',
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  topicPillActive: { backgroundColor: '#EEF2FF', borderColor: '#1D4ED8' },
  topicText: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  topicTextActive: { color: '#1D4ED8' },

  // Attachment bar
  attachmentBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EEF2FF', paddingHorizontal: 16,
    paddingVertical: 10, gap: 10,
    borderTopWidth: 1, borderTopColor: '#DBEAFE',
  },
  attachmentThumb: { width: 40, height: 40, borderRadius: 8 },
  pdfThumb: {
    width: 40, height: 40, borderRadius: 8,
    backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center',
  },
  pdfThumbText: { fontSize: 20 },
  attachmentName: { flex: 1, fontSize: 13, color: '#1D4ED8', fontWeight: '600' },
  removeBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#1D4ED8', alignItems: 'center', justifyContent: 'center',
  },
  removeBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },

  // Input bar
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 12, paddingVertical: 12,
    backgroundColor: '#F0F2F5', gap: 8,
    borderTopWidth: 1, borderTopColor: '#E5E7EB',
  },
  attachBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  attachBtnText: { fontSize: 20 },
  inputWrapper: {
    flex: 1, flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: '#FFFFFF', borderRadius: 24,
    paddingHorizontal: 16, paddingVertical: 8,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  textInput: {
    flex: 1, fontSize: 15, color: '#0F172A',
    maxHeight: 100, paddingTop: 4, paddingBottom: 4,
  },
  micBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#EEF2FF', alignItems: 'center',
    justifyContent: 'center', marginLeft: 8,
  },
  micBtnRecording: { backgroundColor: '#FEE2E2' },
  micBtnTranscribing: { backgroundColor: '#EDE9FE' },
  micIcon: { fontSize: 16 },
  sendButton: {
    backgroundColor: '#1D4ED8', borderRadius: 24,
    paddingHorizontal: 16, paddingVertical: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#CBD5E1' },
  sendButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  attachMenuCard: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, paddingBottom: 40,
  },
  attachMenuTitle: {
    fontSize: 16, fontWeight: '800', color: '#0F172A',
    textAlign: 'center', marginBottom: 20,
  },
  attachOption: {
    padding: 16, borderRadius: 14,
    backgroundColor: '#F8FAFC', marginBottom: 10,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  attachOptionText: { fontSize: 16, fontWeight: '600', color: '#0F172A' },
  cancelOption: {
    padding: 16, borderRadius: 14,
    backgroundColor: '#FEF2F2', marginTop: 4,
  },
  cancelOptionText: {
    fontSize: 16, fontWeight: '600',
    color: '#EF4444', textAlign: 'center',
  },
});

export default AskBotScreen;