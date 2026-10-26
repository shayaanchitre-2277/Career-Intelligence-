import { cn } from '@/lib/utils'
import { Reveal, StaggerGroup, StaggerItem } from './ui/reveal'

const audiences = [
  'College students',
  'Students preparing for internships',
  'Students preparing for placements',
  'Students exploring career paths',
  'Students deciding which skills to learn next',
]

export function Audience() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <Reveal>
          <div>
            <p className="font-mono text-xs tracking-wide text-accent uppercase">
              Who is it for?
            </p>
            <h2 className="mt-4 font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
              Built for students who want{' '}
              <em className="italic text-primary">clarity.</em>
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
              Whether you&apos;re applying for your first internship or
              preparing for placements, the platform meets you where you are.
            </p>
          </div>
        </Reveal>

        <StaggerGroup as="ul" staggerDelay={0.08} className="flex flex-col">
          {audiences.map((a, i) => (
            <StaggerItem
              key={a}
              as="li"
              className="group flex items-center gap-5 border-b border-border py-5 first:border-t transition-all duration-200 hover:-translate-y-0.5 hover:px-2 cursor-default"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-3 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125',
                  i % 2 ? 'bg-primary' : 'bg-accent'
                )}
              />
              <span className="font-serif text-3xl leading-tight text-balance md:text-4xl transition-colors duration-200 group-hover:text-primary">
                {a}
              </span>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
