import { useEffect, useRef, useState } from 'react';
import type { TimelineEvent } from '../../domain/timeline/types';
import { defaultTimelineEvents } from '../../domain/timeline/fixtures';
import { filterUserFacingEvents, getCurrentStepInfo } from '../../domain/timeline/utils';
import { generateSubtitle } from '../../domain/timeline/microcopy';
import { useTimelineInteractions } from '../../hooks/useTimelineInteractions';
import { TimelineStateScreen } from './TimelineStateScreen';
import { TimelineView, TimelineVisibleEventModel } from './TimelineView';

interface TimelineWidgetProps {
  events?: TimelineEvent[];
  title?: string;
  subtitle?: string;
  visibleCount?: number;
  loading?: boolean;
  error?: string;
  filterVerboseEvents?: boolean;
  onTelemetry?: (event: string, data?: Record<string, unknown>) => void;
}

const defaultEvents = defaultTimelineEvents;

export function TimelineWidget({
  events = defaultEvents,
  title = 'Timeline',
  subtitle,
  visibleCount = 12,
  loading = false,
  error,
  filterVerboseEvents = true,
  onTelemetry,
}: TimelineWidgetProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [animationKey, setAnimationKey] = useState(0);
  const [dynamicVisibleCount, setDynamicVisibleCount] = useState(3);
  const [shouldAnimateColors, setShouldAnimateColors] = useState(true);
  const [initialRenderComplete, setInitialRenderComplete] = useState(false);
  const timelineRef = useRef<HTMLUListElement>(null);
  const initialVisibleIdsRef = useRef<Set<string>>(new Set());

  const filteredEvents = filterVerboseEvents ? filterUserFacingEvents(events) : events;
  const { index: currentStepIndex, event: currentEvent } = getCurrentStepInfo(filteredEvents);

  const displaySubtitle = subtitle || (currentEvent ? generateSubtitle(currentEvent) : undefined);

  const pastEvents = filteredEvents.slice(0, currentStepIndex);
  const currentAndFutureEvents = filteredEvents.slice(currentStepIndex);

  const maxPastVisible = Math.min(dynamicVisibleCount, visibleCount, pastEvents.length);
  const visiblePastCount = isExpanded ? pastEvents.length : maxPastVisible;
  const visiblePastEvents = isExpanded ? pastEvents : pastEvents.slice(-visiblePastCount);
  const hiddenPastCount = Math.max(pastEvents.length - visiblePastCount, 0);
  const hasPastEventsToExpand = hiddenPastCount > 0;

  const visibleEventList = [...visiblePastEvents, ...currentAndFutureEvents];

  const {
    logTelemetry,
    handleKeyDown,
    toggleDescription,
    isDescriptionExpanded,
    registerRowRef,
    setFocusedIndex,
  } = useTimelineInteractions({ visibleEvents: visibleEventList, onTelemetry });

  const allCompleted = filteredEvents.every((event) => event.completed);
  const currentStepColor = allCompleted ? 'var(--success)' : 'var(--primary)';

  useEffect(() => {
    if (currentEvent && !loading) {
      const announcement = `Update: Your claim moved to '${currentEvent.title}'.`;
      setLiveAnnouncement(announcement);

      const timer = window.setTimeout(() => setLiveAnnouncement(''), 3000);
      return () => window.clearTimeout(timer);
    }
  }, [currentEvent?.id, currentStepIndex, loading]);

  useEffect(() => {
    setAnimationKey((prev) => prev + 1);
    setIsExpanded(false);
    setShouldAnimateColors(true);
  }, [events.length]);

  useEffect(() => {
    const calculateVisibleCount = () => {
      const viewportHeight = window.innerHeight;
      const estimatedItemHeight = 120;
      const reservedSpace = 300;
      const availableSpace = viewportHeight - reservedSpace;
      const maxItems = Math.floor(availableSpace / estimatedItemHeight);
      const calculated = Math.max(1, Math.min(maxItems - 1, 9));
      setDynamicVisibleCount(calculated);
    };

    calculateVisibleCount();
    window.addEventListener('resize', calculateVisibleCount);
    return () => window.removeEventListener('resize', calculateVisibleCount);
  }, []);

  useEffect(() => {
    if (!initialRenderComplete && visibleEventList.length > 0) {
      initialVisibleIdsRef.current = new Set(visibleEventList.map((event) => event.id));
      requestAnimationFrame(() => {
        setInitialRenderComplete(true);
      });
    }
  }, [initialRenderComplete, visibleEventList.length]);

  if (loading) {
    return (
      <TimelineStateScreen
        variant="loading"
        title={title}
        subtitle="Loading your timeline..."
        message="Loading timeline..."
      />
    );
  }

  if (error) {
    return (
      <TimelineStateScreen
        variant="error"
        title={title}
        subtitle="Unable to load timeline"
        errorDetails={error}
      />
    );
  }

  if (filteredEvents.length === 0) {
    return (
      <TimelineStateScreen
        variant="empty"
        title={title}
        subtitle="No updates available yet"
        message="No updates yet — we'll message you when the process starts."
      />
    );
  }

  const visibleEventModels: TimelineVisibleEventModel[] = visibleEventList.map((event, index) => {
    const absoluteIndex = isExpanded ? index : filteredEvents.indexOf(event);
    const isPast = absoluteIndex < currentStepIndex;
    const isLast = index === visibleEventList.length - 1;
    const hasSeenEvent = initialVisibleIdsRef.current.has(event.id);
    const isNewItem = initialRenderComplete && !hasSeenEvent;

    if (initialRenderComplete && !hasSeenEvent) {
      initialVisibleIdsRef.current.add(event.id);
    }
    const isNewlyUnfolded = isExpanded && isPast && index < hiddenPastCount;
    const itemStaggerDelay = isNewItem ? index * 0.08 : 0;
    const itemDuration = isNewItem ? 0.3 : 0;

    return {
      event,
      index,
      absoluteIndex,
      isLast,
      isNewItem,
      isNewlyUnfolded,
      itemStaggerDelay,
      itemDuration,
    };
  });

  const handleToggleExpanded = () => {
    const nextState = !isExpanded;
    setIsExpanded(nextState);

    if (nextState) {
      setShouldAnimateColors(false);
      const itemsToUnfold = hiddenPastCount;
      const staggerDelay = 0.08;
      const itemDuration = 0.15;
      const totalDuration = (itemsToUnfold * staggerDelay + itemDuration) * 1000;

      window.setTimeout(() => {
        setShouldAnimateColors(true);
      }, totalDuration);
    } else {
      setShouldAnimateColors(true);
    }

    logTelemetry(nextState ? 'history_expanded' : 'history_collapsed', {
      hiddenEventCount: hiddenPastCount,
      totalEventCount: filteredEvents.length,
    });
  };

  return (
    <TimelineView
      title={title}
      subtitle={subtitle}
      displaySubtitle={displaySubtitle}
      liveAnnouncement={liveAnnouncement}
      timelineRef={timelineRef}
      visibleEvents={visibleEventModels}
      currentStepIndex={currentStepIndex}
      currentStepColor={currentStepColor}
      shouldAnimateColors={shouldAnimateColors}
      hiddenPastCount={hiddenPastCount}
      hasPastEventsToExpand={hasPastEventsToExpand}
      isExpanded={isExpanded}
      onToggleExpanded={handleToggleExpanded}
      totalSteps={filteredEvents.length}
      animationKey={animationKey}
      logTelemetry={logTelemetry}
      handleKeyDown={handleKeyDown}
      toggleDescription={toggleDescription}
      isDescriptionExpanded={isDescriptionExpanded}
      registerRowRef={registerRowRef}
      setFocusedIndex={setFocusedIndex}
    />
  );
}
