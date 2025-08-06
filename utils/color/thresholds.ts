import { ColorThreshold, DataSource } from '@/store/types/dataSource';

/**
 * Apply color threshold logic to a numeric value
 */
export function applyThresholdColor(value: number, thresholds: ColorThreshold[]): string {
  // Sort thresholds by min value to ensure proper evaluation
  const sortedThresholds = [...thresholds].sort((a, b) => a.min - b.min);
  
  for (const threshold of sortedThresholds) {
    if (value >= threshold.min && (threshold.max === Infinity || value < threshold.max)) {
      return threshold.color;
    }
  }
  
  // Return default gray if no threshold matches
  return '#6b7280';
}

/**
 * Get threshold label for a given value
 */
export function getThresholdLabel(value: number, thresholds: ColorThreshold[]): string {
  const sortedThresholds = [...thresholds].sort((a, b) => a.min - b.min);
  
  for (const threshold of sortedThresholds) {
    if (value >= threshold.min && (threshold.max === Infinity || value < threshold.max)) {
      return threshold.label;
    }
  }
  
  return 'Unknown';
}

/**
 * Generate color palette for data visualization
 */
export function generateColorPalette(
  startColor: string, 
  endColor: string, 
  steps: number
): string[] {
  const start = hexToRgb(startColor);
  const end = hexToRgb(endColor);
  
  if (!start || !end) {
    throw new Error('Invalid color format');
  }
  
  const colors: string[] = [];
  
  for (let i = 0; i < steps; i++) {
    const ratio = i / (steps - 1);
    const r = Math.round(start.r + (end.r - start.r) * ratio);
    const g = Math.round(start.g + (end.g - start.g) * ratio);
    const b = Math.round(start.b + (end.b - start.b) * ratio);
    
    colors.push(rgbToHex(r, g, b));
  }
  
  return colors;
}

/**
 * Convert hex color to RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

/**
 * Convert RGB to hex color
 */
function rgbToHex(r: number, g: number, b: number): string {
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Validate threshold configuration
 */
export function validateThresholds(thresholds: ColorThreshold[]): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (thresholds.length === 0) {
    errors.push('At least one threshold is required');
    return { isValid: false, errors };
  }
  
  // Check for overlapping ranges
  const sortedThresholds = [...thresholds].sort((a, b) => a.min - b.min);
  
  for (let i = 0; i < sortedThresholds.length - 1; i++) {
    const current = sortedThresholds[i];
    const next = sortedThresholds[i + 1];
    
    if (current.max > next.min) {
      errors.push(`Threshold "${current.label}" overlaps with "${next.label}"`);
    }
    
    if (current.min >= current.max && current.max !== Infinity) {
      errors.push(`Threshold "${current.label}" has invalid range (min >= max)`);
    }
  }
  
  // Check for valid colors
  thresholds.forEach(threshold => {
    if (!isValidHexColor(threshold.color)) {
      errors.push(`Invalid color format for threshold "${threshold.label}"`);
    }
  });
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Check if a string is a valid hex color
 */
function isValidHexColor(color: string): boolean {
  return /^#([0-9A-F]{3}){1,2}$/i.test(color);
}