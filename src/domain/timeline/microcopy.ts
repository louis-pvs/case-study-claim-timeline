import { TimelineEvent, TimelinePhase, TimelineStatus } from './types';
import { formatTimestamp } from './utils';

export interface MicrocopyVariants {
  title: string;
  description: string;
  ctaLabel?: string;
}

export interface MicrocopyReplacements {
  name?: string;
  date?: string;
  doc?: string;
  n?: number;
}

type MicrocopyFactory = (replacements: MicrocopyReplacements) => MicrocopyVariants;

const MICROCOPY_MAP: Partial<Record<TimelineStatus, Record<TimelinePhase, MicrocopyFactory>>> = {
  submitted: {
    past: () => ({
      title: 'Submitted',
      description: 'Your claim was submitted.',
    }),
    present: () => ({
      title: 'Submitted',
      description: 'Your claim has been submitted.',
    }),
    future: () => ({
      title: 'Submitted',
      description: 'Your claim will be submitted.',
    }),
  },
  received: {
    past: () => ({
      title: 'Received',
      description: 'We received your claim.',
    }),
    present: () => ({
      title: 'Received',
      description: 'Your claim is in the queue.',
    }),
    future: () => ({
      title: 'Received',
      description: 'We will receive your claim.',
    }),
  },
  assigned: {
    past: ({ name }) => ({
      title: name ? `Assigned to ${name}` : 'Assigned',
      description: name ? `Assigned to ${name} — handling your case.` : 'Your claim was assigned.',
    }),
    present: ({ name }) => ({
      title: name ? `Assigned to ${name}` : 'Assigned',
      description: name ? `Assigned to ${name} — handling your case.` : 'Your claim has been assigned.',
      ctaLabel: 'Contact your officer',
    }),
    future: ({ name }) => ({
      title: 'Assigned',
      description: name ? `Will be assigned to ${name} once reviewed.` : 'Your claim will be assigned.',
    }),
  },
  under_review: {
    past: ({ name }) => ({
      title: 'Reviewed',
      description: name ? `${name} reviewed your claim.` : 'Your claim was reviewed.',
    }),
    present: ({ name }) => ({
      title: 'Under review',
      description: name ? `${name} is reviewing your claim.` : 'We are checking documents and policy details.',
      ctaLabel: 'Contact your officer',
    }),
    future: () => ({
      title: 'Under review',
      description: 'Your claim will be reviewed.',
    }),
  },
  awaiting_documents: {
    past: ({ doc }) => ({
      title: 'Awaiting documents',
      description: doc ? `We asked for ${doc}.` : 'We requested documents.',
    }),
    present: ({ doc }) => ({
      title: 'Awaiting documents',
      description: doc ? `Please upload ${doc} to avoid delay.` : 'Please upload the required documents to avoid delay.',
      ctaLabel: 'Upload documents',
    }),
    future: ({ doc }) => ({
      title: 'Awaiting documents',
      description: doc ? `We will need ${doc}.` : 'Documents will be required.',
    }),
  },
  awaiting_docs: {
    past: ({ doc }) => ({
      title: 'Awaiting documents',
      description: doc ? `We asked for ${doc}.` : 'We requested documents.',
    }),
    present: ({ doc }) => ({
      title: 'Awaiting documents',
      description: doc ? `Please upload ${doc} to avoid delay.` : 'Please upload the required documents to avoid delay.',
      ctaLabel: 'Upload documents',
    }),
    future: ({ doc }) => ({
      title: 'Awaiting documents',
      description: doc ? `We will need ${doc}.` : 'Documents will be required.',
    }),
  },
  investigation_started: {
    past: () => ({
      title: 'Investigation started',
      description: 'Investigation was completed.',
    }),
    present: () => ({
      title: 'Investigation in progress',
      description: 'Investigation is underway.',
    }),
    future: () => ({
      title: 'Investigation',
      description: 'Investigation will begin once documents are verified.',
    }),
  },
  settling: {
    past: ({ date }) => ({
      title: 'Payment completed',
      description: date ? `Payment was completed on ${date}.` : 'Payment was completed.',
    }),
    present: ({ date }) => ({
      title: 'Settling',
      description: date ? `Payment is being prepared. Expected ${date} (estimate).` : 'Payments are being prepared.',
    }),
    future: ({ date }) => ({
      title: 'Settling',
      description: date ? `Payment will be completed on ${date} (estimate).` : 'Payment will be processed.',
    }),
  },
  processing_payment: {
    past: () => ({
      title: 'Payment completed',
      description: 'Payment was completed.',
    }),
    present: ({ date }) => ({
      title: 'Settling',
      description: date ? `Expected ${date} (estimate).` : 'No action needed right now.',
    }),
    future: () => ({
      title: 'Settling',
      description: 'Payment will be processed.',
    }),
  },
  paid: {
    past: () => ({
      title: 'Paid',
      description: 'Payment completed.',
      ctaLabel: 'Feedback provided',
    }),
    present: () => ({
      title: 'Paid',
      description: 'Payment completed. Provide feedback.',
      ctaLabel: 'Provide feedback',
    }),
    future: ({ date }) => ({
      title: 'Paid',
      description: date ? `Payment expected on ${date}.` : 'Payment will be processed.',
    }),
  },
  approved: {
    past: () => ({
      title: 'Approved',
      description: 'Your claim was approved.',
    }),
    present: () => ({
      title: 'Approved',
      description: 'Your claim has been approved.',
    }),
    future: () => ({
      title: 'Approved',
      description: 'Your claim will be approved pending review.',
    }),
  },
  auto_approved: {
    past: () => ({
      title: 'Auto-approved',
      description: 'Your claim was auto-approved.',
    }),
    present: () => ({
      title: 'Auto-check in progress',
      description: 'Automated verification in progress.',
    }),
    future: () => ({
      title: 'Auto-check',
      description: 'Automatic verification will be performed.',
    }),
  },
};

