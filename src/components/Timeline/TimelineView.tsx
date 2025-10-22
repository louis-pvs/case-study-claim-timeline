import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { TimelineHeader } from './TimelineHeader';
import { TimelineItem } from './TimelineItem';
import { Button } from '../ui/button';
import type { TimelineAction, TimelineEvent } from '../../domain/timeline/types';
import type { KeyboardEvent } from 'react';

export interface TimelineVisibleEventModel {
  event: TimelineEvent;
  index: number;
  absoluteIndex: number;
  isLast: boolean;
  isNewItem: boolean;
  isNewlyUnfolded: boolean;
  itemStaggerDelay: number;
  itemDuration: number;
}

interface TimelineViewProps {
  title: string;
  subtitle?: string;
  displaySubtitle?: string;
  liveAnnouncement: string;
  timelineRef: React.RefObject<HTMLUListElement>;
  visibleEvents: TimelineVisibleEventModel[];
  currentStepIndex: number;
  currentStepColor: string;
  shouldAnimateColors: boolean;
  isReapplyingStatusColor: boolean;
  hiddenPastCount: number;
  hasPastEventsToExpand: boolean;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  totalSteps: number;
  animationKey: number;
  logTelemetry: (event: string, data?: Record<string, unknown>) => void;
  handleKeyDown: (
    event: KeyboardEvent<HTMLElement>,
    eventId: string,
    eventIndex: number,
    allActions: TimelineAction[],
  ) => void;
  toggleDescription: (id: string) => void;
  isDescriptionExpanded: (id: string) => boolean;
  registerRowRef: (id: string) => (node: HTMLLIElement | null) => void;
  setFocusedIndex: (index: number) => void;
}

export function TimelineView({
  title,
  subtitle,
  displaySubtitle,
  liveAnnouncement,
  timelineRef,
  visibleEvents,
  currentStepIndex,
  currentStepColor,
  shouldAnimateColors,
  isReapplyingStatusColor,
  hiddenPastCount,
  hasPastEventsToExpand,
  isExpanded,
  onToggleExpanded,
  totalSteps,
  animationKey,
  logTelemetry,
  handleKeyDown,
  toggleDescription,
  isDescriptionExpanded,
  registerRowRef,
  setFocusedIndex,
}: TimelineViewProps) {
  return (
    <article
      className="w-full max-w-md bg-card text-card-foreground p-8"
      style={{
        boxShadow: 'var(--elevation-sm)',
        borderRadius: 'var(--radius-lg)',
      }}
      aria-label="Timeline widget"
    >
      <TimelineHeader title={title} subtitle={displaySubtitle ?? subtitle} />

      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: 0,
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          border: 0,
        }}
      >
        {liveAnnouncement}
      </div>

      <nav aria-label="Claim timeline">
        <ul
          ref={timelineRef}
          className="space-y-6"
          style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
          }}
        >
          <AnimatePresence>
            {hasPastEventsToExpand && (
              <motion.li
                key="timeline-expand"
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="relative pb-8"
              >
                <motion.div
                  className="absolute w-[2px]"
                  style={{
                    left: '15px',
                    top: '16px',
                    bottom: '-20px',
                    originY: 0,
                  }}
                  initial={{ backgroundColor: 'var(--muted)', opacity: 0 }}
                  animate={{ backgroundColor: currentStepColor, opacity: 1 }}
                  transition={{
                    backgroundColor: { duration: 0.4, ease: 'easeInOut' },
                    opacity: { duration: 0.2, ease: 'easeOut' },
                  }}
                  aria-hidden="true"
                />
                <div className="relative flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                    <motion.div
                      className="rounded-full flex items-center justify-center z-10"
                      style={{ width: '8px', height: '8px' }}
                      initial={{ backgroundColor: 'var(--muted)' }}
                      animate={{ backgroundColor: currentStepColor }}
                      transition={{ duration: 0.4, ease: 'easeInOut' }}
                    />
                  </div>

                  <div className="flex-1 pt-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={onToggleExpanded}
                      className="flex items-center gap-1.5 -ml-2"
                      style={{
                        fontFamily: 'var(--font-inter)',
                        fontSize: '12px',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: 'currentColor',
                      }}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          Collapse history
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          Older events ({hiddenPastCount})
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </motion.li>
            )}

            {visibleEvents.map((model) => (
              <TimelineItem
                key={`${animationKey}-${model.index}-${model.event.id}`}
                event={model.event}
                index={model.index}
                absoluteIndex={model.absoluteIndex}
                isLast={model.isLast}
                isNewItem={model.isNewItem}
                isNewlyUnfolded={model.isNewlyUnfolded}
                itemStaggerDelay={model.itemStaggerDelay}
                itemDuration={model.itemDuration}
                currentStepIndex={currentStepIndex}
                currentStepColor={currentStepColor}
                shouldAnimateColors={shouldAnimateColors}
                isReapplyingStatusColor={isReapplyingStatusColor}
                totalSteps={totalSteps}
                logTelemetry={logTelemetry}
                handleKeyDown={handleKeyDown}
                toggleDescription={toggleDescription}
                isDescriptionExpanded={isDescriptionExpanded}
                registerRowRef={registerRowRef}
                setFocusedIndex={setFocusedIndex}
              />
            ))}
          </AnimatePresence>
        </ul>
      </nav>
    </article>
  );
}
