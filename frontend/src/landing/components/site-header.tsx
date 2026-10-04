import { ArrowUpRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'

const links = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#matching', label: 'Matching' },
]

export function Logo({ className }: { className?: string }) {
  return (
    <a
      href="#top"
      aria-label="Career Intelligence System home"
      className={cn('flex items-center gap-2 text-foreground', className)}
    >
      <span
        aria-hidden="true"
        className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-primary"
      >
        <span className="size-2.5 rounded-full bg-accent" />
      </span>
      <span className="font-serif text-xl leading-none tracking-tight sm:text-2xl">
        Career Intelligence
        <span className="ml-1.5 hidden font-sans text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase lg:inline">
          System
        </span>
      </span>
    </a>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-8 text-sm text-muted-foreground">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="transition-colors hover:text-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            to="/sign-in"
            className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className={cn(buttonVariants({ size: 'lg' }), 'rounded-full px-4')}
          >
            Get Started
            <ArrowUpRight data-icon="inline-end" />
          </Link>
        </div>
      </div>
    </header>
  )
}
