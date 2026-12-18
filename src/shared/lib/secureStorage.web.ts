/**
 * Web fallback for secureStorage.ts (replaces expo-secure-store with localStorage for web preview).
 */
const ACCESS_TOKEN_KEY = 'stitchflow.auth.accessToken';
const REFRESH_TOKEN_KEY = 'stitchflow.auth.refreshToken';

let memoryToken: string | null = null;
let memoryRefreshToken: string | null = null;

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function readAccessToken(): Promise<string | null> {
  if (hasLocalStorage()) {
    return Promise.resolve(window.localStorage.getItem(ACCESS_TOKEN_KEY));
  }
  return Promise.resolve(memoryToken);
}

export function writeAccessToken(token: string): Promise<void> {
  if (hasLocalStorage()) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    memoryToken = token;
  }
  return Promise.resolve();
}

export function deleteAccessToken(): Promise<void> {
  if (hasLocalStorage()) {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  } else {
    memoryToken = null;
  }
  return Promise.resolve();
}

export function readRefreshToken(): Promise<string | null> {
  if (hasLocalStorage()) {
    return Promise.resolve(window.localStorage.getItem(REFRESH_TOKEN_KEY));
  }
  return Promise.resolve(memoryRefreshToken);
}

export function writeRefreshToken(token: string): Promise<void> {
  if (hasLocalStorage()) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    memoryRefreshToken = token;
  }
  return Promise.resolve();
}

export function deleteRefreshToken(): Promise<void> {
  if (hasLocalStorage()) {
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  } else {
    memoryRefreshToken = null;
  }
  return Promise.resolve();
}
