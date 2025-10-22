interface TimelineHeaderProps {
  title: string;
  subtitle?: string;
}

export function TimelineHeader({ title, subtitle }: TimelineHeaderProps) {
  return (
    <header className="mb-8">
      <h1
        style={{
          fontFamily: 'var(--font-libre-baskerville)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--font-weight-normal)',
          color: 'var(--card-foreground)',
          marginBottom: subtitle ? '4px' : '0',
        }}
      >
        {title}
      </h1>
      {subtitle && (
        <p
          style={{
            fontFamily: 'var(--font-inter)',
            fontSize: '14px',
            color: 'var(--muted-foreground)',
          }}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
