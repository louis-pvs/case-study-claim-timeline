import { motion, AnimatePresence } from 'motion/react';
import { Check, AlertTriangle, Upload, ExternalLink, ChevronDown, ChevronUp, Loader2, Search, Banknote, Hourglass, Inbox, Info } from 'lucide-react';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { useState, useRef, useEffect } from 'react';

// Timeline event data structure
export interface TimelineAction {
  type: 'link' | 'upload' | 'button';
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface TimelineEvent {
  id: string;
  status: string;
  title: string;
  description: string;
  timestamp: string;
  actor: string | null;
  actorRole?: string | null; // Optional role for the actor
  severity: 'info' | 'warning' | 'success' | 'error';
  completed: boolean;
  estimated: boolean;
  estimateReason?: string; // Optional: explanation for estimated dates
  documentType?: string; // For "awaiting docs" events
  claimId?: string; // For contact support
  actions: TimelineAction[];
  isUserFacing?: boolean; // Optional: flag to indicate if event should be shown to user
}

interface TimelineWidgetProps {
  events?: TimelineEvent[];
  title?: string;
  subtitle?: string;
  visibleCount?: number; // Default to 12 per feedback
  loading?: boolean;
  error?: string;
  filterVerboseEvents?: boolean; // Filter out non-user-facing events
  onTelemetry?: (event: string, data?: Record<string, unknown>) => void; // Telemetry callback
}

// Default mock data
const defaultEvents: TimelineEvent[] = [
  {
    id: 'evt-20250110-rcv',
    status: 'received',
    title: 'Received',
    description: 'Your claim is in the queue.',
    timestamp: '2025-01-10T10:42:00Z',
    actor: null,
    severity: 'info',
    completed: true,
    estimated: false,
    actions: [],
  },
  {
    id: 'evt-20250112-review',
    status: 'under_review',
    title: 'Under review',
    description: 'We are checking documents and policy details.',
    timestamp: '2025-01-12T13:24:00Z',
    actor: 'Officer Maya K.',
    severity: 'info',
    completed: true,
    estimated: false,
    actions: [],
  },
  {
    id: 'evt-20250114-awaitdocs',
    status: 'awaiting_documents',
    title: 'Awaiting documents',
    description: 'Please upload the receipt to avoid delay.',
    timestamp: '2025-01-14T09:15:00Z',
    actor: null,
    severity: 'warning',
    completed: false,
    estimated: false,
    documentType: 'the receipt',
    actions: [
      {
        type: 'upload',
        label: 'Upload documents',
        href: '/claims/123/upload',
      },
    ],
  },
  {
    id: 'evt-20250118-settling',
    status: 'settling',
    title: 'Settling',
    description: 'Payments are being prepared. Expected 2025-01-25 (estimate).',
    timestamp: '2025-01-18T14:30:00Z',
    actor: 'Payments team',
    severity: 'info',
    completed: false,
    estimated: true,
    estimateReason: 'Payment processing is delayed due to a high volume of claims.',
    actions: [],
  },
  {
    id: 'evt-20250125-paid',
    status: 'paid',
    title: 'Paid',
    description: 'Payment completed. Provide feedback.',
    timestamp: '2025-01-25T16:00:00Z',
    actor: null,
    severity: 'success',
    completed: false,
    estimated: false,
    actions: [
      {
        type: 'link',
        label: 'Provide feedback',
        href: '/claims/123/feedback',
      },
    ],
  },
];

// Helper to format timestamp with localization support
function formatTimestamp(timestamp: string, locale: string = 'en-US'): string {
  const date = new Date(timestamp);
  
  // Use Intl.DateTimeFormat for proper localization
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  });
  
  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  
  const formattedDate = dateFormatter.format(date);
  const formattedTime = timeFormatter.format(date);
  
  return `${formattedDate} at ${formattedTime}`;
}

// Helper to filter out verbose backend events
function filterUserFacingEvents(events: TimelineEvent[]): TimelineEvent[] {
  return events.filter(event => {
    // If explicitly marked as user-facing, include it
    if (event.isUserFacing === true) return true;
    
    // If explicitly marked as not user-facing, exclude it
    if (event.isUserFacing === false) return false;
    
    // Default filtering logic: exclude verbose backend statuses
    const verboseStatuses = [
      'validation_started',
      'validation_completed',
      'job_queued',
      'job_started',
      'job_completed',
      'internal_review',
      'system_check',
      'acknowledged', // System acknowledgment is often noise
    ];
    
    return !verboseStatuses.includes(event.status.toLowerCase());
  });
}

