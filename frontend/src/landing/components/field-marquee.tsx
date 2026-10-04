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
  const loop = [...modules, ...modules]
  return (
    <section
      aria-label="Platform modules"
      className="overflow-hidden border-b border-border bg-ink py-5 text-ink-foreground"
    >
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
        {loop.map((item, i) => (
          <span
            key={`${item}-${i}`}
            aria-hidden={i >= modules.length}
            className="flex items-center gap-10 font-serif text-2xl md:text-3xl"
          >
            <span className={i % 2 ? 'italic text-ink-foreground/70' : ''}>
              {item}
            </span>
            <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
          </span>
        ))}
      </div>
    </section>
  )
}
