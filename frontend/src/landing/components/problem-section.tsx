import { Reveal, StaggerGroup, StaggerItem } from '@/components/ui/reveal'

const problems = [
  { problem: 'Not knowing which internships are actually relevant to you', answer: 'Recommendations' },
  { problem: 'Not knowing which skills you are missing', answer: 'Skill Gap Analysis' },
  { problem: 'Applying randomly without understanding career fit', answer: 'Explainable match score' },
  { problem: 'Having a resume but not knowing what it says about you', answer: 'Resume Intelligence' },
  { problem: 'Having GitHub and coding activity but not seeing how it counts', answer: 'GitHub + Codeforces' },
  { problem: 'No structured plan for what to improve next', answer: 'Career Roadmap' },
  { problem: 'Losing track of where you applied and what comes next', answer: 'Application Tracker' },
]

export function ProblemSection() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className="font-mono text-xs tracking-wide text-accent uppercase">
            The problem
          </p>
          <h2 className="mt-4 font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
            Career prep shouldn&apos;t feel like{' '}
            <em className="italic text-primary">guesswork.</em>
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
            Most students prepare for internships with scattered information
            and no clear direction. Career Intelligence System brings every
            piece together so you always know where you stand.
          </p>
        </Reveal>

        <StaggerGroup staggerDelay={0.06} className="flex flex-col border-t border-border">
          {problems.map((item, i) => (
            <StaggerItem
              key={item.problem}
              className="group grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-2 border-b border-border py-6 sm:grid-cols-[auto_1fr_auto] transition-all duration-200 hover:-translate-y-0.5 hover:px-3 hover:bg-card/50 rounded-lg cursor-default"
            >
              <span className="font-mono text-xs text-muted-foreground">
                {String(i + 1).padStart(2, '0')}
              </span>
              <p className="font-serif text-2xl leading-snug text-pretty transition-colors group-hover:text-primary md:text-[1.7rem]">
                {item.problem}
              </p>
              <span className="col-start-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-mono text-[11px] tracking-wide text-primary uppercase sm:col-start-3">
                <span aria-hidden="true" className="text-accent">
                  {'→'}
                </span>
                {item.answer}
              </span>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
