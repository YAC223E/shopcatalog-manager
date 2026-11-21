import clsx from 'clsx'

export function PageHeader({ title, description, action, className, children }) {
  return (
    <header
      className={clsx(
        'flex flex-row items-center justify-between gap-3 md:items-end md:justify-between md:gap-4',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-[26px] leading-tight tracking-[-0.035em] md:text-[42px] md:leading-[1.02] md:tracking-[-0.04em]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 hidden max-w-xl text-sm leading-relaxed text-muted md:block">{description}</p>
        ) : null}
        {children}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </header>
  )
}