// Helper to get current step info
function getCurrentStepInfo(events: TimelineEvent[]): { index: number; event: TimelineEvent | null } {
  const index = events.findIndex(event => !event.completed);
  return {
    index: index === -1 ? events.length - 1 : index,
    event: index === -1 
      ? (events.length > 0 ? events[events.length - 1] : null)
      : events[index],
  };
}

// ============================================================================
// MICROCOPY LIBRARY: Past / Present / Future Variants
// ============================================================================

type TimelinePhase = 'past' | 'present' | 'future';

interface MicrocopyVariants {
  title: string;
  description: string;
  ctaLabel?: string;
}

// Helper to get the timeline phase for an event
function getTimelinePhase(event: TimelineEvent, currentStepIndex: number, absoluteIndex: number): TimelinePhase {
  if (absoluteIndex < currentStepIndex) return 'past';
  if (absoluteIndex === currentStepIndex) return 'present';
  return 'future';
}

// Main microcopy mapping function
function getMicrocopy(
  event: TimelineEvent, 
  phase: TimelinePhase,
  replacements?: { name?: string; date?: string; doc?: string; n?: number }
): MicrocopyVariants {
  const status = event.status.toLowerCase();
  const r = replacements || {};
  
  // Default microcopy structure
  const microcopy: Record<string, Record<TimelinePhase, MicrocopyVariants>> = {
    submitted: {
      past: {
        title: 'Submitted',
        description: 'Your claim was submitted.',
      },
      present: {
        title: 'Submitted',
        description: 'Your claim has been submitted.',
      },
      future: {
        title: 'Submitted',
        description: 'Your claim will be submitted.',
      },
    },
    received: {
      past: {
        title: 'Received',
        description: 'We received your claim.',
      },
      present: {
        title: 'Received',
        description: 'Your claim is in the queue.',
      },
      future: {
        title: 'Received',
        description: 'We will receive your claim.',
      },
    },
    assigned: {
      past: {
        title: r.name ? `Assigned to ${r.name}` : 'Assigned',
        description: r.name ? `Assigned to ${r.name} — handling your case.` : 'Your claim was assigned.',
      },
      present: {
        title: r.name ? `Assigned to ${r.name}` : 'Assigned',
        description: r.name ? `Assigned to ${r.name} — handling your case.` : 'Your claim has been assigned.',
        ctaLabel: 'Contact your officer',
      },
      future: {
        title: 'Assigned',
        description: r.name ? `Will be assigned to ${r.name} once reviewed.` : 'Your claim will be assigned.',
      },
    },
    under_review: {
      past: {
        title: 'Reviewed',
        description: r.name ? `${r.name} reviewed your claim.` : 'Your claim was reviewed.',
      },
      present: {
        title: 'Under review',
        description: r.name ? `${r.name} is reviewing your claim.` : 'We are checking documents and policy details.',
        ctaLabel: 'Contact your officer',
      },
      future: {
        title: 'Under review',
        description: 'Your claim will be reviewed.',
      },
    },
    awaiting_documents: {
      past: {
        title: 'Awaiting documents',
        description: r.doc ? `We asked for ${r.doc}.` : 'We requested documents.',
      },
      present: {
        title: 'Awaiting documents',
        description: r.doc ? `Please upload ${r.doc} to avoid delay.` : 'Please upload the required documents to avoid delay.',
        ctaLabel: 'Upload documents',
      },
      future: {
        title: 'Awaiting documents',
        description: r.doc ? `We will need ${r.doc}.` : 'Documents will be required.',
      },
    },
    awaiting_docs: {
      past: {
        title: 'Awaiting documents',
        description: r.doc ? `We asked for ${r.doc}.` : 'We requested documents.',
      },
      present: {
        title: 'Awaiting documents',
        description: r.doc ? `Please upload ${r.doc} to avoid delay.` : 'Please upload the required documents to avoid delay.',
        ctaLabel: 'Upload documents',
      },
      future: {
        title: 'Awaiting documents',
        description: r.doc ? `We will need ${r.doc}.` : 'Documents will be required.',
      },
    },
    investigation_started: {
      past: {
        title: 'Investigation started',
        description: 'Investigation was completed.',
      },
      present: {
        title: 'Investigation in progress',
        description: 'Investigation is underway.',
      },
      future: {
        title: 'Investigation',
        description: 'Investigation will begin once documents are verified.',
      },
    },
    settling: {
      past: {
        title: 'Payment completed',
        description: r.date ? `Payment was completed on ${r.date}.` : 'Payment was completed.',
      },
      present: {
        title: 'Settling',
        description: r.date ? `Payment is being prepared. Expected ${r.date} (estimate).` : 'Payments are being prepared.',
      },
      future: {
        title: 'Settling',
        description: r.date ? `Payment will be completed on ${r.date} (estimate).` : 'Payment will be processed.',
      },
    },
    processing_payment: {
      past: {
        title: 'Payment completed',
        description: 'Payment was completed.',
      },
      present: {
        title: 'Settling',
        description: r.date ? `Expected ${r.date} (estimate).` : 'No action needed right now.',
      },
      future: {
        title: 'Settling',
        description: 'Payment will be processed.',
      },
    },
    paid: {
      past: {
        title: 'Paid',
        description: 'Payment completed.',
        ctaLabel: 'Feedback provided',
      },
      present: {
        title: 'Paid',
        description: 'Payment completed. Provide feedback.',
        ctaLabel: 'Provide feedback',
      },
      future: {
        title: 'Paid',
        description: r.date ? `Payment expected on ${r.date}.` : 'Payment will be processed.',
      },
    },
    approved: {
      past: {
        title: 'Approved',
        description: 'Your claim was approved.',
      },
      present: {
        title: 'Approved',
        description: 'Your claim has been approved.',
      },
      future: {
        title: 'Approved',
        description: 'Your claim will be approved pending review.',
      },
    },
    auto_approved: {
      past: {
        title: 'Auto-approved',
        description: 'Your claim was auto-approved.',
      },
      present: {
        title: 'Auto-check in progress',
        description: 'Automated verification in progress.',
      },
      future: {
        title: 'Auto-check',
        description: 'Automatic verification will be performed.',
      },
    },
  };

  // Return the microcopy for the given status and phase, or fallback to a generic version
  if (microcopy[status]) {
    return microcopy[status][phase];
  }

  // Fallback: generate generic microcopy based on phase
  const titleCase = event.title || status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  
  return {
    past: {
      title: titleCase,
      description: event.description || 'This step was completed.',
    },
    present: {
      title: titleCase,
      description: event.description || 'This step is in progress.',
    },
    future: {
      title: titleCase,
      description: event.description || 'This step will be completed.',
    },
  }[phase];
}

