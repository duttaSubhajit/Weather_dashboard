import { WeatherCache,  OpenMeteoResponse } from '@/store/types/weather';
import { CacheOptions } from '@/store/types';


const DEFAULT_CACHE_OPTIONS: CacheOptions = {
  ttl: 60, // 1 hour in minutes
  maxSize: 100, // Maximum number of cached entries
  strategy: 'lru' // Least Recently Used
};

/**
 * Generate cache key for weather data
 */
export function generateCacheKey(latitude: number, longitude: number, parameters: string[]): string {
  const lat = latitude.toFixed(4);
  const lng = longitude.toFixed(4);
  const params = parameters.sort().join(',');
  return `weather_${lat}_${lng}_${params}`;
}

/**
 * Weather cache manager class
 */
export class WeatherCacheManager {
  private cache: WeatherCache = {};
  private accessOrder: string[] = [];
  private options: CacheOptions;

  constructor(options: Partial<CacheOptions> = {}) {
    this.options = { ...DEFAULT_CACHE_OPTIONS, ...options };
  }

  /**
   * Get cached weather data
   */
  get(cacheKey: string): OpenMeteoResponse | null {
    const entry = this.cache[cacheKey];
    
    if (!entry) {
      return null;
    }

    // Check if cache entry is expired
    if (this.isExpired(entry)) {
      this.remove(cacheKey);
      return null;
    }

    // Update access order for LRU
    this.updateAccessOrder(cacheKey);
    
    return entry.data;
  }

  /**
   * Set weather data in cache
   */
  set(cacheKey: string, data: OpenMeteoResponse): void {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.options.ttl * 60 * 1000);

    // Remove oldest entries if cache is full
    if (Object.keys(this.cache).length >= this.options.maxSize) {
      this.evictOldest();
    }

    this.cache[cacheKey] = {
      data,
      lastFetch: now,
      expiresAt,
      isStale: false
    };

    this.updateAccessOrder(cacheKey);
  }

  /**
   * Remove entry from cache
   */
  remove(cacheKey: string): void {
    delete this.cache[cacheKey];
    this.accessOrder = this.accessOrder.filter(key => key !== cacheKey);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache = {};
    this.accessOrder = [];
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number;
    hitRate: number;
    oldestEntry: Date | null;
    newestEntry: Date | null;
  } {
    const entries = Object.values(this.cache);
    const size = entries.length;
    
    if (size === 0) {
      return {
        size: 0,
        hitRate: 0,
        oldestEntry: null,
        newestEntry: null
      };
    }

    const dates = entries.map(entry => entry.lastFetch);
    const oldestEntry = new Date(Math.min(...dates.map(d => d.getTime())));
    const newestEntry = new Date(Math.max(...dates.map(d => d.getTime())));

    return {
      size,
      hitRate: 0, // Would need to track hits/misses for accurate calculation
      oldestEntry,
      newestEntry
    };
  }

  /**
   * Check if cache entry is expired
   */
  private isExpired(entry: WeatherCache[string]): boolean {
    return new Date() > entry.expiresAt;
  }

  /**
   * Update access order for LRU strategy
   */
  private updateAccessOrder(cacheKey: string): void {
    // Remove from current position
    this.accessOrder = this.accessOrder.filter(key => key !== cacheKey);
    // Add to end (most recently used)
    this.accessOrder.push(cacheKey);
  }

  /**
   * Evict oldest entry based on strategy
   */
  private evictOldest(): void {
    if (this.accessOrder.length === 0) return;

    let keyToRemove: string;

    switch (this.options.strategy) {
      case 'lru':
        keyToRemove = this.accessOrder[0]; // Least recently used
        break;
      case 'fifo':
        // Find oldest by lastFetch date
        const entries = Object.entries(this.cache);
        entries.sort(([, a], [, b]) => a.lastFetch.getTime() - b.lastFetch.getTime());
        keyToRemove = entries[0][0];
        break;
      case 'ttl':
        // Find entry closest to expiration
        const entriesByTTL = Object.entries(this.cache);
        entriesByTTL.sort(([, a], [, b]) => a.expiresAt.getTime() - b.expiresAt.getTime());
        keyToRemove = entriesByTTL[0][0];
        break;
      default:
        keyToRemove = this.accessOrder[0];
    }

    this.remove(keyToRemove);
  }
}

// Create singleton cache manager instance
export const weatherCache = new WeatherCacheManager();