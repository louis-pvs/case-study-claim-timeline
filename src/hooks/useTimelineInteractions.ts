import { useCallback, useMemo, useRef, useState } from 'react';
import type { Dispatch, KeyboardEvent, MutableRefObject, SetStateAction } from 'react';
import { TimelineAction, TimelineEvent } from '../domain/timeline/types';

export interface UseTimelineInteractionsParams {
  visibleEvents: TimelineEvent[];
  onTelemetry?: (event: string, data?: Record<string, unknown>) => void;
}

export interface UseTimelineInteractionsResult {
  logTelemetry: (event: string, data?: Record<string, unknown>) => void;
  handleKeyDown: (event: KeyboardEvent<HTMLElement>, eventId: string, eventIndex: number, allActions: TimelineAction[]) => void;
  toggleDescription: (id: string) => void;
  expandedDescriptions: Set<string>;
  isDescriptionExpanded: (id: string) => boolean;
  rowRefs: MutableRefObject<Map<string, HTMLLIElement>>;
  registerRowRef: (id: string) => (node: HTMLLIElement | null) => void;
  focusedIndex: number;
  setFocusedIndex: Dispatch<SetStateAction<number>>;
}

export function useTimelineInteractions({
  visibleEvents,
  onTelemetry,
}: UseTimelineInteractionsParams): UseTimelineInteractionsResult {
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<string>>(new Set());
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  const logTelemetry = useCallback(
    (event: string, data?: Record<string, unknown>) => {
      onTelemetry?.(event, {
        ...data,
        timestamp: new Date().toISOString(),
      });
      console.log('[Timeline Telemetry]', event, data);
    },
    [onTelemetry],
  );

  const toggleDescription = useCallback(
    (id: string) => {
      setExpandedDescriptions((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          logTelemetry('description_collapsed', { eventId: id });
        } else {
          next.add(id);
          logTelemetry('description_expanded', { eventId: id });
        }
        return next;
      });
    },
    [logTelemetry],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>, eventId: string, eventIndex: number, allActions: TimelineAction[]) => {
      const visibleEventCount = visibleEvents.length;

      switch (event.key) {
        case 'ArrowDown': {
          event.preventDefault();
          if (eventIndex < visibleEventCount - 1) {
            const nextEvent = visibleEvents[eventIndex + 1];
            rowRefs.current.get(nextEvent.id)?.focus();
            setFocusedIndex(eventIndex + 1);
            logTelemetry('keyboard_navigation', { direction: 'down', eventId: nextEvent.id });
          }
          break;
        }
        case 'ArrowUp': {
          event.preventDefault();
          if (eventIndex > 0) {
            const previousEvent = visibleEvents[eventIndex - 1];
            rowRefs.current.get(previousEvent.id)?.focus();
            setFocusedIndex(eventIndex - 1);
            logTelemetry('keyboard_navigation', { direction: 'up', eventId: previousEvent.id });
          }
          break;
        }
        case 'Enter': {
          event.preventDefault();
          toggleDescription(eventId);
          break;
        }
        case ' ': {
          event.preventDefault();
          if (allActions.length > 0) {
            const primaryAction = allActions[0];
            logTelemetry('keyboard_action_triggered', {
              eventId,
              actionType: primaryAction.type,
              actionLabel: primaryAction.label,
            });

            if (primaryAction.onClick) {
              primaryAction.onClick();
            } else if (primaryAction.href) {
              window.location.href = primaryAction.href;
            }
          }
          break;
        }
      }
    },
    [logTelemetry, toggleDescription, visibleEvents],
  );

  const registerRowRef = useCallback(
    (id: string) => (node: HTMLLIElement | null) => {
      if (node) {
        rowRefs.current.set(id, node);
      } else {
        rowRefs.current.delete(id);
      }
    },
    [],
  );

  const isDescriptionExpanded = useMemo(() => {
    return (id: string) => expandedDescriptions.has(id);
  }, [expandedDescriptions]);

  return {
    logTelemetry,
    handleKeyDown,
    toggleDescription,
    expandedDescriptions,
    isDescriptionExpanded,
    rowRefs,
    registerRowRef,
    focusedIndex,
    setFocusedIndex,
  };
}
