import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  const [isReapplyingStatusColor, setIsReapplyingStatusColor] = useState(false);
  const [initialRenderComplete, setInitialRenderComplete] = useState(false);
  const timelineRef = useRef<HTMLUListElement>(null);
  const initialVisibleIdsRef = useRef<Set<string>>(new Set());
  const colorTransitionTimeoutRef = useRef<number | null>(null);
  const previousCurrentEventIdRef = useRef<string | null>(null);

  const filteredEvents = filterVerboseEvents ? filterUserFacingEvents(events) : events;
  const eventsSignature = filteredEvents.map((event) => event.id).join('|');
  const { index: currentStepIndex, event: currentEvent } = getCurrentStepInfo(filteredEvents);

  const displaySubtitle = subtitle || (currentEvent ? generateSubtitle(currentEvent) : undefined);
  const currentStepRequiresAction = Boolean(
    currentEvent &&
      (
        (currentEvent.actions && currentEvent.actions.length > 0) ||
        currentEvent.severity === 'warning' ||
        currentEvent.documentType
      ),
  );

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
  const isCurrentEventNew = previousCurrentEventIdRef.current !== (currentEvent?.id ?? null);
  const statusStepColor = allCompleted
    ? 'var(--success)'
    : currentStepRequiresAction
    ? 'var(--warning)'
    : 'var(--primary)';
  const shouldHoldPrimaryColor =
    !shouldAnimateColors || colorTransitionTimeoutRef.current !== null || isCurrentEventNew;
  const currentStepColor = shouldHoldPrimaryColor ? 'var(--primary)' : statusStepColor;

  useEffect(() => {
    if (currentEvent && !loading) {
      const announcement = `Update: Your claim moved to '${currentEvent.title}'.`;
      setLiveAnnouncement(announcement);

      const timer = window.setTimeout(() => setLiveAnnouncement(''), 3000);
      return () => window.clearTimeout(timer);
    }
  }, [currentEvent?.id, currentStepIndex, loading]);

  useLayoutEffect(() => {
    if (loading || !currentEvent) {
      return;
    }

    if (colorTransitionTimeoutRef.current !== null) {
      window.clearTimeout(colorTransitionTimeoutRef.current);
      colorTransitionTimeoutRef.current = null;
    }

    setShouldAnimateColors(false);
    setIsReapplyingStatusColor(false);
    colorTransitionTimeoutRef.current = window.setTimeout(() => {
      setShouldAnimateColors(true);
      setIsReapplyingStatusColor(true);
      colorTransitionTimeoutRef.current = null;
    }, 400);

    return () => {
      if (colorTransitionTimeoutRef.current !== null) {
        window.clearTimeout(colorTransitionTimeoutRef.current);
        colorTransitionTimeoutRef.current = null;
      }
    };
  }, [currentEvent?.id, loading]);

  useEffect(() => {
    if (!isReapplyingStatusColor) {
      return;
    }
    const resetId = window.setTimeout(() => {
      setIsReapplyingStatusColor(false);
    }, 0);

    return () => window.clearTimeout(resetId);
  }, [isReapplyingStatusColor]);

  useEffect(() => {
    previousCurrentEventIdRef.current = currentEvent?.id ?? null;
  }, [currentEvent?.id]);

  useEffect(() => {
    initialVisibleIdsRef.current = new Set();
    setInitialRenderComplete(false);
    setAnimationKey((prev) => prev + 1);
    setIsExpanded(false);
    setShouldAnimateColors(true);
  }, [eventsSignature]);

  useEffect(() => {
    const calculateVisibleCount = () => {
      const viewport = window.visualViewport;
      const viewportHeight = viewport ? viewport.height : window.innerHeight;
      const topOffset = timelineRef.current
        ? Math.max(timelineRef.current.getBoundingClientRect().top, 0)
        : 0;
      const effectiveViewportHeight = viewportHeight;
      const bottomPadding = 112;
      const availableSpace = Math.max(
        0,
        effectiveViewportHeight - topOffset - bottomPadding,
      );
      const estimatedItemHeight = 112;
      const maxItems = Math.floor(availableSpace / estimatedItemHeight);
      const calculated = Math.max(1, Math.min(9, maxItems > 1 ? maxItems - 1 : maxItems));
      setDynamicVisibleCount(calculated);
    };

    const handleResize = () => {
      window.requestAnimationFrame(calculateVisibleCount);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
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
    const itemStaggerDelay = isNewItem ? index * 0.12 : 0;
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
      if (colorTransitionTimeoutRef.current !== null) {
        window.clearTimeout(colorTransitionTimeoutRef.current);
        colorTransitionTimeoutRef.current = null;
      }

      setShouldAnimateColors(false);
      setIsReapplyingStatusColor(false);
      const itemsToUnfold = hiddenPastCount;
      const staggerDelay = 0.08;
      const itemDuration = 0.15;
      const totalDuration = (itemsToUnfold * staggerDelay + itemDuration) * 1000;

      colorTransitionTimeoutRef.current = window.setTimeout(() => {
        setShouldAnimateColors(true);
        setIsReapplyingStatusColor(true);
        colorTransitionTimeoutRef.current = null;
      }, totalDuration);
    } else {
      if (colorTransitionTimeoutRef.current !== null) {
        window.clearTimeout(colorTransitionTimeoutRef.current);
        colorTransitionTimeoutRef.current = null;
      }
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
      isReapplyingStatusColor={isReapplyingStatusColor}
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
