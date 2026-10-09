export const formatDate = (
  dateString?: string | Date | null,
  options?: { showTime?: boolean; format?: 'short' | 'medium' | 'long' }
): string => {
  if (!dateString) return 'N/A';

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';

    const showTime = options?.showTime ?? false;
    const format = options?.format ?? 'medium';

    if (format === 'short') {
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      });
    }

    if (format === 'long') {
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        ...(showTime && {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      });
    }

    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(showTime && {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    });
  } catch {
    return 'N/A';
  }
};

export const formatTime = (timeString?: string | Date | null): string => {
  if (!timeString) return '';
  try {
    const date = typeof timeString === 'string' && !timeString.includes('T')
      ? new Date(`1970-01-01T${timeString}`)
      : new Date(timeString);
    if (isNaN(date.getTime())) return timeString.toString();

    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return timeString?.toString() || '';
  }
};

export const formatTimeRemaining = (seconds: number): string => {
  if (seconds <= 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const getRelativeTime = (dateString?: string | Date | null): string => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(date, { format: 'short' });
  } catch {
    return '';
  }
};
