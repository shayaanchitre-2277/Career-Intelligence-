import {
  Bookmark,
  ClipboardList,
  Code2,
  FileText,
  GitBranch,
  LayoutDashboard,
  Map,
  Puzzle,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/ui/reveal'

type Tone = 'ink' | 'accent' | 'card' | 'secondary' | 'primary'

type Feature = {
  icon: LucideIcon
  question: string
  title: string
  body: string
  points: string[]
  tone: Tone
  span: string
}

const features: Feature[] = [
  {
    icon: Sparkles,
    question: 'What fits me?',
    title: 'Personalized Internship Recommendations',
    body: 'Your profile is compared against internship opportunities to produce an explainable match score — so you see why a role fits, not just a random list.',
    points: ['Career goal alignment', 'Skills', 'Location', 'Work mode', 'Internship requirements', 'Coding skills'],
    tone: 'ink',
    span: 'md:col-span-4',
  },
  {
    icon: Puzzle,
    question: 'What should I do next?',
    title: 'Skill Gap Analysis',
    body: 'What skills am I missing for the opportunities I want? Compare what you have with what relevant internships expect.',
    points: ['Existing skills', 'Missing skills', 'Skills to prioritize'],
    tone: 'accent',
    span: 'md:col-span-2',
  },
  {
    icon: Map,
    question: 'What should I do next?',
    title: 'Career Roadmap',
    body: 'Skill gaps become a structured path, so you never wonder what to learn next.',
    points: ['Learning objectives', 'Tasks', 'Priorities', 'Estimated time', 'Project-oriented tasks'],
    tone: 'card',
    span: 'md:col-span-3',
  },
  {
    icon: LayoutDashboard,
    question: 'Where am I right now?',
    title: 'Student Career Dashboard',
    body: 'Your central career command center — an overview of your readiness and activity in one place.',
    points: ['Profile completion', 'Career readiness', 'Recommendations', 'Saved internships', 'Applications', 'Skills'],
    tone: 'secondary',
    span: 'md:col-span-3',
  },
  {
    icon: FileText,
    question: 'Where am I right now?',
    title: 'Resume Intelligence',
    body: 'Upload your resume. Extracted information strengthens your career profile and recommendations. Understand what your resume says about you.',
    points: ['Resume upload', 'Information extraction'],
    tone: 'card',
    span: 'md:col-span-2',
  },
  {
    icon: GitBranch,
    question: 'Where am I right now?',
    title: 'GitHub Intelligence',
    body: 'Connect your GitHub profile for added insight into your technical profile and skills.',
    points: ['Profile', 'Projects', 'Technical activity', 'Skills'],
    tone: 'card',
    span: 'md:col-span-2',
  },
  {
    icon: Code2,
    question: 'Where am I right now?',
    title: 'Codeforces Intelligence',
    body: 'Connect your Codeforces handle. Relevant competitive programming skills also contribute to matching.',
    points: ['Rating', 'Rank', 'Contests', 'Solved problems', 'Problem tags'],
    tone: 'card',
    span: 'md:col-span-2',
  },
  {
    icon: Bookmark,
    question: 'What fits me?',
    title: 'Saved Internships',
    body: 'Bookmark interesting opportunities and come back to them later without searching again.',
    points: ['Bookmark roles', 'Revisit anytime'],
    tone: 'secondary',
    span: 'md:col-span-3',
  },
  {
    icon: ClipboardList,
    question: 'What should I do next?',
    title: 'Application Tracker',
    body: 'Manage your internship search from one place and always know where every application stands.',
    points: ['Applied', 'Interviews', 'Application status', 'Important dates', 'Reminders'],
    tone: 'primary',
    span: 'md:col-span-3',
  },
]

const toneStyles: Record<Tone, { card: string; icon: string; body: string; chip: string; tag: string }> = {
  ink: {
    card: 'bg-ink text-ink-foreground',
    icon: 'text-accent',
    body: 'text-ink-foreground/75',
    chip: 'bg-ink-foreground/10',
    tag: 'text-ink-foreground/50',
  },
  accent: {
    card: 'bg-accent text-accent-foreground',
    icon: '',
    body: 'text-accent-foreground/85',
    chip: 'bg-accent-foreground/15',
    tag: 'text-accent-foreground/70',
  },
  primary: {
    card: 'bg-primary text-primary-foreground',
    icon: 'text-accent',
    body: 'text-primary-foreground/75',
    chip: 'bg-primary-foreground/10',
    tag: 'text-primary-foreground/55',
  },
  card: {
    card: 'border border-border bg-card',
    icon: 'text-primary',
    body: 'text-muted-foreground',
    chip: 'bg-secondary text-secondary-foreground',
    tag: 'text-muted-foreground',
  },
  secondary: {
    card: 'border border-border bg-secondary',
    icon: 'text-primary',
    body: 'text-muted-foreground',
    chip: 'bg-card text-secondary-foreground',
    tag: 'text-muted-foreground',
  },
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 border-b border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <Reveal className="grid gap-6 md:grid-cols-2 md:items-end">
          <div>
            <p className="font-mono text-xs tracking-wide text-accent uppercase">
              Core features
            </p>
            <h2 className="mt-4 max-w-3xl font-serif text-5xl leading-none tracking-tight text-balance md:text-6xl">
              Everything you need to plan your{' '}
              <em className="italic text-primary">next move.</em>
            </h2>
          </div>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground md:justify-self-end">
            Nine connected modules, each answering one of three questions:
            where you are, what fits you, and what to do next.
          </p>
        </Reveal>

        <StaggerGroup staggerDelay={0.06} className="mt-16 grid gap-4 md:grid-cols-6">
          {features.map((f) => {
            const tone = toneStyles[f.tone]
            return (
              <StaggerItem
                key={f.title}
                className={cn('flex flex-col', f.span)}
              >
                <article
                  className={cn(
                    'flex flex-col justify-between rounded-3xl p-8 md:p-9 h-full transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-default',
                    tone.card,
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <f.icon className={cn('size-8', tone.icon)} aria-hidden="true" />
                    <span className={cn('font-mono text-[10px] tracking-wide uppercase', tone.tag)}>
                      {f.question}
                    </span>
                  </div>
                  <div className="mt-12">
                    <h3 className="font-serif text-3xl leading-tight text-balance md:text-4xl">
                      {f.title}
                    </h3>
                    <p className={cn('mt-3 max-w-lg leading-relaxed', tone.body)}>
                      {f.body}
                    </p>
                    <ul className="mt-6 flex flex-wrap gap-1.5" aria-label={`${f.title} highlights`}>
                      {f.points.map((p) => (
                        <li
                          key={p}
                          className={cn('rounded-full px-3 py-1 text-xs', tone.chip)}
                        >
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </StaggerItem>
            )
          })}
        </StaggerGroup>
      </div>
    </section>
  )
}
