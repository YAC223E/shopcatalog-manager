import clsx from 'clsx'

const base =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50'

const variants = {
  primary:
    'bg-accent text-[#22160a] shadow-[0_10px_32px_-14px_rgba(240,182,74,0.65)] hover:bg-accent-bright active:bg-accent-deep',
  secondary:
    'border border-line-strong bg-raised text-cream hover:border-[#4b3d30] hover:bg-[#251e18]',
  ghost: 'text-muted hover:bg-raised hover:text-cream',
  danger:
    'border border-coral/30 bg-coral/10 text-coral hover:border-coral/45 hover:bg-coral/15',
  dangerSolid:
    'bg-coral text-[#2a0e0b] hover:bg-[#f49385] active:bg-[#dc6c5d]',
}

const sizes = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
  icon: 'h-10 w-10 p-0',
  'icon-sm': 'h-8 w-8 p-0',
}

export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
  return clsx(base, variants[variant] || variants.primary, sizes[size] || sizes.md, className)
}
