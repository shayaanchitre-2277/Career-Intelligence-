import { cn } from '@/lib/utils'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/ui/reveal'

type Node = { stage: string; items: string[]; highlight?: boolean }

const flow: Node[] = [
  { stage: 'Start', items: ['Student Profile'] },
  { stage: 'Signals', items: ['Resume', 'GitHub', 'Codeforces'] },
  { stage: 'Understand', items: ['Career Profile'], highlight: true },
  { stage: 'Discover', items: ['Internship Recommendations'] },
  { stage: 'Assess', items: ['Skill Gap Analysis'] },
  { stage: 'Improve', items: ['Career Roadmap'] },
  { stage: 'Manage', items: ['Saved Internships', 'Application Tracker'] },
]

export function Ecosystem() {
  return (
    <section
      id="platform"
      className="relative overflow-hidden border-b border-border bg-ink text-ink-foreground"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-56 -bottom-56 size-[34rem] rounded-full border-[56px] border-accent/70"
      />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-[1fr_1fr] lg:items-center">
        <Reveal>
          <p className="font-mono text-xs tracking-wide text-accent uppercase">
            What is Career Intelligence System?
          </p>
          <h2 className="mt-4 font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
            One connected <em className="italic">career intelligence</em>{' '}
            ecosystem.
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-foreground/75">
            Career Intelligence System is an intelligent, data-driven platform
            that helps students manage and improve their internship and career
            journey. Instead of separate tools, every module feeds the next.
          </p>
          <p className="mt-4 max-w-md leading-relaxed text-ink-foreground/60">
            Your profile, resume, GitHub and Codeforces data form a single
            career profile. That profile powers your recommendations, reveals
            your skill gaps, shapes your roadmap and flows into the
            opportunities you save and apply to.
          </p>
        </Reveal>

        <StaggerGroup staggerDelay={0.07} className="relative flex flex-col gap-3" aria-label="How modules connect">
          <span
            aria-hidden="true"
            className="absolute top-5 bottom-5 left-[4.75rem] w-px bg-ink-foreground/15 sm:left-[5.75rem]"
          />
          {flow.map((node) => (
            <StaggerItem key={node.stage} className="relative flex items-center gap-4">
              <span className="w-14 shrink-0 text-right font-mono text-[10px] tracking-wide text-ink-foreground/50 uppercase sm:w-18">
                {node.stage}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'relative z-10 size-2.5 shrink-0 rounded-full ring-4 ring-ink',
                  node.highlight ? 'bg-accent' : 'bg-ink-foreground/50',
                )}
              />
              <div className="flex flex-wrap gap-2">
                {node.items.map((item) => (
                  <span
                    key={item}
                    className={cn(
                      'rounded-full px-4 py-2 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm cursor-default',
                      node.highlight
                        ? 'bg-accent font-medium text-accent-foreground hover:bg-accent/90'
                        : 'border border-ink-foreground/20 bg-ink-foreground/5 hover:border-ink-foreground/40 hover:bg-ink-foreground/10',
                    )}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
