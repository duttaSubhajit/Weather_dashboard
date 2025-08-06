import { useState, useEffect, useCallback, useRef } from 'react';

export interface UseLocalStorageOptions<T> {
  defaultValue: T;
  serializer?: {
    serialize: (value: T) => string;
    deserialize: (value: string) => T;
  };
  syncAcrossTabs?: boolean;
  onError?: (error: Error) => void;
}

export interface LocalStorageResult<T> {
  value: T;
  setValue: (value: T | ((prev: T) => T)) => void;
  remove: () => void;
  reset: () => void;
}

const defaultSerializer = {
  serialize: JSON.stringify,
  deserialize: JSON.parse
};

export function useLocalStorage<T>(
  key: string,
  options: UseLocalStorageOptions<T>
): LocalStorageResult<T> {
  const {
    defaultValue,
    serializer = defaultSerializer,
    syncAcrossTabs = true,
    onError
  } = options;

  const [value, setInternalValue] = useState<T>(defaultValue);
  const [isInitialized, setIsInitialized] = useState(false);
  const errorHandlerRef = useRef(onError);

  // Update error handler ref
  errorHandlerRef.current = onError;

  // Safe error handling
  const handleError = useCallback((error: Error) => {
    console.error(`localStorage error for key "${key}":`, error);
    errorHandlerRef.current?.(error);
  }, [key]);

  // Read from localStorage
  const readValue = useCallback((): T => {
    if (typeof window === 'undefined') {
      return defaultValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      if (item === null) {
        return defaultValue;
      }
      return serializer.deserialize(item);
    } catch (error) {
      handleError(error as Error);
      return defaultValue;
    }
  }, [key, defaultValue, serializer, handleError]);

  // Write to localStorage
  const writeValue = useCallback((newValue: T) => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const serializedValue = serializer.serialize(newValue);
      window.localStorage.setItem(key, serializedValue);
      setInternalValue(newValue);
    } catch (error) {
      handleError(error as Error);
    }
  }, [key, serializer, handleError]);

  // Initialize value from localStorage
  useEffect(() => {
    const initialValue = readValue();
    setInternalValue(initialValue);
    setIsInitialized(true);
  }, [readValue]);

  // Set value function
  const setValue = useCallback((newValue: T | ((prev: T) => T)) => {
    const valueToSet = typeof newValue === 'function' 
      ? (newValue as (prev: T) => T)(value)
      : newValue;
    
    writeValue(valueToSet);
  }, [value, writeValue]);

  // Remove value
  const remove = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      window.localStorage.removeItem(key);
      setInternalValue(defaultValue);
    } catch (error) {
      handleError(error as Error);
    }
  }, [key, defaultValue, handleError]);

  // Reset to default value
  const reset = useCallback(() => {
    writeValue(defaultValue);
  }, [defaultValue, writeValue]);

  // Sync across tabs
  useEffect(() => {
    if (!syncAcrossTabs || typeof window === 'undefined') {
      return;
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null) {
        try {
          const newValue = serializer.deserialize(e.newValue);
          setInternalValue(newValue);
        } catch (error) {
          handleError(error as Error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, serializer, syncAcrossTabs, handleError]);

  // Don't return the hook result until initialized
  if (!isInitialized) {
    return {
      value: defaultValue,
      setValue: () => {},
      remove: () => {},
      reset: () => {}
    };
  }

  return {
    value,
    setValue,
    remove,
    reset
  };
}
