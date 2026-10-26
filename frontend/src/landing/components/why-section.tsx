import { Blocks, Compass, Layers, ListChecks, Lightbulb, Workflow } from 'lucide-react'
import { Reveal, StaggerGroup, StaggerItem } from './ui/reveal'

const benefits = [
  { icon: Layers, title: 'One platform', body: 'Manage your career preparation in one place.' },
  { icon: Compass, title: 'Personalized', body: 'Recommendations are based on your profile and goals.' },
  { icon: ListChecks, title: 'Actionable', body: 'Know which skills to improve and what to do next.' },
  { icon: Lightbulb, title: 'Explainable', body: 'Understand why an internship matches your profile.' },
  { icon: Workflow, title: 'Connected', body: 'Your profile, resume, GitHub, coding activity and internship journey, together.' },
  { icon: Blocks, title: 'Structured', body: 'Turn career preparation into a clear roadmap.' },
]

export function WhySection() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <Reveal>
          <p className="font-mono text-xs tracking-wide text-accent uppercase">
            Why Career Intelligence System
          </p>
          <h2 className="mt-4 max-w-3xl font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
            Career preparation, finally{' '}
            <em className="italic text-primary">connected.</em>
          </h2>
        </Reveal>

        <StaggerGroup
          as="ul"
          staggerDelay={0.08}
          className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3"
        >
          {benefits.map((b) => (
            <StaggerItem
              key={b.title}
              as="li"
              className="group flex flex-col bg-card p-8 transition-all duration-300 hover:bg-secondary hover:-translate-y-1 hover:shadow-md hover:z-10 relative cursor-default md:p-10"
            >
              <b.icon className="size-7 text-primary transition-colors group-hover:text-accent" aria-hidden="true" />
              <h3 className="mt-8 font-serif text-3xl">{b.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{b.body}</p>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
