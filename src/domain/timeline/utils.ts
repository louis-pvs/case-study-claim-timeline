import { TimelineEvent, TimelinePhase } from './types';

export interface CurrentStepInfo {
  index: number;
  event: TimelineEvent | null;
}

interface FormatTimestampOptions {
  timeZone?: string;
}

export function formatTimestamp(timestamp: string, locale: string = 'en-US', options: FormatTimestampOptions = {}): string {
  const date = new Date(timestamp);

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
  });

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
  });

  const formattedDate = dateFormatter.format(date);
  const formattedTime = timeFormatter.format(date);

  return `${formattedDate} at ${formattedTime}`;
}

const VERBOSE_STATUSES = new Set([
  'validation_started',
  'validation_completed',
  'job_queued',
  'job_started',
  'job_completed',
  'internal_review',
  'system_check',
  'acknowledged',
]);

export function filterUserFacingEvents(events: TimelineEvent[]): TimelineEvent[] {
  return events.filter((event) => {
    if (event.isUserFacing === true) return true;
    if (event.isUserFacing === false) return false;

    return !VERBOSE_STATUSES.has(event.status.toLowerCase());
  });
}

export function getCurrentStepInfo(events: TimelineEvent[]): CurrentStepInfo {
  const index = events.findIndex((event) => !event.completed);
  if (index === -1) {
    const lastEvent = events.at(-1) ?? null;
    return {
      index: Math.max(events.length - 1, 0),
      event: lastEvent,
    };
  }

  return {
    index,
    event: events[index],
  };
}

export function getTimelinePhase(event: TimelineEvent, currentStepIndex: number, absoluteIndex: number): TimelinePhase {
  if (absoluteIndex < currentStepIndex) return 'past';
  if (absoluteIndex === currentStepIndex) return 'present';
  return 'future';
}
