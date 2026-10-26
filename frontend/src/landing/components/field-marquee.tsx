const modules = [
  'Career Profile',
  'Internship Recommendations',
  'Skill Gap Analysis',
  'Career Roadmap',
  'Resume Intelligence',
  'GitHub Intelligence',
  'Codeforces Intelligence',
  'Saved Internships',
  'Application Tracking',
  'Career Dashboard',
]

export function FieldMarquee() {
  return (
    <section
      aria-label="Platform modules"
      className="overflow-hidden border-b border-border bg-ink py-5 text-ink-foreground"
    >
      <div className="flex w-max motion-safe:animate-marquee whitespace-nowrap">
        {[0, 1].map((set) => (
          <div key={set} className="flex gap-10 pr-10" aria-hidden={set === 1}>
            {modules.map((item, i) => (
              <span
                key={`${item}-${i}`}
                className="flex items-center gap-10 font-serif text-2xl md:text-3xl"
              >
                <span className={i % 2 ? 'italic text-ink-foreground/70' : ''}>
                  {item}
                </span>
                <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
