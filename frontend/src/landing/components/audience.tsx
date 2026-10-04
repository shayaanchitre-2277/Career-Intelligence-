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

        <ul className="flex flex-col">
          {audiences.map((a, i) => (
            <li
              key={a}
              className="flex items-center gap-5 border-b border-border py-5 first:border-t"
            >
              <span
                aria-hidden="true"
                className={
                  i % 2
                    ? 'size-3 shrink-0 rounded-full bg-primary'
                    : 'size-3 shrink-0 rounded-full bg-accent'
                }
              />
              <span className="font-serif text-3xl leading-tight text-balance md:text-4xl">
                {a}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
