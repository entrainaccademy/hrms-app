import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEY = 'mireva_staff_token';

// SecureStore is native-only; on web (used for development previews) fall back to localStorage.
const isWeb = Platform.OS === 'web';

export async function getToken() {
  try {
    if (isWeb) return typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    return await SecureStore.getItemAsync(KEY);
  } catch {
    return null;
  }
}

export async function saveToken(token) {
  if (isWeb) {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, token);
    return;
  }
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearToken() {
  try {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(KEY);
      return;
    }
    await SecureStore.deleteItemAsync(KEY);
  } catch {
    // nothing to clear
  }
}

// Small non-secret local flags (e.g. "selfie guide completed on this device").
export async function getFlag(key) {
  try {
    if (isWeb) return typeof localStorage !== 'undefined' ? localStorage.getItem(key) === '1' : false;
    return (await SecureStore.getItemAsync(key)) === '1';
  } catch {
    return false;
  }
}

export async function setFlag(key, value) {
  try {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') { if (value) localStorage.setItem(key, '1'); else localStorage.removeItem(key); }
      return;
    }
    if (value) await SecureStore.setItemAsync(key, '1'); else await SecureStore.deleteItemAsync(key);
  } catch {
    // non-critical
  }
}
