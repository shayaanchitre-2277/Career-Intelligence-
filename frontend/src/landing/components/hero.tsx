import { ArrowRight, Sparkles } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { MatchStack } from '@/components/match-stack'
import { Link } from 'react-router-dom'
import { Reveal, PreviewReveal } from '@/components/ui/reveal'

const questions = [
  { label: 'Assess', question: 'Where am I right now?' },
  { label: 'Discover', question: 'What opportunities fit me?' },
  { label: 'Improve', question: 'What should I do next?' },
]

export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-border"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-[size:72px_72px] opacity-50 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -bottom-56 size-[38rem] rounded-full bg-accent/90 md:-right-24 md:-bottom-72 md:size-[52rem]"
      />

      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 pt-16 pb-20 md:px-8 md:pt-24 md:pb-28 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <Reveal duration={0.6} yOffset={16} className="flex flex-col items-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 font-mono text-xs tracking-wide text-muted-foreground uppercase">
            <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
            Career Intelligence System
          </span>

          <h1 className="mt-6 font-serif text-6xl leading-[0.92] tracking-tight text-balance text-foreground sm:text-7xl lg:text-8xl">
            Your career, <br />
            <em className="text-primary italic">intelligently</em> planned.
          </h1>

          <p className="mt-7 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
            One platform to discover relevant internships, find your skill
            gaps, build a career roadmap, analyze your resume, understand your
            GitHub and Codeforces activity, and track every application.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              to="/register"
              className={cn(
                buttonVariants(),
                'h-12 rounded-full px-6 text-base',
              )}
            >
              Get Started
              <ArrowRight data-icon="inline-end" />
            </Link>
            <a
              href="#features"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-12 rounded-full bg-card/60 px-6 text-base',
              )}
            >
              Explore Features
            </a>
          </div>

          <dl className="mt-12 grid w-full max-w-xl grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-3 sm:gap-8">
            {questions.map((q) => (
              <div key={q.label}>
                <dt className="font-mono text-[11px] tracking-wide text-accent uppercase">
                  {q.label}
                </dt>
                <dd className="mt-1 font-serif text-2xl leading-tight text-foreground">
                  {q.question}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <PreviewReveal delay={0.15}>
          <MatchStack />
        </PreviewReveal>
      </div>
    </section>
  )
}
