let SecureStore;
try {
  SecureStore = require('expo-secure-store');
} catch {
  SecureStore = null;
}

// In-memory fallback if SecureStore is unavailable
const memoryFallback = {};

export const storage = {
  setItem: async (key, value) => {
    try {
      if (SecureStore && typeof SecureStore.setItemAsync === 'function') {
        await SecureStore.setItemAsync(key, String(value));
        return;
      }
    } catch {
      // Fallback
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, String(value));
    } else {
      memoryFallback[key] = String(value);
    }
  },

  getItem: async (key) => {
    try {
      if (SecureStore && typeof SecureStore.getItemAsync === 'function') {
        const val = await SecureStore.getItemAsync(key);
        if (val !== null && val !== undefined) return val;
      }
    } catch {
      // Fallback
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return memoryFallback[key] || null;
  },

  removeItem: async (key) => {
    try {
      if (SecureStore && typeof SecureStore.deleteItemAsync === 'function') {
        await SecureStore.deleteItemAsync(key);
        return;
      }
    } catch {
      // Fallback
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    } else {
      delete memoryFallback[key];
    }
  },
};
