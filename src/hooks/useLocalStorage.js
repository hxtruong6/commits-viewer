import { useState, useEffect } from "react";
import {
  getStorageItem,
  setStorageItem,
  getStorageString,
  setStorageString,
} from "../utils/storage";

/**
 * Custom hook for localStorage with JSON serialization
 * @param {string} key - Storage key
 * @param {any} initialValue - Initial value if key doesn't exist
 * @returns {[any, Function]} Tuple of [value, setValue]
 */
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    return getStorageItem(key, initialValue);
  });

  const setValue = (value) => {
    try {
      setStoredValue(value);
      setStorageItem(key, value);
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue];
};

/**
 * Custom hook for localStorage string values (non-JSON)
 * @param {string} key - Storage key
 * @param {string} initialValue - Initial value if key doesn't exist
 * @returns {[string, Function]} Tuple of [value, setValue]
 */
export const useLocalStorageString = (key, initialValue = "") => {
  const [storedValue, setStoredValue] = useState(() => {
    return getStorageString(key, initialValue);
  });

  const setValue = (value) => {
    try {
      setStoredValue(value);
      setStorageString(key, value);
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue];
};
