import { TimelineWidget, TimelineEvent } from './components/TimelineWidget';
import { Button } from './components/ui/button';
import { useState } from 'react';

// Timeline Case 1: Action Needed
const actionNeededTimeline: TimelineEvent[] = [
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
    isUserFacing: true,
    claimId: '123',
    actions: [],
  },
  {
    id: 'evt-20250111-assigned',
    status: 'assigned',
    title: 'Case assigned',
    description: 'Your claim has been assigned.',
    timestamp: '2025-01-11T09:00:00Z',
    actor: 'Maya K.',
    actorRole: 'Claims Officer',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '123',
    actions: [],
  },
  {
    id: 'evt-20250112-review',
    status: 'under_review',
    title: 'Under review',
    description: 'We are checking documents and policy details.',
    timestamp: '2025-01-12T13:24:00Z',
    actor: 'Maya K.',
    actorRole: 'Claims Officer',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '123',
    actions: [
      {
        type: 'link',
        label: 'View review status',
        href: '/claims/123/review',
      },
    ],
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
    isUserFacing: true,
    claimId: '123',
    documentType: 'medical receipts',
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
    description: 'Payments are being prepared.',
    timestamp: '2025-01-18T14:30:00Z',
    actor: 'Payments team',
    severity: 'info',
    completed: false,
    estimated: true,
    estimateReason: 'Based on average processing time (2–7 days)',
    isUserFacing: true,
    claimId: '123',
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
    isUserFacing: true,
    claimId: '123',
    actions: [
      {
        type: 'link',
        label: 'Provide feedback',
        href: '/claims/123/feedback',
      },
    ],
  },
];

// Timeline Case 2: Completed claim
const completedTimeline: TimelineEvent[] = [
  {
    id: 'evt-1',
    status: 'received',
    title: 'Received',
    description: 'Your claim was received and logged in our system.',
    timestamp: '2025-01-05T09:00:00Z',
    actor: null,
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '456',
    actions: [],
  },
  {
    id: 'evt-2',
    status: 'assigned',
    title: 'Case assigned',
    description: 'Your claim has been assigned.',
    timestamp: '2025-01-06T10:00:00Z',
    actor: 'Sarah L.',
    actorRole: 'Senior Claims Officer',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '456',
    actions: [],
  },
  {
    id: 'evt-3',
    status: 'under_review',
    title: 'Under review',
    description: 'Our team reviewed your documents and verified all details.',
    timestamp: '2025-01-07T14:30:00Z',
    actor: 'Sarah L.',
    actorRole: 'Senior Claims Officer',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '456',
    actions: [],
  },
  {
    id: 'evt-4',
    status: 'approved',
    title: 'Approved',
    description: 'Your claim has been approved for payment.',
    timestamp: '2025-01-10T11:15:00Z',
    actor: 'John D.',
    actorRole: 'Claims Manager',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '456',
    actions: [],
  },
  {
    id: 'evt-5',
    status: 'settling',
    title: 'Settling',
    description: 'Payment is being processed and will be transferred to your account.',
    timestamp: '2025-01-12T10:00:00Z',
    actor: 'Payments team',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '456',
    actions: [],
  },
  {
    id: 'evt-6',
    status: 'paid',
    title: 'Paid',
    description: 'Payment completed successfully. Thank you for your patience.',
    timestamp: '2025-01-15T16:30:00Z',
    actor: null,
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '456',
    actions: [
      {
        type: 'link',
        label: 'Provide feedback',
        href: '/claims/456/feedback',
      },
      {
        type: 'link',
        label: 'Download receipt',
        href: '/claims/456/receipt',
      },
    ],
  },
];

