import clsx from 'clsx'

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center px-6 py-14 text-center sm:py-16',
        className,
      )}
    >
      {Icon ? (
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-raised text-accent">
          <Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
      ) : null}
      <h3 className="mt-5 text-xl text-cream">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}