// Helper to generate description using microcopy
function generateDescription(
  event: TimelineEvent, 
  phase: TimelinePhase,
  actor?: string | null,
  estimatedDate?: string
): string {
  const status = event.status.toLowerCase();
  
  // Build replacements object
  const replacements: { name?: string; date?: string; doc?: string } = {};
  
  if (actor) {
    replacements.name = actor;
  }
  
  if (event.estimated && estimatedDate) {
    replacements.date = estimatedDate;
  }
  
  if (event.documentType) {
    replacements.doc = event.documentType;
  }
  
  // Get microcopy
  const microcopy = getMicrocopy(event, phase, replacements);
  
  return microcopy.description;
}

// Helper to generate subtitle based on current status using microcopy
function generateSubtitle(currentEvent: TimelineEvent | null): string {
  if (!currentEvent) return '';
  
  // Current event is always in the "present" phase for subtitle purposes
  const phase: TimelinePhase = 'present';
  const status = currentEvent.status.toLowerCase();
  
  // Build replacements
  const replacements: { name?: string; date?: string; doc?: string } = {};
  
  if (currentEvent.actor) {
    replacements.name = currentEvent.actor;
  }
  
  if (currentEvent.estimated) {
    replacements.date = formatTimestamp(currentEvent.timestamp);
  }
  
  if (currentEvent.documentType) {
    replacements.doc = currentEvent.documentType;
  }
  
  // Get microcopy
  const microcopy = getMicrocopy(currentEvent, phase, replacements);
  
  // Special handling for specific statuses to provide more context
  switch (status) {
    case 'awaiting_documents':
    case 'awaiting_docs':
      return 'Action required: Please upload documents.';
    case 'under_review':
      return microcopy.description;
    case 'settling':
      return 'Your claim is at the final stage. Payment is being prepared.';
    case 'paid':
      return 'Your claim has been completed.';
    default:
      return microcopy.description;
  }
}

// Helper to generate contact CTA
function generateContactAction(event: TimelineEvent, isCurrent: boolean): TimelineAction | null {
  // Only show contact actions on the current step
  if (!isCurrent) return null;
  
  const status = event.status.toLowerCase();
  
  // If there's an assigned officer, allow contacting them
  if (event.actor && (status === 'under_review' || status === 'assigned')) {
    return {
      type: 'link',
      label: 'Contact your officer',
      href: `/claims/${event.claimId || 'unknown'}/contact?officer=${encodeURIComponent(event.actor)}`,
    };
  }
  
  // For error states, show contact support
  if (event.severity === 'error') {
    return {
      type: 'link',
      label: 'Contact support',
      href: `/claims/${event.claimId || 'unknown'}/support`,
    };
  }
  
  return null;
}

