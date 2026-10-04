export type CareerGoal =
  | 'Software Engineering'
  | 'Web Development'
  | 'Data Science'
  | 'Machine Learning'

export const CAREER_GOALS: CareerGoal[] = [
  'Software Engineering',
  'Web Development',
  'Data Science',
  'Machine Learning',
]

export const SKILLS = [
  'Python',
  'Java',
  'JavaScript',
  'React',
  'Node.js',
  'SQL',
  'Data Structures',
  'Machine Learning',
  'Docker',
  'Git',
] as const

export type Skill = (typeof SKILLS)[number]

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site'

export type SampleInternship = {
  id: string
  role: string
  goal: CareerGoal
  location: string
  mode: WorkMode
  requiredSkills: Skill[]
  valuesCompetitiveProgramming: boolean
}

export const SAMPLE_INTERNSHIPS: SampleInternship[] = [
  {
    id: '1',
    role: 'Backend Developer Intern',
    goal: 'Software Engineering',
    location: 'Bengaluru',
    mode: 'Hybrid',
    requiredSkills: ['Java', 'SQL', 'Git', 'Docker'],
    valuesCompetitiveProgramming: true,
  },
  {
    id: '2',
    role: 'Software Engineering Intern',
    goal: 'Software Engineering',
    location: 'Remote',
    mode: 'Remote',
    requiredSkills: ['Data Structures', 'Python', 'Git'],
    valuesCompetitiveProgramming: true,
  },
  {
    id: '3',
    role: 'Frontend Developer Intern',
    goal: 'Web Development',
    location: 'Pune',
    mode: 'On-site',
    requiredSkills: ['JavaScript', 'React', 'Git'],
    valuesCompetitiveProgramming: false,
  },
  {
    id: '4',
    role: 'Full-Stack Developer Intern',
    goal: 'Web Development',
    location: 'Remote',
    mode: 'Remote',
    requiredSkills: ['React', 'Node.js', 'SQL', 'Git'],
    valuesCompetitiveProgramming: false,
  },
  {
    id: '5',
    role: 'Data Analyst Intern',
    goal: 'Data Science',
    location: 'Hyderabad',
    mode: 'Hybrid',
    requiredSkills: ['Python', 'SQL'],
    valuesCompetitiveProgramming: false,
  },
  {
    id: '6',
    role: 'Machine Learning Intern',
    goal: 'Machine Learning',
    location: 'Bengaluru',
    mode: 'Hybrid',
    requiredSkills: ['Python', 'Machine Learning', 'SQL', 'Git'],
    valuesCompetitiveProgramming: true,
  },
]

export type MatchInput = {
  goal: CareerGoal
  skills: Skill[]
  mode: WorkMode | 'Any'
}

export type MatchResult = {
  internship: SampleInternship
  score: number
  matchedSkills: Skill[]
  missingSkills: Skill[]
  goalAligned: boolean
  modeAligned: boolean
}

const WEIGHTS = { goal: 30, skills: 45, mode: 15, coding: 10 }

export function matchInternship(
  internship: SampleInternship,
  { goal, skills, mode }: MatchInput,
): MatchResult {
  const matchedSkills = internship.requiredSkills.filter((s) =>
    skills.includes(s),
  )
  const missingSkills = internship.requiredSkills.filter(
    (s) => !skills.includes(s),
  )
  const goalAligned = internship.goal === goal
  const modeAligned = mode === 'Any' || internship.mode === mode
  const codingSignal = internship.valuesCompetitiveProgramming
    ? skills.includes('Data Structures')
    : true

  const score =
    (goalAligned ? WEIGHTS.goal : 0) +
    (matchedSkills.length / internship.requiredSkills.length) * WEIGHTS.skills +
    (modeAligned ? WEIGHTS.mode : 0) +
    (codingSignal ? WEIGHTS.coding : 0)

  return {
    internship,
    score: Math.round(score),
    matchedSkills,
    missingSkills,
    goalAligned,
    modeAligned,
  }
}
