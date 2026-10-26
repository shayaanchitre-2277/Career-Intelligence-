import { ClipboardCheck, Link2, Puzzle, Route, Search, UserRound } from 'lucide-react'
import { Reveal, StaggerGroup, StaggerItem } from './ui/reveal'

const steps = [
  {
    icon: UserRound,
    title: 'Build your profile',
    body: 'Add your career goals, skills and personal information.',
  },
  {
    icon: Link2,
    title: 'Connect your career data',
    body: 'Add your resume, GitHub and Codeforces information.',
  },
  {
    icon: Search,
    title: 'Discover opportunities',
    body: 'Explore internships matched to your profile, each with an explainable match score.',
  },
  {
    icon: Puzzle,
    title: 'Identify your gaps',
    body: 'Understand which skills you need to improve for the roles you want.',
  },
  {
    icon: Route,
    title: 'Follow your roadmap',
    body: 'Work through structured learning objectives and project tasks.',
  },
  {
    icon: ClipboardCheck,
    title: 'Track your progress',
    body: 'Save opportunities and manage your internship applications.',
  },
]

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 border-b border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <Reveal>
          <div className="grid gap-6 md:grid-cols-2 md:items-end">
            <div>
              <p className="font-mono text-xs tracking-wide text-accent uppercase">
                How it works
              </p>
              <h2 className="mt-4 font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
                From profile to <em className="italic text-primary">progress</em>{' '}
                in six steps.
              </h2>
            </div>
            <p className="max-w-md text-lg leading-relaxed text-muted-foreground md:justify-self-end">
              Set up your profile once. The platform turns your data into
              matches, gaps and a plan you can act on.
            </p>
          </div>
        </Reveal>

        <StaggerGroup
          as="ol"
          staggerDelay={0.08}
          className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3"
        >
          {steps.map((step, i) => (
            <StaggerItem
              key={step.title}
              as="li"
              className="group relative flex flex-col bg-card p-8 transition-all duration-300 hover:bg-ink hover:text-ink-foreground hover:-translate-y-1 hover:shadow-lg hover:z-10 cursor-default md:p-10"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-serif text-6xl leading-none text-border transition-colors group-hover:text-ink-foreground/20">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-10 font-serif text-3xl">{step.title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground transition-colors group-hover:text-ink-foreground/75">
                {step.body}
              </p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
