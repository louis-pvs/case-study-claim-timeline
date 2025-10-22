import { motion } from 'motion/react';
import { Check, BellRing, Upload, ExternalLink, Info, Banknote, Hourglass, Inbox, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { formatTimestamp, getTimelinePhase } from '../../domain/timeline/utils';
import { generateDescription, getMicrocopy } from '../../domain/timeline/microcopy';
import type { TimelineAction, TimelineEvent } from '../../domain/timeline/types';
import type { KeyboardEvent } from 'react';

interface TimelineItemProps {
  event: TimelineEvent;
  index: number;
  absoluteIndex: number;
  isLast: boolean;
  isNewItem: boolean;
  isNewlyUnfolded: boolean;
  itemStaggerDelay: number;
  itemDuration: number;
  currentStepIndex: number;
  currentStepColor: string;
  shouldAnimateColors: boolean;
  isReapplyingStatusColor: boolean;
  totalSteps: number;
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

function generateContactAction(event: TimelineEvent, isCurrent: boolean): TimelineAction | null {
  if (!isCurrent) return null;

  const status = event.status.toLowerCase();

  if (event.actor && (status === 'under_review' || status === 'assigned')) {
    return {
      type: 'link',
      label: 'Contact your officer',
      href: `/claims/${event.claimId || 'unknown'}/contact?officer=${encodeURIComponent(event.actor)}`,
    };
  }

  if (event.severity === 'error') {
    return {
      type: 'link',
      label: 'Contact support',
      href: `/claims/${event.claimId || 'unknown'}/support`,
    };
  }

  return null;
}

function getStatusIcon(event: TimelineEvent, borderColor: string) {
  const status = event.status.toLowerCase();
  const iconProps = { className: 'w-4 h-4' };

  let iconColor = borderColor;
  if (event.severity === 'warning') {
    iconColor = 'var(--warning)';
  } else if (event.severity === 'error') {
    iconColor = 'var(--destructive)';
  }

  if (event.severity === 'warning' || event.severity === 'error') {
    return <BellRing {...iconProps} style={{ color: iconColor }} />;
  }

  switch (status) {
    case 'received':
      return <Inbox {...iconProps} style={{ color: iconColor }} />;
    case 'under_review':
    case 'reviewing':
      return <Search {...iconProps} style={{ color: iconColor }} />;
    case 'awaiting_documents':
    case 'awaiting_docs':
    case 'pending_documents':
      return <Upload {...iconProps} style={{ color: iconColor }} />;
    case 'settling':
    case 'processing_payment':
    case 'payment_processing':
      return <Banknote {...iconProps} style={{ color: iconColor }} />;
    case 'paid':
    case 'completed':
    case 'payment_complete':
      return <Check {...iconProps} style={{ color: iconColor }} />;
    case 'approved':
    case 'assigned':
      return <Check {...iconProps} style={{ color: iconColor }} />;
    case 'pending':
    case 'waiting':
    case 'approval_pending':
      return <Hourglass {...iconProps} style={{ color: iconColor }} />;
    default:
      return <Search {...iconProps} style={{ color: iconColor }} />;
  }
}

export function TimelineItem({
  event,
  index,
  absoluteIndex,
  isLast,
  isNewItem,
  isNewlyUnfolded,
  itemStaggerDelay,
  itemDuration,
  currentStepIndex,
  currentStepColor,
  shouldAnimateColors,
  isReapplyingStatusColor,
  totalSteps,
  logTelemetry,
  handleKeyDown,
  toggleDescription,
  isDescriptionExpanded,
  registerRowRef,
  setFocusedIndex,
}: TimelineItemProps) {
  const isCurrent = absoluteIndex === currentStepIndex;
  const isPast = absoluteIndex < currentStepIndex;
  const isFuture = absoluteIndex > currentStepIndex;
  const isCompleted = event.completed;

  const phase = getTimelinePhase(event, currentStepIndex, absoluteIndex);
  const eventMicrocopy = getMicrocopy(event, phase, {
    name: event.actor || undefined,
    date: event.estimated ? formatTimestamp(event.timestamp) : undefined,
    doc: event.documentType || undefined,
  });

  const enhancedDescription = generateDescription(
    event,
    phase,
    event.actor,
    event.estimated ? formatTimestamp(event.timestamp) : undefined,
  );

  const contactAction = generateContactAction(event, isCurrent);
  const allActions = contactAction ? [...event.actions, contactAction] : event.actions;

  let iconBgColor = 'var(--muted)';
  if (isCurrent || isPast || isCompleted) {
    iconBgColor = currentStepColor;
  }

  const nextStepIndex = absoluteIndex + 1;
  const isNextStepPastOrCurrent = nextStepIndex <= currentStepIndex;
  const lineColor = isNextStepPastOrCurrent ? currentStepColor : 'var(--muted)';

  const baseColorTransitionDuration = 0.4;
  const baseColorTransitionDelayPerIndex = 0.12;
  const colorTransitionDelay =
    shouldAnimateColors && !isReapplyingStatusColor ? index * baseColorTransitionDelayPerIndex : 0;
  const colorTransitionDuration = shouldAnimateColors
    ? isReapplyingStatusColor
      ? baseColorTransitionDuration + index * baseColorTransitionDelayPerIndex
      : baseColorTransitionDuration
    : 0;

  const isLongDescription = enhancedDescription.length > 100;
  const descriptionExpanded = isDescriptionExpanded(event.id);
  const displayDescription =
    isLongDescription && !descriptionExpanded ? `${enhancedDescription.slice(0, 100)}...` : enhancedDescription;

  const actionStateText =
    allActions.length > 0 ? `${allActions.length} action${allActions.length > 1 ? 's' : ''} available.` : 'No action required.';

  const stepNumber = absoluteIndex + 1;
  const timestampText = `${formatTimestamp(event.timestamp)}${event.estimated ? ', estimate' : ''}`;
  const ariaLabel = `Step ${stepNumber} of ${totalSteps}: ${event.title}. ${displayDescription} ${timestampText}. ${actionStateText}`;

  const titleId = `timeline-title-${event.id}`;
  const descriptionId = `timeline-desc-${event.id}`;
  const initialYOffset = isNewlyUnfolded ? -10 : isNewItem ? 10 : 0;

  return (
    <motion.li
      className="relative pb-8 last:pb-0"
      role="listitem"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-current={isCurrent ? 'step' : undefined}
      onKeyDown={(keyboardEvent) => handleKeyDown(keyboardEvent, event.id, index, allActions)}
      initial={{ opacity: 0, y: initialYOffset }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: itemDuration,
        delay: itemStaggerDelay,
        ease: 'easeOut',
      }}
      ref={registerRowRef(event.id)}
      style={{
        minHeight: '44px',
        outline: 'none',
        cursor: 'pointer',
      }}
      onFocus={() => setFocusedIndex(index)}
    >
      {!isLast && (
        <motion.div
          className="absolute w-[2px]"
          style={{
            left: '15px',
            top: '16px',
            bottom: '-20px',
            originY: 0,
          }}
          initial={{
            backgroundColor: 'var(--muted)',
            opacity: isNewlyUnfolded ? 0 : 1,
          }}
          animate={{
            backgroundColor: shouldAnimateColors ? lineColor : 'var(--muted)',
            opacity: 1,
          }}
          transition={{
            backgroundColor: {
              duration: colorTransitionDuration,
              delay: colorTransitionDelay,
              ease: 'easeInOut',
            },
            opacity: {
              duration: itemDuration,
              delay: itemStaggerDelay,
              ease: 'easeOut',
            },
          }}
          aria-hidden="true"
        />
      )}

      <div className="relative flex items-start gap-4">
        <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
          <motion.div
            className="rounded-full flex items-center justify-center z-10"
            style={{
              width: isCurrent ? '32px' : '8px',
              height: isCurrent ? '32px' : '8px',
            }}
            initial={{
              backgroundColor: isCurrent ? 'var(--card)' : 'var(--muted)',
              borderColor: 'var(--muted)',
              borderWidth: isCurrent ? '2px' : '0px',
              borderStyle: 'solid',
              opacity: isNewlyUnfolded ? 0 : 1,
            }}
            animate={{
              backgroundColor: isCurrent ? 'var(--card)' : shouldAnimateColors ? iconBgColor : 'var(--muted)',
              borderColor: shouldAnimateColors ? iconBgColor : 'var(--muted)',
              borderWidth: isCurrent ? '2px' : '0px',
              borderStyle: 'solid',
              opacity: 1,
            }}
            transition={{
              backgroundColor: {
                duration: colorTransitionDuration,
                delay: colorTransitionDelay,
                ease: 'easeInOut',
              },
              borderColor: {
                duration: colorTransitionDuration,
                delay: colorTransitionDelay,
                ease: 'easeInOut',
              },
              opacity: {
                duration: itemDuration,
                delay: itemStaggerDelay,
                ease: 'easeOut',
              },
            }}
          >
            {isCurrent && getStatusIcon(event, iconBgColor)}
          </motion.div>
        </div>

        <div className="flex-1 pt-0.5">
          {!isFuture && (
            <div className="flex items-center gap-1.5 mb-1.5">
              <time
                style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  opacity: 0.7,
                }}
                dateTime={event.timestamp}
              >
                {formatTimestamp(event.timestamp)}
              </time>
            </div>
          )}

          <h3
            id={titleId}
            style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '15px',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--card-foreground)',
              marginBottom: '4px',
            }}
          >
            {eventMicrocopy.title || event.title}
          </h3>

          <p
            id={descriptionId}
            style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '13px',
              color: 'var(--muted-foreground)',
              lineHeight: '1.5',
              marginBottom: isLongDescription || allActions.length > 0 ? '8px' : '0',
            }}
          >
            {displayDescription}
            {event.estimated && event.estimateReason && displayDescription.includes('(estimate)') && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        marginLeft: '4px',
                        verticalAlign: 'middle',
                      }}
                      onClick={() => logTelemetry('estimate_tooltip_clicked', { eventId: event.id })}
                    >
                      <Info className="w-3 h-3" style={{ color: 'var(--muted-foreground)', opacity: 0.5 }} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    style={{
                      fontFamily: 'var(--font-inter)',
                      fontSize: '12px',
                      maxWidth: '200px',
                    }}
                  >
                    {event.estimateReason}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </p>

          {isLongDescription && (
            <button
              onClick={() => toggleDescription(event.id)}
              style={{
                fontFamily: 'var(--font-inter)',
                fontSize: '12px',
                color: 'var(--primary)',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                marginBottom: allActions.length > 0 ? '8px' : '0',
              }}
            >
              {descriptionExpanded ? 'Show less' : 'Show details'}
            </button>
          )}

          {event.estimated && (
            <p
              style={{
                fontFamily: 'var(--font-inter)',
                fontSize: '12px',
                color: 'var(--muted-foreground)',
                fontStyle: 'italic',
                marginBottom: allActions.length > 0 ? '8px' : '0',
              }}
            >
              We'll notify you if this changes.
            </p>
          )}

          {allActions.length > 0 && isCurrent && (
            <div className="flex flex-wrap gap-2 mt-2">
              {allActions.map((action, actionIndex) => (
                <Button
                  key={actionIndex}
                  variant={action.type === 'upload' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    logTelemetry('cta_clicked', {
                      eventId: event.id,
                      actionType: action.type,
                      actionLabel: action.label,
                      actionHref: action.href,
                    });

                    if (action.onClick) {
                      action.onClick();
                    } else if (action.href) {
                      window.location.href = action.href;
                    }
                  }}
                  style={{
                    fontFamily: 'var(--font-inter)',
                    fontSize: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {action.type === 'link' && <ExternalLink className="w-3 h-3" />}
                  {action.type === 'upload' && <Upload className="w-3 h-3" />}
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.li>
  );
}
