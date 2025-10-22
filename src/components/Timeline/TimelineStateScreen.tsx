import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { TimelineHeader } from './TimelineHeader';

type TimelineStateVariant = 'loading' | 'error' | 'empty';

interface TimelineStateScreenProps {
  variant: TimelineStateVariant;
  title: string;
  subtitle: string;
  message?: string;
  errorDetails?: string;
}

export function TimelineStateScreen({
  variant,
  title,
  subtitle,
  message,
  errorDetails,
}: TimelineStateScreenProps) {
  return (
    <article
      className="w-full max-w-md bg-card text-card-foreground p-8"
      style={{
        boxShadow: 'var(--elevation-sm)',
        borderRadius: 'var(--radius-lg)',
      }}
      aria-label={`Timeline ${variant}`}
    >
      <TimelineHeader title={title} subtitle={subtitle} />

      {variant === 'loading' && (
        <div className="flex items-center justify-center gap-3 py-12">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--primary)' }} />
          <span style={{ fontFamily: 'var(--font-inter)', color: 'var(--muted-foreground)' }}>
            {message || 'Loading timeline...'}
          </span>
        </div>
      )}

      {variant === 'error' && (
        <div
          className="flex flex-col items-center justify-center gap-4 py-12 text-center"
          style={{ borderRadius: 'var(--radius-md)' }}
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--destructive)' }} />
          <div>
            <p style={{ fontFamily: 'var(--font-inter)', color: 'var(--muted-foreground)', marginBottom: '12px' }}>
              {errorDetails || 'Unable to load timeline.'}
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
      )}

      {variant === 'empty' && (
        <div className="text-center py-12">
          <p style={{ fontFamily: 'var(--font-inter)', color: 'var(--muted-foreground)' }}>
            {message || "No updates yet — we'll message you when the process starts."}
          </p>
        </div>
      )}
    </article>
  );
}
