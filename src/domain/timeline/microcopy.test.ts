import { describe, expect, it } from 'vitest';
import { TimelineEvent } from './types';
import { generateDescription, generateSubtitle, getMicrocopy } from './microcopy';

const baseEvent: TimelineEvent = {
  id: 'evt-microcopy',
  status: 'awaiting_documents',
  title: 'Awaiting documents',
  description: 'Please upload documents.',
  timestamp: '2024-06-01T10:00:00Z',
  actor: null,
  severity: 'warning',
  completed: false,
  estimated: false,
  documentType: 'the receipt',
  actions: [],
};

describe('timeline microcopy', () => {
  it('selects microcopy variants per phase with replacements', () => {
    const microcopy = getMicrocopy(baseEvent, 'present', { doc: baseEvent.documentType ?? undefined });

    expect(microcopy.title).toBe('Awaiting documents');
    expect(microcopy.description).toContain('upload the receipt');
    expect(microcopy.ctaLabel).toBe('Upload documents');
  });

  it('generates description based on actor and estimated date', () => {
    const event: TimelineEvent = {
      ...baseEvent,
      status: 'under_review',
      actor: 'Officer Maya K.',
      estimated: true,
    };

    const description = generateDescription(event, 'present', event.actor, 'Jun 1 at 10:00');

    expect(description).toContain('Maya');
    expect(description.toLowerCase()).toContain('reviewing');
  });

  it('generates status-specific subtitle overrides', () => {
    const subtitle = generateSubtitle(baseEvent);
    expect(subtitle).toBe('Action required: Please upload documents.');
  });
});