export function getMicrocopy(event: TimelineEvent, phase: TimelinePhase, replacements: MicrocopyReplacements = {}): MicrocopyVariants {
  const status = event.status.toLowerCase() as TimelineStatus;
  const factory = MICROCOPY_MAP[status]?.[phase];

  if (factory) {
    return factory(replacements);
  }

  const titleCase =
    event.title || status.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

  if (phase === 'past') {
    return {
      title: titleCase,
      description: event.description || 'This step was completed.',
    };
  }

  if (phase === 'future') {
    return {
      title: titleCase,
      description: event.description || 'This step will be completed.',
    };
  }

  return {
    title: titleCase,
    description: event.description || 'This step is in progress.',
  };
}

export function generateDescription(
  event: TimelineEvent,
  phase: TimelinePhase,
  actor?: string | null,
  estimatedDate?: string,
): string {
  const replacements: MicrocopyReplacements = {};

  if (actor) {
    replacements.name = actor;
  }

  if (event.estimated && estimatedDate) {
    replacements.date = estimatedDate;
  }

  if (event.documentType) {
    replacements.doc = event.documentType;
  }

  const microcopy = getMicrocopy(event, phase, replacements);
  return microcopy.description;
}

export function generateSubtitle(currentEvent: TimelineEvent | null): string {
  if (!currentEvent) return '';

  const phase: TimelinePhase = 'present';
  const replacements: MicrocopyReplacements = {};

  if (currentEvent.actor) {
    replacements.name = currentEvent.actor;
  }

  if (currentEvent.estimated) {
    replacements.date = formatTimestamp(currentEvent.timestamp);
  }

  if (currentEvent.documentType) {
    replacements.doc = currentEvent.documentType;
  }

  const microcopy = getMicrocopy(currentEvent, phase, replacements);
  const status = currentEvent.status.toLowerCase();

  switch (status) {
    case 'awaiting_documents':
    case 'awaiting_docs':
      return 'Action required: Please upload documents.';
    case 'settling':
      return 'Your claim is at the final stage. Payment is being prepared.';
    case 'paid':
      return 'Your claim has been completed.';
    default:
      return microcopy.description;
  }
}
