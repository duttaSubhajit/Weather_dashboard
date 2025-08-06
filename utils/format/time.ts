import { format, addHours, startOfHour, isValid } from 'date-fns';

/**
 * Format hour index to human-readable time
 */
export function formatHourIndex(hourIndex: number, baseTime: Date = new Date()): string {
  const targetTime = addHours(startOfHour(baseTime), hourIndex);
  
  if (!isValid(targetTime)) {
    return 'Invalid time';
  }
  
  return format(targetTime, 'MMM d, HH:mm');
}

/**
 * Format time range
 */
export function formatTimeRange(startHour: number, endHour: number, baseTime: Date = new Date()): string {
  const startTime = formatHourIndex(startHour, baseTime);
  const endTime = formatHourIndex(endHour, baseTime);
  return `${startTime} - ${endTime}`;
}

/**
 * Format duration in hours to human-readable format
 */
export function formatDuration(hours: number): string {
  if (hours < 24) {
    return `${hours}h`;
  }
  
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  
  if (remainingHours === 0) {
    return `${days}d`;
  }
  
  return `${days}d ${remainingHours}h`;
}

/**
 * Get relative time description
 */
export function getRelativeTime(hourIndex: number): string {
  if (hourIndex === 0) return 'Now';
  if (hourIndex > 0) return `+${hourIndex}h`;
  return `${hourIndex}h`;
}