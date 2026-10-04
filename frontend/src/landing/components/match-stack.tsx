'use client'

import { useEffect, useState } from 'react'
import { Info, MapPin, Target } from 'lucide-react'
import { cn } from '@/lib/utils'

const profiles = [
  {
    goal: 'Backend Engineering',
    signals: ['Resume', 'GitHub', 'Codeforces'],
    skills: ['Java', 'SQL', 'DSA'],
    matches: [
      { role: 'Backend Developer Intern', place: 'Hybrid', score: 92, why: 'Goal + Java + SQL' },
      { role: 'Software Engineering Intern', place: 'Remote', score: 86, why: 'Goal + DSA signal' },
      { role: 'API Developer Intern', place: 'On-site', score: 78, why: 'Java + SQL' },
    ],
    gaps: ['Docker', 'System Design'],
  },
  {
    goal: 'Web Development',
    signals: ['Resume', 'GitHub'],
    skills: ['React', 'JavaScript', 'Git'],
    matches: [
      { role: 'Frontend Developer Intern', place: 'On-site', score: 95, why: 'Goal + React + JS' },
      { role: 'Full-Stack Developer Intern', place: 'Remote', score: 81, why: 'Goal + React' },
      { role: 'UI Engineering Intern', place: 'Hybrid', score: 76, why: 'JavaScript + Git' },
    ],
    gaps: ['Node.js', 'SQL'],
  },
  {
    goal: 'Data Science',
    signals: ['Resume', 'Codeforces'],
    skills: ['Python', 'SQL', 'Statistics'],
    matches: [
      { role: 'Data Analyst Intern', place: 'Hybrid', score: 94, why: 'Goal + Python + SQL' },
      { role: 'Business Analytics Intern', place: 'Remote', score: 83, why: 'SQL + Statistics' },
      { role: 'Machine Learning Intern', place: 'Hybrid', score: 72, why: 'Python + coding signal' },
    ],
    gaps: ['Machine Learning', 'Git'],
  },
]

export function MatchStack() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % profiles.length)
    }, 4800)
    return () => clearInterval(id)
  }, [])

  const profile = profiles[index]

  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
      <div
        aria-hidden="true"
        className="absolute -top-4 -left-4 h-full w-full rotate-[-4deg] rounded-3xl border border-border bg-secondary"
      />
      <div className="relative rounded-3xl border border-border bg-card p-5 shadow-[0_30px_80px_-30px_oklch(0.27_0.07_248/0.45)] sm:p-6">
        <div className="flex items-center justify-between">
          <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
            Career snapshot
          </p>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            Matching
          </span>
        </div>

        <div
          key={profile.goal}
          className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-500"
        >
          <div className="rounded-2xl bg-ink p-4 text-ink-foreground">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
              >
                <Target className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-ink-foreground/60">Career goal</p>
                <p className="font-medium">{profile.goal}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-ink-foreground/10 pt-3">
              {profile.signals.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-ink-foreground/20 px-2 py-0.5 text-[11px]"
                >
                  {s}
                </span>
              ))}
              {profile.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-ink-foreground/10 px-2 py-0.5 text-[11px]"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <ol className="mt-4 flex flex-col gap-2.5" aria-live="polite">
            {profile.matches.map((m, i) => (
              <li
                key={m.role}
                className="rounded-2xl border border-border bg-background/60 p-4 animate-in fade-in slide-in-from-right-4 fill-mode-both"
                style={{ animationDelay: `${150 + i * 140}ms`, animationDuration: '500ms' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {m.role}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="size-3" aria-hidden="true" />
                      {m.place}
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{m.why}</span>
                    </p>
                  </div>
                  <span className="font-serif text-3xl leading-none text-primary">
                    {m.score}
                    <span className="text-base">%</span>
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full origin-left rounded-full bg-primary transition-[width] duration-700 ease-out"
                    style={{ width: `${m.score}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            Skills to prioritize:
            {profile.gaps.map((g) => (
              <span
                key={g}
                className="rounded-full bg-accent/15 px-2 py-0.5 font-medium text-accent"
              >
                {g}
              </span>
            ))}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Info className="size-3.5 text-primary" aria-hidden="true" />
            Illustrative example
          </p>
          <div className="flex gap-1.5" role="tablist" aria-label="Sample profiles">
            {profiles.map((p, i) => (
              <button
                key={p.goal}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${p.goal} example`}
                onClick={() => setIndex(i)}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  i === index ? 'w-6 bg-primary' : 'w-1.5 bg-border',
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