// Helper to get the appropriate icon for the current step
function getStatusIcon(event: TimelineEvent, borderColor: string) {
  const status = event.status.toLowerCase();
  const iconProps = { className: "w-4 h-4" };
  
  // Determine icon color based on severity
  let iconColor = borderColor;
  if (event.severity === 'warning') {
    iconColor = 'var(--warning)';
  } else if (event.severity === 'error') {
    iconColor = 'var(--destructive)';
  }
  
  // Priority 1: Check severity first
  if (event.severity === 'warning') {
    return <AlertTriangle {...iconProps} style={{ color: iconColor }} />;
  }
  if (event.severity === 'error') {
    return <AlertTriangle {...iconProps} style={{ color: iconColor }} />;
  }
  
  // Priority 2: Check status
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
      return <Check {...iconProps} style={{ color: iconColor }} />;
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

export function TimelineWidget({
  events = defaultEvents,
  title = 'Timeline',
  subtitle,
  visibleCount = 12, // Changed from 4 to 12
  loading = false,
  error,
  filterVerboseEvents = true, // Default to filtering
  onTelemetry,
}: TimelineWidgetProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<string>>(new Set());
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [animationKey, setAnimationKey] = useState(0);
  const [dynamicVisibleCount, setDynamicVisibleCount] = useState(3); // Default to 3 previous items
  const [isUnfolding, setIsUnfolding] = useState(false);
  const [shouldAnimateColors, setShouldAnimateColors] = useState(true); // Start true for initial load
  const [initialRenderComplete, setInitialRenderComplete] = useState(false);
  const timelineRef = useRef<HTMLUListElement>(null);
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const initialVisibleIdsRef = useRef<Set<string>>(new Set());

  // Filter events if enabled
  const filteredEvents = filterVerboseEvents ? filterUserFacingEvents(events) : events;
  
  const currentStepInfo = getCurrentStepInfo(filteredEvents);
  const currentStepIndex = currentStepInfo.index;
  const currentEvent = currentStepInfo.event;
  
  // Generate dynamic subtitle based on current status
  const displaySubtitle = subtitle || (currentEvent ? generateSubtitle(currentEvent) : '');
  
  // Separate events into past, current, and future
  const pastEvents = filteredEvents.slice(0, currentStepIndex);
  const currentAndFutureEvents = filteredEvents.slice(currentStepIndex);
  
  // Determine how many past events to show (when not expanded)
  const visiblePastCount = isExpanded ? pastEvents.length : Math.min(dynamicVisibleCount, pastEvents.length);
  const visiblePastEvents = isExpanded ? pastEvents : pastEvents.slice(-visiblePastCount);
  const hiddenPastCount = pastEvents.length - visiblePastCount;
  
  // Always show current and future events
  const visibleEvents = [...visiblePastEvents, ...currentAndFutureEvents];
  const hasPastEventsToExpand = hiddenPastCount > 0;

  // Telemetry helper
  const logTelemetry = (event: string, data?: Record<string, unknown>) => {
    if (onTelemetry) {
      onTelemetry(event, {
        ...data,
        timestamp: new Date().toISOString(),
      });
    }
    // Also log to console for debugging
    console.log('[Timeline Telemetry]', event, data);
  };

  // Check if all events are completed
  const allCompleted = filteredEvents.every(event => event.completed);

  // Determine the current step's status color based on severity
  let currentStepColor = 'var(--primary)'; // Default to indigo
  
  // If everything is completed, use green for the entire timeline
  if (allCompleted) {
    currentStepColor = 'var(--success)';
  }

  // Detect if current event changes (for live announcements)
  useEffect(() => {
    if (currentEvent && !loading) {
      const announcement = `Update: Your claim moved to '${currentEvent.title}'.`;
      setLiveAnnouncement(announcement);
      
      // Clear announcement after 3 seconds to prevent repeated announcements
      const timer = setTimeout(() => setLiveAnnouncement(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [currentStepIndex, currentEvent?.id, loading]);

  // Reset animation when events change (tab change)
  useEffect(() => {
    setAnimationKey(prev => prev + 1);
    setIsExpanded(false); // Reset to folded state on tab change
    setShouldAnimateColors(true); // Re-enable color animations on tab change
  }, [events.length]);

  // Calculate dynamic visible count based on viewport height
  useEffect(() => {
    const calculateVisibleCount = () => {
      const viewportHeight = window.innerHeight;
      // Estimate: ~120px per timeline item (including padding, actions, etc.)
      const estimatedItemHeight = 120;
      // Reserve space for header (~150px), button (~50px), and padding (~100px)
      const reservedSpace = 300;
      const availableSpace = viewportHeight - reservedSpace;
      
      // Calculate how many items can fit
      const maxItems = Math.floor(availableSpace / estimatedItemHeight);
      
      // Subtract 1 to position current step higher/more centered in viewport
      // Ensure at least 1 item is visible, max 9
      const calculated = Math.max(1, Math.min(maxItems - 1, 9));
      setDynamicVisibleCount(calculated);
    };

    calculateVisibleCount();
    window.addEventListener('resize', calculateVisibleCount);
    return () => window.removeEventListener('resize', calculateVisibleCount);
  }, []);

  // Track initial render completion and capture initial visible IDs
  useEffect(() => {
    if (!initialRenderComplete && visibleEvents.length > 0) {
      // Capture the initial visible event IDs
      const initialIds = new Set(visibleEvents.map(e => e.id));
      initialVisibleIdsRef.current = initialIds;
      
      // Mark initial render as complete after a short delay
      requestAnimationFrame(() => {
        setInitialRenderComplete(true);
      });
    }
  }, [visibleEvents.length]); // Only run when visibleEvents.length changes

  // Keyboard navigation handler
  const handleKeyDown = (e: React.KeyboardEvent, eventId: string, eventIndex: number, allActions: TimelineAction[]) => {
    const visibleEventCount = visibleEvents.length;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (eventIndex < visibleEventCount - 1) {
          const nextEvent = visibleEvents[eventIndex + 1];
          rowRefs.current.get(nextEvent.id)?.focus();
          setFocusedIndex(eventIndex + 1);
          logTelemetry('keyboard_navigation', { direction: 'down', eventId: nextEvent.id });
        }
        break;
        
      case 'ArrowUp':
        e.preventDefault();
        if (eventIndex > 0) {
          const prevEvent = visibleEvents[eventIndex - 1];
          rowRefs.current.get(prevEvent.id)?.focus();
          setFocusedIndex(eventIndex - 1);
          logTelemetry('keyboard_navigation', { direction: 'up', eventId: prevEvent.id });
        }
        break;
        
      case 'Enter':
        e.preventDefault();
        toggleDescription(eventId);
        break;
        
      case ' ':
        e.preventDefault();
        // Trigger primary action if available
        if (allActions.length > 0) {
          const primaryAction = allActions[0];
          logTelemetry('keyboard_action_triggered', { 
            eventId, 
            actionType: primaryAction.type,
            actionLabel: primaryAction.label 
          });
          
          if (primaryAction.onClick) {
            primaryAction.onClick();
          } else if (primaryAction.href) {
            window.location.href = primaryAction.href;
          }
        }
        break;
    }
  };

  const toggleDescription = (id: string) => {
    setExpandedDescriptions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
        logTelemetry('description_collapsed', { eventId: id });
      } else {
        newSet.add(id);
        logTelemetry('description_expanded', { eventId: id });
      }
      return newSet;
    });
  };

  // Loading state
  if (loading) {
    return (
      <article
        className="w-full max-w-md bg-card text-card-foreground p-8"
        style={{
          boxShadow: 'var(--elevation-sm)',
          borderRadius: 'var(--radius-lg)',
        }}
        aria-label="Timeline loading"
      >
        {/* Header */}
        <header className="mb-8">
          <h1
            style={{
              fontFamily: 'var(--font-libre-baskerville)',
              fontSize: 'var(--text-xl)',
              fontWeight: 'var(--font-weight-normal)',
              color: 'var(--card-foreground)',
              marginBottom: '4px',
            }}
          >
            Claim Timeline
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              color: 'var(--muted-foreground)',
            }}
          >
            Loading your timeline...
          </p>
        </header>

        <div className="flex items-center justify-center gap-3 py-12">
          <Loader2 
            className="w-6 h-6 animate-spin" 
            style={{ color: 'var(--primary)' }}
          />
          <span style={{ fontFamily: 'var(--font-inter)', color: 'var(--muted-foreground)' }}>
            Loading timeline...
          </span>
        </div>
      </article>
    );
  }

  // Error state
  if (error) {
    return (
      <article
        className="w-full max-w-md bg-card text-card-foreground p-8"
        style={{
          boxShadow: 'var(--elevation-sm)',
          borderRadius: 'var(--radius-lg)',
        }}
        aria-label="Timeline error"
      >
        {/* Header */}
        <header className="mb-8">
          <h1
            style={{
              fontFamily: 'var(--font-libre-baskerville)',
              fontSize: 'var(--text-xl)',
              fontWeight: 'var(--font-weight-normal)',
              color: 'var(--card-foreground)',
              marginBottom: '4px',
            }}
          >
            Claim Timeline
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              color: 'var(--muted-foreground)',
            }}
          >
            Unable to load timeline
          </p>
        </header>

        <div className="flex flex-col items-center justify-center gap-4 py-12 text-center" style={{ borderRadius: 'var(--radius-md)' }}>
          <AlertTriangle className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--destructive)' }} />
          <div>
            <p style={{ fontFamily: 'var(--font-inter)', color: 'var(--muted-foreground)', marginBottom: '12px' }}>
              {error}
            </p>
            <Button
              variant="outline"
              size="sm"
              style={{
                fontFamily: 'var(--font-inter)',
              }}
            >
              Contact support
            </Button>
          </div>
        </div>
      </article>
    );
  }

  // Empty state
  if (events.length === 0) {
    return (
      <article
        className="w-full max-w-md bg-card text-card-foreground p-8"
        style={{
          boxShadow: 'var(--elevation-sm)',
          borderRadius: 'var(--radius-lg)',
        }}
        aria-label="Timeline empty"
      >
        {/* Header */}
        <header className="mb-8">
          <h1
            style={{
              fontFamily: 'var(--font-libre-baskerville)',
              fontSize: 'var(--text-xl)',
              fontWeight: 'var(--font-weight-normal)',
              color: 'var(--card-foreground)',
              marginBottom: '4px',
            }}
          >
            Claim Timeline
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              color: 'var(--muted-foreground)',
            }}
          >
            No updates available yet
          </p>
        </header>

        <div className="text-center py-12">
          <p style={{ fontFamily: 'var(--font-inter)', color: 'var(--muted-foreground)' }}>
            No updates yet — we'll message you when the process starts.
          </p>
        </div>
      </article>
    );
  }

  return (
    <article
      className="w-full max-w-md bg-card text-card-foreground p-8"
      style={{
        boxShadow: 'var(--elevation-sm)',
        borderRadius: 'var(--radius-lg)',
      }}
      aria-label="Timeline widget"
    >
      {/* Header */}
      <header className="mb-8">
        <h1
          style={{
            fontFamily: 'var(--font-libre-baskerville)',
            fontSize: 'var(--text-xl)',
            fontWeight: 'var(--font-weight-normal)',
            color: 'var(--card-foreground)',
            marginBottom: displaySubtitle ? '4px' : '0',
          }}
        >
          Claim Timeline
        </h1>
        {displaySubtitle && (
          <p
            style={{
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              color: 'var(--muted-foreground)',
            }}
          >
            {displaySubtitle}
          </p>
        )}
      </header>

      {/* Timeline */}
      <nav aria-label="Timeline events">
        {/* Live region for dynamic announcements */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          style={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            padding: 0,
            margin: '-1px',
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        >
          {liveAnnouncement}
        </div>

        <ul className="relative list-none" role="list" ref={timelineRef}>
          <AnimatePresence mode="sync">
            {/* Expand/Collapse Timeline Item */}
            {hasPastEventsToExpand && (
              <motion.li
                key={`expand-collapse-${animationKey}`}
                className="relative pb-8"
                role="listitem"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ 
                  duration: 0.15, 
                  ease: 'easeOut',
                }}
              >
                {/* Connecting Line */}
                <motion.div
                  className="absolute w-[2px]"
                  style={{
                    left: '15px',
                    top: '16px',
                    bottom: '-16px',
                    originY: 0,
                  }}
                  initial={{ backgroundColor: 'var(--muted)' }}
                  animate={{ backgroundColor: currentStepColor }}
                  transition={{
                    duration: 0.4,
                    ease: 'easeInOut',
                  }}
                  aria-hidden="true"
                />

                {/* Timeline Item */}
                <div className="relative flex items-start gap-4">
                  {/* Dot - Same as past events */}
                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                    <motion.div
                      className="rounded-full flex items-center justify-center z-10"
                      style={{
                        width: '8px',
                        height: '8px',
                      }}
                      initial={{
                        backgroundColor: 'var(--muted)',
                      }}
                      animate={{
                        backgroundColor: currentStepColor,
                      }}
                      transition={{
                        duration: 0.4,
                        ease: 'easeInOut',
                      }}
                    />
                  </div>

                  {/* Button Content */}
                  <div className="flex-1 pt-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newExpandedState = !isExpanded;
                        setIsExpanded(newExpandedState);
                        
                        // When expanding, trigger unfold animation
                        if (newExpandedState) {
                          setIsUnfolding(true);
                          setShouldAnimateColors(false); // Disable color animations during unfold
                          
                          // Calculate total unfold duration
                          // Each item takes 0.15s duration + stagger delay
                          const itemsToUnfold = hiddenPastCount;
                          const staggerDelay = 0.08; // Delay between each item
                          const itemDuration = 0.15; // Duration of each item animation
                          const totalUnfoldDuration = (itemsToUnfold * staggerDelay) + itemDuration;
                          
                          // After unfold completes, enable color animations
                          setTimeout(() => {
                            setIsUnfolding(false);
                            setShouldAnimateColors(true);
                          }, totalUnfoldDuration * 1000); // Convert to milliseconds
                        } else {
                          // When collapsing, reset immediately
                          setIsUnfolding(false);
                          setShouldAnimateColors(true);
                        }
                        
                        logTelemetry(
                          newExpandedState ? 'history_expanded' : 'history_collapsed',
                          { 
                            hiddenEventCount: hiddenPastCount,
                            totalEventCount: filteredEvents.length,
                          }
                        );
                      }}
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

            {visibleEvents.map((event, index) => {
              const absoluteIndex = isExpanded ? index : filteredEvents.indexOf(event);
              const isFirst = index === 0;
              const isLast = index === visibleEvents.length - 1;
              const isCurrent = absoluteIndex === currentStepIndex;
              const isCompleted = event.completed;
              const isPast = absoluteIndex < currentStepIndex;
              const isFuture = absoluteIndex > currentStepIndex;
              
              // Determine if this item is new (appeared after initial render)
              const isNewItem = initialRenderComplete && !initialVisibleIdsRef.current.has(event.id);
              
              // Check if this is a newly unfolded item (only for past events when expanded)
              const isNewlyUnfolded = isExpanded && isPast && index < hiddenPastCount;
              
              // Calculate stagger delay only for new items
              const itemStaggerDelay = isNewItem ? index * 0.08 : 0;
              
              // Animation duration - 0 for initial render, 0.3s for new items
              const itemDuration = isNewItem ? 0.3 : 0;
              
              // Get timeline phase
              const phase = getTimelinePhase(event, currentStepIndex, absoluteIndex);
              
              // Get microcopy for this event and phase
              const eventMicrocopy = getMicrocopy(
                event, 
                phase, 
                {
                  name: event.actor || undefined,
                  date: event.estimated ? formatTimestamp(event.timestamp) : undefined,
                  doc: event.documentType || undefined,
                }
              );
              
              // Generate enhanced description
              const enhancedDescription = generateDescription(event, phase, event.actor, event.estimated ? formatTimestamp(event.timestamp) : undefined);
              
              // Generate contact action if applicable
              const contactAction = generateContactAction(event, isCurrent);
              
              // Include all actions from the event
              const allActions = contactAction 
                ? [...event.actions, contactAction]
                : event.actions;
              
              // Determine icon background color based on severity and status
              // For current and past steps, use the current step's status color
              // For future steps, use gray
              let iconBgColor = 'var(--muted)';
              if (isCurrent) {
                iconBgColor = currentStepColor; // Use current step's color
              } else if (isPast || isCompleted) {
                iconBgColor = currentStepColor; // Past steps match current step's color
              } else {
                iconBgColor = 'var(--muted)'; // Future steps remain gray
              }
              
              // Determine line color based on the NEXT step's position
              // The line connects this step to the next step
              // It should be colored only if the next step is past or current (not future)
              const nextStepIndex = absoluteIndex + 1;
              const isNextStepPastOrCurrent = nextStepIndex <= currentStepIndex;
              const lineColor = isNextStepPastOrCurrent ? currentStepColor : 'var(--muted)';

              // Check if description is long (more than 100 characters)
              const isLongDescription = enhancedDescription.length > 100;
              const isDescriptionExpanded = expandedDescriptions.has(event.id);
              const displayDescription = isLongDescription && !isDescriptionExpanded
                ? enhancedDescription.slice(0, 100) + '...'
                : enhancedDescription;

              // Generate action state text
              const actionStateText = allActions.length > 0 
                ? `${allActions.length} action${allActions.length > 1 ? 's' : ''} available.`
                : 'No action required.';

              // Generate comprehensive ARIA label
              const stepNumber = absoluteIndex + 1;
              const totalSteps = filteredEvents.length;
              const timestampText = `${formatTimestamp(event.timestamp)}${event.estimated ? ', estimate' : ''}`;
              const ariaLabel = `Step ${stepNumber} of ${totalSteps}: ${event.title}. ${displayDescription} ${timestampText}. ${actionStateText}`;

              // IDs for ARIA labels
              const titleId = `timeline-title-${event.id}`;
              const descriptionId = `timeline-desc-${event.id}`;

              return (
                <motion.li
                  key={`${event.id}-${animationKey}`}
                  className="relative pb-8 last:pb-0"
                  role="listitem"
                  tabIndex={0}
                  aria-label={ariaLabel}
                  aria-labelledby={titleId}
                  aria-describedby={descriptionId}
                  aria-current={isCurrent ? 'step' : undefined}
                  onKeyDown={(e) => handleKeyDown(e, event.id, index, allActions)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    duration: itemDuration,
                    delay: itemStaggerDelay,
                    ease: 'easeOut',
                  }}
                  ref={el => rowRefs.current.set(event.id, el as HTMLLIElement)}
                  style={{
                    minHeight: '44px', // Minimum hit area for mobile
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                  onFocus={() => setFocusedIndex(index)}
                >
                  {/* Connecting Line */}
                  {!isLast && (
                    <motion.div
                      className="absolute w-[2px]"
                      style={{
                        left: '15px',
                        top: '16px',
                        bottom: '-16px',
                        originY: 0,
                      }}
                      initial={{ 
                        backgroundColor: 'var(--muted)',
                        opacity: isNewlyUnfolded ? 0 : 1
                      }}
                      animate={{ 
                        backgroundColor: shouldAnimateColors ? lineColor : 'var(--muted)',
                        opacity: 1
                      }}
                      transition={{
                        backgroundColor: {
                          duration: shouldAnimateColors ? 0.4 : 0,
                          delay: shouldAnimateColors ? index * 0.12 : 0,
                          ease: 'easeInOut',
                        },
                        opacity: {
                          duration: itemDuration,
                          delay: itemStaggerDelay,
                          ease: 'easeOut',
                        }
                      }}
                      aria-hidden="true"
                    />
                  )}

                  {/* Timeline Item */}
                  <div className="relative flex items-start gap-4">
                    {/* Icon Container - Fixed width for alignment */}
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
                          backgroundColor: isCurrent ? 'var(--card)' : (shouldAnimateColors ? iconBgColor : 'var(--muted)'),
                          borderColor: shouldAnimateColors ? iconBgColor : 'var(--muted)',
                          borderWidth: isCurrent ? '2px' : '0px',
                          borderStyle: 'solid',
                          opacity: 1,
                        }}
                        transition={{
                          backgroundColor: {
                            duration: shouldAnimateColors ? 0.4 : 0,
                            delay: shouldAnimateColors ? (index * 0.12) : 0,
                            ease: 'easeInOut',
                          },
                          borderColor: {
                            duration: shouldAnimateColors ? 0.4 : 0,
                            delay: shouldAnimateColors ? (index * 0.12) : 0,
                            ease: 'easeInOut',
                          },
                          opacity: {
                            duration: itemDuration,
                            delay: itemStaggerDelay,
                            ease: 'easeOut',
                          }
                        }}
                      >
                        {isCurrent && (
                          // Show icon based on severity for current step
                          getStatusIcon(event, iconBgColor)
                        )}
                      </motion.div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 pt-0.5">
                      {/* Timestamp - Only show for past and current steps */}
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

                      {/* Title */}
                      <h3
                        id={titleId}
                        style={{
                          fontFamily: 'var(--font-inter)',
                          fontSize: '15px',
                          fontWeight: 'var(--font-weight-medium)',
                          color: 'var(--card-foreground)',
                          opacity: isCurrent ? 1 : 0.5,
                          marginBottom: '2px',
                        }}
                      >
                        {eventMicrocopy.title}
                      </h3>

                      {/* Actor with role */}
                      {!isFuture && event.actor && event.actorRole && (
                        <p
                          style={{
                            fontFamily: 'var(--font-inter)',
                            fontSize: '11px',
                            color: 'var(--muted-foreground)',
                            opacity: 0.7,
                            marginBottom: '6px',
                          }}
                        >
                          {event.actor}, {event.actorRole}
                        </p>
                      )}

                      {/* Description */}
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
                                  <Info 
                                    className="w-3 h-3" 
                                    style={{ color: 'var(--muted-foreground)', opacity: 0.5 }}
                                  />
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

                      {/* Show details button for long descriptions */}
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
                          {isDescriptionExpanded ? 'Show less' : 'Show details'}
                        </button>
                      )}

                      {/* Estimate notification */}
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

                      {/* Actions - Only show inline on current step to reduce friction */}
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
                              }}
                            >
                              {action.type === 'upload' && <Upload className="w-3 h-3 mr-1.5" />}
                              {action.type === 'link' && <ExternalLink className="w-3 h-3 mr-1.5" />}
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </nav>
    </article>
  );
}