// Timeline Case 3: Long history with many events (more than 12) + verbose backend logs
const longTimeline: TimelineEvent[] = [
  {
    id: 'evt-1',
    status: 'received',
    title: 'Claim submitted',
    description: 'Your claim was successfully submitted through our online portal.',
    timestamp: '2025-01-01T10:00:00Z',
    actor: null,
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-1a',
    status: 'validation_started',
    title: 'Validation job started',
    description: 'Internal validation process initiated.',
    timestamp: '2025-01-01T10:01:00Z',
    actor: 'System',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: false, // This is noise - will be filtered
    actions: [],
  },
  {
    id: 'evt-1b',
    status: 'validation_completed',
    title: 'Validation job completed',
    description: 'Internal validation process completed.',
    timestamp: '2025-01-01T10:03:00Z',
    actor: 'System',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: false, // This is noise - will be filtered
    actions: [],
  },
  {
    id: 'evt-2',
    status: 'acknowledged',
    title: 'Acknowledgment sent',
    description: 'We sent a confirmation email to your registered address.',
    timestamp: '2025-01-01T10:05:00Z',
    actor: 'System',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: false, // Will be filtered by default
    actions: [],
  },
  {
    id: 'evt-3',
    status: 'assigned',
    title: 'Case assigned',
    description: 'Your claim has been assigned to a claims officer for initial review.',
    timestamp: '2025-01-02T09:30:00Z',
    actor: 'Maya K.',
    actorRole: 'Claims Officer',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-3a',
    status: 'job_queued',
    title: 'Background job queued',
    description: 'Document processing job added to queue.',
    timestamp: '2025-01-02T09:31:00Z',
    actor: 'System',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: false, // Noise
    actions: [],
  },
  {
    id: 'evt-4',
    status: 'initial_review',
    title: 'Initial review completed',
    description: 'We have conducted an initial review of your submitted documents and found them to be in order. However, we need additional documentation to proceed with the assessment process and ensure all requirements are met.',
    timestamp: '2025-01-03T14:20:00Z',
    actor: 'Maya K.',
    actorRole: 'Claims Officer',
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-5',
    status: 'docs_requested',
    title: 'Additional documents requested',
    description: 'We need more information to process your claim.',
    timestamp: '2025-01-04T11:00:00Z',
    actor: 'Maya K.',
    actorRole: 'Claims Officer',
    severity: 'warning',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-6',
    status: 'docs_received',
    title: 'Documents received',
    description: 'Thank you for uploading the requested documents. They are now under review.',
    timestamp: '2025-01-06T15:45:00Z',
    actor: null,
    severity: 'success',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-6a',
    status: 'internal_review',
    title: 'Internal system check',
    description: 'Automated checks running.',
    timestamp: '2025-01-06T15:46:00Z',
    actor: 'System',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: false, // Noise
    actions: [],
  },
  {
    id: 'evt-7',
    status: 'under_review',
    title: 'Detailed review in progress',
    description: 'Our team is conducting a thorough review of all submitted materials.',
    timestamp: '2025-01-08T10:30:00Z',
    actor: 'Alex P.',
    actorRole: 'Senior Claims Officer',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-8',
    status: 'quality_check',
    title: 'Quality assurance review',
    description: 'QA team is verifying all documentation meets standards.',
    timestamp: '2025-01-09T14:00:00Z',
    actor: 'QA Team',
    severity: 'info',
    completed: true,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-9',
    status: 'approval_pending',
    title: 'Approval pending',
    description: 'Review complete. Awaiting final approval from management.',
    timestamp: '2025-01-12T09:00:00Z',
    actor: 'Alex P.',
    actorRole: 'Senior Claims Officer',
    severity: 'info',
    completed: false,
    estimated: true,
    estimateReason: 'Management typically reviews within 1-3 business days',
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-10',
    status: 'approved',
    title: 'Claim approved',
    description: 'Your claim has been approved by management.',
    timestamp: '2025-01-13T11:30:00Z',
    actor: 'Sarah T.',
    actorRole: 'Claims Manager',
    severity: 'success',
    completed: false,
    estimated: false,
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-11',
    status: 'settling',
    title: 'Settlement processing',
    description: 'Your claim has been approved and payment is being prepared.',
    timestamp: '2025-01-15T14:00:00Z',
    actor: 'Payments team',
    severity: 'info',
    completed: false,
    estimated: true,
    estimateReason: 'Based on average processing time (2–7 days)',
    isUserFacing: true,
    claimId: '789',
    actions: [],
  },
  {
    id: 'evt-12',
    status: 'paid',
    title: 'Payment completed',
    description: 'Payment will be transferred to your account.',
    timestamp: '2025-01-20T16:00:00Z',
    actor: null,
    severity: 'success',
    completed: false,
    estimated: true,
    estimateReason: 'Bank transfers typically take 1-2 business days',
    isUserFacing: true,
    claimId: '789',
    actions: [
      {
        type: 'link',
        label: 'Provide feedback',
        href: '/claims/789/feedback',
      },
    ],
  },
];

type TimelineCase = 'action_needed' | 'completed' | 'long' | 'loading' | 'error' | 'empty';

export default function App() {
  const [currentCase, setCurrentCase] = useState<TimelineCase>('action_needed');

  // Telemetry handler
  const handleTelemetry = (event: string, data?: Record<string, unknown>) => {
    console.log('📊 Telemetry Event:', event, data);
    // In production, this would send to your analytics service
    // Example: analytics.track(event, data);
  };

  const getTimelineProps = () => {
    switch (currentCase) {
      case 'action_needed':
        return {
          events: actionNeededTimeline,
          title: 'Timeline',
          onTelemetry: handleTelemetry,
        };
      case 'completed':
        return {
          events: completedTimeline,
          title: 'Timeline',
          onTelemetry: handleTelemetry,
        };
      case 'long':
        return {
          events: longTimeline,
          title: 'Timeline',
          onTelemetry: handleTelemetry,
        };
      case 'loading':
        return {
          loading: true,
        };
      case 'error':
        return {
          error: 'Unable to load timeline. Please try again later.',
        };
      case 'empty':
        return {
          events: [],
          title: 'Timeline',
        };
      default:
        return {
          events: actionNeededTimeline,
          title: 'Timeline',
          onTelemetry: handleTelemetry,
        };
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-8 gap-6"
      style={{ backgroundColor: 'rgb(245, 245, 245)' }}
    >
      {/* Case Selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Button
          variant={currentCase === 'action_needed' ? 'default' : 'outline'}
          onClick={() => setCurrentCase('action_needed')}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Action Needed
        </Button>
        <Button
          variant={currentCase === 'completed' ? 'default' : 'outline'}
          onClick={() => setCurrentCase('completed')}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Completed
        </Button>
        <Button
          variant={currentCase === 'long' ? 'default' : 'outline'}
          onClick={() => setCurrentCase('long')}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Long History
        </Button>
        <Button
          variant={currentCase === 'loading' ? 'default' : 'outline'}
          onClick={() => setCurrentCase('loading')}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Loading
        </Button>
        <Button
          variant={currentCase === 'error' ? 'default' : 'outline'}
          onClick={() => setCurrentCase('error')}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Error
        </Button>
        <Button
          variant={currentCase === 'empty' ? 'default' : 'outline'}
          onClick={() => setCurrentCase('empty')}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Empty
        </Button>
      </div>

      {/* Timeline Widget */}
      <TimelineWidget key={currentCase} {...getTimelineProps()} />
    </div>
  );
}