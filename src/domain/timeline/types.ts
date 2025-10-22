export const TIMELINE_STATUSES = [
  'submitted',
  'received',
  'assigned',
  'under_review',
  'awaiting_documents',
  'awaiting_docs',
  'pending_documents',
  'investigation_started',
  'settling',
  'processing_payment',
  'payment_processing',
  'pending',
  'waiting',
  'approval_pending',
  'paid',
  'completed',
  'payment_complete',
  'approved',
  'auto_approved',
  'reviewing',
  'validation_started',
  'validation_completed',
  'job_queued',
  'job_started',
  'job_completed',
  'internal_review',
  'system_check',
  'acknowledged',
] as const;

export type TimelineStatus = typeof TIMELINE_STATUSES[number];

export type TimelineSeverity = 'info' | 'warning' | 'success' | 'error';

export type TimelinePhase = 'past' | 'present' | 'future';

export type TimelineAction =
  | {
      type: 'link' | 'upload';
      label: string;
      href: string;
      onClick?: never;
    }
  | {
      type: 'button';
      label: string;
      onClick: () => void;
      href?: never;
    };

export interface TimelineEvent {
  id: string;
  status: TimelineStatus;
  title: string;
  description: string;
  timestamp: string;
  actor: string | null;
  actorRole?: string | null;
  severity: TimelineSeverity;
  completed: boolean;
  estimated: boolean;
  estimateReason?: string;
  documentType?: string;
  claimId?: string;
  actions: TimelineAction[];
  isUserFacing?: boolean;
}
