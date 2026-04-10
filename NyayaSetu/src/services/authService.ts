import AsyncStorage from '@react-native-async-storage/async-storage';

import { AUTH_BASE } from '../config';
const BASE_URL = AUTH_BASE;

// ─── REFRESH TOKEN ────────────────────────────────────────
const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = await AsyncStorage.getItem('refresh_token');
  if (!refreshToken) return null;

  const response = await fetch(`${BASE_URL}/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  if (!response.ok) {
    await AsyncStorage.removeItem('access_token');
    await AsyncStorage.removeItem('refresh_token');
    return null;
  }

  const data = await response.json();
  await AsyncStorage.setItem('access_token', data.access);
  return data.access;
};

// ─── HELPER: fetch with auto token refresh ────────────────
const authFetch = async (url: string, options: RequestInit = {}) => {
  let accessToken = await AsyncStorage.getItem('access_token');

  let response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    console.log('Token expired, refreshing...');
    accessToken = await refreshAccessToken();
    if (!accessToken) throw new Error('Session expired. Please login again.');

    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        ...options.headers,
      },
    });
  }

  return response;
};

// ─── REGISTER ─────────────────────────────────────────────
export const signUp = async ({
  emailOrPhone,
  password,
  fullName,
  province,
  preferredLanguage,
}: {
  emailOrPhone: string;
  password: string;
  fullName: string;
  province: string;
  preferredLanguage: string;
}) => {
  const isPhone = /^[+\d][\d\s\-()]{7,}$/.test(emailOrPhone);

  const body = isPhone
    ? { phone: emailOrPhone, password, full_name: fullName, province, preferred_language: preferredLanguage }
    : { email: emailOrPhone, password, full_name: fullName, province, preferred_language: preferredLanguage };

  const response = await fetch(`${BASE_URL}/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Registration failed');

  // ← tokens NOT saved here, user logs in manually
  return data;
};

// ─── LOGIN ────────────────────────────────────────────────
export const login = async ({
  emailOrPhone,
  password,
}: {
  emailOrPhone: string;
  password: string;
}) => {
  const response = await fetch(`${BASE_URL}/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone, password }),
  });

  const data = await response.json();

  // ← handle email not verified error
  if (response.status === 403 && data.email_not_verified) {
    const error: any = new Error('Email not verified');
    error.email_not_verified = true;
    error.email = data.email;
    throw error;
  }

  if (!response.ok) throw new Error(data.error || 'Login failed');

  // ← fixed: data.access not data.tokens.access
  await AsyncStorage.setItem('access_token', data.access);
  await AsyncStorage.setItem('refresh_token', data.refresh);

  return data;
};

// ─── LOGOUT ───────────────────────────────────────────────
export const logout = async () => {
  const refreshToken = await AsyncStorage.getItem('refresh_token');

  await fetch(`${BASE_URL}/logout/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  await AsyncStorage.removeItem('access_token');
  await AsyncStorage.removeItem('refresh_token');
};

// ─── GET PROFILE ──────────────────────────────────────────
export const getUserProfile = async () => {
  const response = await authFetch(`${BASE_URL}/profile/`);

  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Failed to get profile');
  return data;
};

// ─── CHECK IF LOGGED IN ───────────────────────────────────
export const isLoggedIn = async (): Promise<boolean> => {
  const token = await AsyncStorage.getItem('access_token');
  return !!token;
};

// ─── FORGOT PASSWORD ──────────────────────────────────────
export const forgotPassword = async (email: string) => {
  const response = await fetch(`${BASE_URL}/forgot-password/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to send reset email');
  return data;
};

// ─── RESET PASSWORD ───────────────────────────────────────
export const resetPassword = async (
  token: string,
  newPassword: string,
  confirmPassword: string
) => {
  const response = await fetch(`${BASE_URL}/reset-password/${token}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to reset password');
  return data;
};

// ─── RESEND VERIFICATION ──────────────────────────────────
export const resendVerification = async (email: string) => {
  const response = await fetch(`${BASE_URL}/resend-verification/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to resend email');
  return data;
};