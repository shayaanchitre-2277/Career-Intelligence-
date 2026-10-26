import { Reveal, StaggerGroup, StaggerItem } from './ui/reveal'

const stages = [
  { name: 'Profile', body: 'Set your goals and skills, and connect your resume, GitHub and Codeforces.' },
  { name: 'Assess', body: 'See your career readiness and what your data says about you.' },
  { name: 'Discover', body: 'Find internships matched to your profile, with clear reasons.' },
  { name: 'Improve', body: 'Close skill gaps by following your personalized roadmap.' },
  { name: 'Apply', body: 'Save the right opportunities and apply with direction.' },
  { name: 'Track', body: 'Follow statuses, dates and reminders in one place.' },
]

export function Journey() {
  return (
    <section className="border-b border-border bg-secondary/50">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-xs tracking-wide text-accent uppercase">
              Your career growth journey
            </p>
            <h2 className="mt-4 font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
              More than an internship <em className="italic text-primary">search.</em>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Move from understanding yourself, to improving your skills, to
              applying for the right opportunities.
            </p>
          </div>
        </Reveal>

        <StaggerGroup
          as="ol"
          staggerDelay={0.08}
          className="relative mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6"
        >
          <span
            aria-hidden="true"
            className="absolute top-5 right-[8%] left-[8%] hidden h-px bg-border lg:block"
          />
          {stages.map((stage, i) => (
            <StaggerItem
              key={stage.name}
              as="li"
              className="relative flex flex-col lg:items-center lg:text-center"
            >
              <span
                className={
                  i === stages.length - 1
                    ? 'relative flex size-10 items-center justify-center rounded-full bg-accent font-mono text-xs text-accent-foreground'
                    : 'relative flex size-10 items-center justify-center rounded-full border border-border bg-card font-mono text-xs text-primary'
                }
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-5 font-serif text-3xl">{stage.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {stage.body}
              </p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
