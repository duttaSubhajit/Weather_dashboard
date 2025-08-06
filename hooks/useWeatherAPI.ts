import { useCallback, useEffect, useRef } from 'react';
import { useDashboardStore } from '@/store';
import { fetchWeatherData, FetchWeatherOptions } from '@/utils/api/openMeteo';
import { generateCacheKey } from '@/utils/cache/weatherCache';
import { useDebounce } from './useDebounce';

export interface UseWeatherAPIOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // in minutes
  retryAttempts?: number;
  retryDelay?: number; // in milliseconds
}

export interface WeatherAPIResult {
  isLoading: boolean;
  error: string | null;
  fetchWeather: (options: FetchWeatherOptions) => Promise<void>;
  refetchAll: () => Promise<void>;
  clearCache: () => void;
  getCachedData: (lat: number, lng: number, parameters: string[]) => any;
}

export function useWeatherAPI(options: UseWeatherAPIOptions = {}): WeatherAPIResult {
  const {
    autoRefresh = false,
    refreshInterval = 60,
    retryAttempts = 3,
    retryDelay = 1000
  } = options;

  const {
    weatherCache,
    polygons,
    currentDataSourceId,
    dataSources,
    isLoadingWeather,
    weatherError,
    fetchWeatherForPolygon,
    clearWeatherCache
  } = useDashboardStore();

  const refreshIntervalRef = useRef<NodeJS.Timeout>();
  const abortControllerRef = useRef<AbortController>();

  // Debounced fetch to prevent too many rapid requests
  const debouncedFetch = useDebounce(
    useCallback(async (options: FetchWeatherOptions) => {
      await fetchWeatherWithRetry(options);
    }, []),
    300
  );

  // Fetch weather data with retry logic
  const fetchWeatherWithRetry = useCallback(async (
    options: FetchWeatherOptions,
    attempt: number = 1
  ): Promise<void> => {
    try {
      // Cancel previous request if exists
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      const weatherData = await fetchWeatherData({
        ...options,
        signal: abortControllerRef.current.signal
      } as any);

      // Cache the successful result
      const cacheKey = generateCacheKey(
        options.latitude,
        options.longitude,
        options.parameters
      );

      useDashboardStore.getState().setWeatherData(cacheKey, weatherData);

    } catch (error) {
      // Don't retry if request was aborted
      if (error.name === 'AbortError') {
        return;
      }

      // Retry logic
      if (attempt < retryAttempts) {
        console.warn(`Weather API request failed (attempt ${attempt}/${retryAttempts}), retrying...`);
        
        await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
        return fetchWeatherWithRetry(options, attempt + 1);
      }

      // Final failure after all retries
      console.error('Weather API request failed after all retries:', error);
      throw error;
    }
  }, [retryAttempts, retryDelay]);

  // Main fetch function
  const fetchWeather = useCallback(async (options: FetchWeatherOptions) => {
    return debouncedFetch(options);
  }, [debouncedFetch]);

  // Refetch weather data for all polygons
  const refetchAll = useCallback(async () => {
    const currentDataSource = dataSources.find(ds => ds.id === currentDataSourceId);
    if (!currentDataSource) return;

    const fetchPromises = polygons.map(polygon => 
      fetchWeatherForPolygon(
        polygon.id,
        polygon.geometry.centroid.lat,
        polygon.geometry.centroid.lng
      )
    );

    try {
      await Promise.allSettled(fetchPromises);
    } catch (error) {
      console.error('Failed to refetch weather data for some polygons:', error);
    }
  }, [polygons, currentDataSourceId, dataSources, fetchWeatherForPolygon]);

  // Get cached weather data
  const getCachedData = useCallback((lat: number, lng: number, parameters: string[]) => {
    const cacheKey = generateCacheKey(lat, lng, parameters);
    return weatherCache[cacheKey]?.data;
  }, [weatherCache]);

  // Auto-refresh setup
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      refreshIntervalRef.current = setInterval(() => {
        refetchAll();
      }, refreshInterval * 60 * 1000);

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, refetchAll]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  return {
    isLoading: isLoadingWeather,
    error: weatherError,
    fetchWeather,
    refetchAll,
    clearCache: clearWeatherCache,
    getCachedData
  };
}