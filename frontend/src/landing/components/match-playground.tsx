'use client'

import { Fragment, useMemo, useState } from 'react'
import { Check, MapPin, Plus } from 'lucide-react'
import {
  CAREER_GOALS,
  SAMPLE_INTERNSHIPS,
  SKILLS,
  matchInternship,
  type CareerGoal,
  type Skill,
  type WorkMode,
} from '@/lib/internships'
import { cn } from '@/lib/utils'
import { Reveal, PreviewReveal } from './ui/reveal'

const modes: (WorkMode | 'Any')[] = ['Any', 'Remote', 'Hybrid', 'On-site']

const signals = [
  'Career Goal',
  'Skills',
  'Location',
  'Work Mode',
  'Internship Requirements',
  'Coding Skills',
]

const chipBase =
  'rounded-full border px-3.5 py-1.5 text-sm transition-all focus-visible:ring-3 focus-visible:ring-accent/60 focus-visible:outline-none'

export function MatchPlayground() {
  const [goal, setGoal] = useState<CareerGoal>('Software Engineering')
  const [skills, setSkills] = useState<Skill[]>(['Java', 'SQL', 'Git'])
  const [mode, setMode] = useState<WorkMode | 'Any'>('Any')

  const results = useMemo(
    () =>
      SAMPLE_INTERNSHIPS.map((i) => matchInternship(i, { goal, skills, mode }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    [goal, skills, mode],
  )

  function toggleSkill(skill: Skill) {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    )
  }

  return (
    <section
      id="matching"
      className="relative scroll-mt-16 overflow-hidden border-b border-border bg-primary text-primary-foreground"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 -left-48 size-[30rem] rounded-full border-[56px] border-accent/80"
      />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <Reveal>
          <div className="max-w-3xl">
            <p className="font-mono text-xs tracking-wide text-accent uppercase">
              Intelligent matching
            </p>
            <h2 className="mt-4 font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
              Opportunities matched to <em className="italic">you.</em>
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-primary-foreground/75">
              Recommendations aren&apos;t random. Explainable, profile-based
              internship matching weighs several signals from your profile and
              shows you exactly why a role fits.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <ul
            className="mt-10 flex flex-wrap items-center gap-2"
            aria-label="Signals used for matching"
          >
            {signals.map((s, i) => (
              <Fragment key={s}>
                <li className="rounded-full border border-primary-foreground/25 px-4 py-2 text-sm">
                  {s}
                </li>
                <li aria-hidden="true" className="font-serif text-2xl text-accent">
                  {i < signals.length - 1 ? '+' : '='}
                </li>
              </Fragment>
            ))}
            <li className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">
              Personalized Internship Match
            </li>
          </ul>
        </Reveal>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <div>
              <p className="font-serif text-2xl">See how it works</p>
              <p className="mt-1 text-sm text-primary-foreground/65">
                An interactive illustration using sample internships.
              </p>

              <fieldset className="mt-8">
                <legend className="text-sm font-medium text-primary-foreground/80">
                  Career goal
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CAREER_GOALS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={goal === g}
                      onClick={() => setGoal(g)}
                      className={cn(
                        chipBase,
                        goal === g
                          ? 'border-primary-foreground bg-primary-foreground text-primary'
                          : 'border-primary-foreground/25 text-primary-foreground/85 hover:border-primary-foreground/60',
                      )}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="mt-7">
                <legend className="text-sm font-medium text-primary-foreground/80">
                  Your skills
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {SKILLS.map((skill) => {
                    const active = skills.includes(skill)
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSkill(skill)}
                        className={cn(
                          chipBase,
                          active
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-primary-foreground/25 text-primary-foreground/85 hover:border-primary-foreground/60',
                        )}
                      >
                        {skill}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="mt-7">
                <legend className="text-sm font-medium text-primary-foreground/80">
                  Work mode
                </legend>
                <div className="mt-3 inline-flex flex-wrap rounded-full border border-primary-foreground/25 p-1">
                  {modes.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                      className={cn(
                        'rounded-full px-4 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-accent/60 focus-visible:outline-none',
                        mode === m
                          ? 'bg-primary-foreground text-primary'
                          : 'text-primary-foreground/80 hover:text-primary-foreground',
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          </Reveal>

          <PreviewReveal>
            <div
              className="rounded-3xl bg-card p-4 text-card-foreground shadow-2xl sm:p-6"
              aria-live="polite"
            >
              <div className="flex items-center justify-between px-2 pb-4">
                <p className="font-serif text-2xl">Top matches</p>
                <p className="font-mono text-xs text-muted-foreground">
                  Sample data
                </p>
              </div>

              <ul className="flex flex-col gap-3">
                {results.map((r, i) => (
                  <li
                    key={r.internship.id}
                    className={cn(
                      'rounded-2xl border border-border p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-default',
                      i === 0 && 'border-primary/40 bg-secondary/60',
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{r.internship.role}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="size-3" aria-hidden="true" />
                          {r.internship.location === r.internship.mode
                            ? r.internship.mode
                            : `${r.internship.location} · ${r.internship.mode}`}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="font-serif text-3xl leading-none text-primary">
                          {r.score}
                          <span className="text-base">%</span>
                        </span>
                        <span className="mt-1 text-[11px] text-muted-foreground">
                          match
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                        style={{ width: `${r.score}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5',
                          r.goalAligned
                            ? 'bg-primary/10 text-primary'
                            : 'bg-muted text-muted-foreground line-through',
                        )}
                      >
                        Goal
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5',
                          r.modeAligned
                            ? 'bg-primary/10 text-primary'
                            : 'bg-muted text-muted-foreground line-through',
                        )}
                      >
                        Work mode
                      </span>
                      {r.matchedSkills.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-primary"
                        >
                          <Check className="size-3" aria-hidden="true" />
                          {s}
                        </span>
                      ))}
                      {r.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-accent"
                        >
                          <Plus className="size-3" aria-hidden="true" />
                          <span className="sr-only">Missing skill:</span>
                          {s}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mt-4 px-2 text-xs text-muted-foreground">
                <span className="text-primary">Blue</span> marks aligned
                signals. <span className="text-accent">Coral</span> marks skill
                gaps, which feed directly into your roadmap.
              </p>
            </div>
          </PreviewReveal>
        </div>
      </div>
    </section>
  )
}
