import { describe, expect, it } from 'vitest';
import { formatTimestamp, filterUserFacingEvents, getCurrentStepInfo, getTimelinePhase } from './utils';
import { TimelineEvent } from './types';

const baseEvent: TimelineEvent = {
  id: 'evt-1',
  status: 'received',
  title: 'Received',
  description: 'Event description',
  timestamp: '2024-06-01T10:00:00Z',
  actor: null,
  severity: 'info',
  completed: false,
  estimated: false,
  actions: [],
};

describe('timeline utils', () => {
  it('formats timestamps with locale awareness', () => {
    const iso = '2024-06-01T10:05:00Z';
    expect(formatTimestamp(iso, 'en-GB', { timeZone: 'UTC' })).toBe('1 Jun at 10:05');
    expect(formatTimestamp(iso, 'en-US', { timeZone: 'UTC' })).toBe('Jun 1 at 10:05');
  });

  it('filters out verbose events by default', () => {
    const verboseEvent: TimelineEvent = {
      ...baseEvent,
      id: 'evt-2',
      status: 'validation_started',
    };

    const events = [baseEvent, verboseEvent];
    const filtered = filterUserFacingEvents(events);

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('evt-1');
  });

  it('retains explicitly user-facing events even if verbose', () => {
    const verboseEvent: TimelineEvent = {
      ...baseEvent,
      id: 'evt-3',
      status: 'job_completed',
      isUserFacing: true,
    };

    const filtered = filterUserFacingEvents([verboseEvent]);
    expect(filtered).toHaveLength(1);
  });

  it('returns last event when all are completed', () => {
    const completedEvents: TimelineEvent[] = [
      { ...baseEvent, id: 'evt-4', completed: true },
      { ...baseEvent, id: 'evt-5', completed: true },
    ];

    const { index, event } = getCurrentStepInfo(completedEvents);

    expect(index).toBe(1);
    expect(event?.id).toBe('evt-5');
  });

  it('returns index of first incomplete event', () => {
    const events: TimelineEvent[] = [
      { ...baseEvent, id: 'evt-6', completed: true },
      { ...baseEvent, id: 'evt-7', completed: false },
      { ...baseEvent, id: 'evt-8', completed: false },
    ];

    const { index, event } = getCurrentStepInfo(events);

    expect(index).toBe(1);
    expect(event?.id).toBe('evt-7');
  });

  it('handles empty event list', () => {
    const { index, event } = getCurrentStepInfo([]);
    expect(index).toBe(0);
    expect(event).toBeNull();
  });

  it('computes timeline phase relative to current step', () => {
    const events: TimelineEvent[] = [
      { ...baseEvent, id: 'evt-9', completed: true },
      { ...baseEvent, id: 'evt-10', completed: false },
      { ...baseEvent, id: 'evt-11', completed: false },
    ];

    const { index: currentIndex } = getCurrentStepInfo(events);

    expect(getTimelinePhase(events[0], currentIndex, 0)).toBe('past');
    expect(getTimelinePhase(events[1], currentIndex, 1)).toBe('present');
    expect(getTimelinePhase(events[2], currentIndex, 2)).toBe('future');
  });
});
