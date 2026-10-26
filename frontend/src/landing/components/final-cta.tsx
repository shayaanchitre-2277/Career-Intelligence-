import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'
import { Reveal } from './ui/reveal'

export function FinalCta() {
  return (
    <section id="get-started" className="px-5 py-20 md:px-8 md:py-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-ink px-6 py-20 text-center text-ink-foreground md:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[30rem] left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-accent"
        />
        <Reveal>
          <div className="relative">
            <p className="font-mono text-xs tracking-wide text-accent uppercase">
              Career Intelligence System
            </p>
            <h2 className="mx-auto mt-5 max-w-4xl font-serif text-6xl leading-[0.95] tracking-tight text-balance md:text-8xl">
              Build your career <em className="italic">with clarity.</em>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-lg text-ink-foreground/75">
              Understand where you are, discover where you fit, and know what to
              work on next.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className={cn(
                  buttonVariants(),
                  'h-14 rounded-full bg-ink-foreground px-8 text-base text-ink hover:bg-ink-foreground/90',
                )}
              >
                Get Started
                <ArrowRight data-icon="inline-end" />
              </Link>
              <a
                href="#platform"
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-14 rounded-full border-ink-foreground/30 bg-transparent px-8 text-base text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground',
                )}
              >
                Explore the Platform
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
