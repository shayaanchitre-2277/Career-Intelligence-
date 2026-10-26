/**
 * Onboarding Reference Data & Constants
 * -------------------------------------
 * Categorized options for career goals, technical skills, institutions,
 * degrees, locations, and learning preferences.
 */

export const POPULAR_COLLEGES = [
  'International Institute of Information Technology Bangalore (IIITB)',
  'Indian Institute of Technology Bombay (IIT Bombay)',
  'Indian Institute of Technology Delhi (IIT Delhi)',
  'Indian Institute of Technology Madras (IIT Madras)',
  'BITS Pilani',
  'IIIT Hyderabad',
  'National Institute of Technology Karnataka (NIT Surathkal)',
  'National Institute of Technology Tiruchirappalli (NIT Trichy)',
  'Delhi Technological University (DTU)',
  'Netaji Subhas University of Technology (NSUT)',
  'Vellore Institute of Technology (VIT)',
  'Manipal Institute of Technology',
  'RV College of Engineering',
  'PES University',
  'BMS College of Engineering',
  'Anna University',
  'Jadavpur University',
  'College of Engineering Pune (COEP)',
];

export const POPULAR_DEGREES = [
  'B.Tech Computer Science and Engineering',
  'B.Tech Information Technology',
  'B.Tech Artificial Intelligence & Data Science',
  'B.E. Computer Science',
  'M.Tech Computer Science',
  'Integrated M.Tech (iMTech)',
  'BCA (Bachelor of Computer Applications)',
  'MCA (Master of Computer Applications)',
  'B.Sc Computer Science',
  'M.Sc Data Science',
  'B.Tech Electronics and Communication',
];

export const POPULAR_LOCATIONS = [
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Mumbai',
  'Delhi NCR',
  'Gurugram',
  'Noida',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Remote',
];

export const CAREER_ROLES = [
  { id: 'full-stack', title: 'Full-Stack Developer', icon: 'layers', desc: 'End-to-end web apps, modern APIs & UI' },
  { id: 'backend', title: 'Backend Engineer', icon: 'dns', desc: 'Distributed systems, high-scale APIs & microservices' },
  { id: 'frontend', title: 'Frontend Engineer', icon: 'desktop_windows', desc: 'Interactive UI, modern JS/TS & performance' },
  { id: 'ml-ai', title: 'Machine Learning / AI Engineer', icon: 'psychology', desc: 'Model training, GenAI, PyTorch & LLM pipelines' },
  { id: 'data-scientist', title: 'Data Scientist', icon: 'analytics', desc: 'Statistical modeling, analytics & predictive systems' },
  { id: 'devops-cloud', title: 'DevOps & Cloud Engineer', icon: 'cloud', desc: 'CI/CD, Kubernetes, Docker & cloud infra' },
  { id: 'mobile', title: 'Mobile App Developer', icon: 'smartphone', desc: 'Cross-platform iOS & Android apps' },
  { id: 'cybersecurity', title: 'Cybersecurity Analyst', icon: 'security', desc: 'Application security, penetration testing & auditing' },
];

export const WORK_MODES = [
  { id: 'remote', label: 'Remote', icon: 'home' },
  { id: 'hybrid', label: 'Hybrid', icon: 'shuffle' },
  { id: 'in-office', label: 'In-Office', icon: 'apartment' },
  { id: 'flexible', label: 'Open to All', icon: 'all_inclusive' },
];

export const INDUSTRIES = [
  'Fintech & Payments',
  'Artificial Intelligence / LLMs',
  'Enterprise SaaS & Cloud',
  'E-Commerce & Retail Tech',
  'HealthTech & Biotech',
  'EdTech & Learning',
  'Developer Tools & Infra',
  'Cybersecurity',
  'Gaming & Interactive Media',
];

export const SKILL_CATEGORIES = [
  {
    category: 'Programming Languages',
    skills: ['Python', 'Java', 'JavaScript', 'TypeScript', 'C++', 'C', 'Go', 'Rust', 'SQL'],
  },
  {
    category: 'Web & Frameworks',
    skills: ['React', 'Node.js', 'Express.js', 'FastAPI', 'Next.js', 'Django', 'Tailwind CSS', 'HTML/CSS', 'Vue.js', 'Flask'],
  },
  {
    category: 'AI, ML & Data Science',
    skills: ['Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Pandas', 'NumPy', 'Scikit-Learn', 'Natural Language Processing', 'Computer Vision'],
  },
  {
    category: 'Databases & Storage',
    skills: ['PostgreSQL', 'MongoDB', 'MySQL', 'Redis', 'Supabase', 'SQLite', 'Elasticsearch'],
  },
  {
    category: 'Cloud, DevOps & Tools',
    skills: ['Git', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Linux', 'REST APIs', 'GraphQL', 'CI/CD'],
  },
  {
    category: 'Core Computer Science',
    skills: ['Data Structures', 'Algorithms', 'System Design', 'Object-Oriented Programming (OOP)', 'Database Management Systems (DBMS)', 'Operating Systems', 'Computer Networks'],
  },
];

export const PROJECT_TYPES = [
  'Full-Stack Web App',
  'Machine Learning / AI',
  'Backend API / Microservices',
  'Mobile Application',
  'Data Pipeline & Analytics',
  'Cloud Infrastructure / DevOps',
  'Open Source Contribution',
  'Competitive Programming / Algorithms',
];

export const LEARNING_HOURS_OPTIONS = [
  { id: 'under-5', label: '< 5 hrs / week', desc: 'Light paced, balance with exam schedule' },
  { id: '5-10', label: '5 – 10 hrs / week', desc: 'Moderate, regular weekday practice' },
  { id: '10-20', label: '10 – 20 hrs / week', desc: 'Intensive, career accelerator pace' },
  { id: '20-plus', label: '20+ hrs / week', desc: 'Full-time preparation / vacation mode' },
];

export const LEARNING_FORMATS = [
  { id: 'project-based', label: 'Project-Based Building', icon: 'construction', desc: 'Learning through building tangible applications' },
  { id: 'interactive', label: 'Interactive Coding & Challenges', icon: 'code', desc: 'Hands-on problem solving on LeetCode/Codeforces' },
  { id: 'video', label: 'Video Courses & Walkthroughs', icon: 'smart_display', desc: 'Structured tutorials and visual demonstrations' },
  { id: 'docs', label: 'Documentation & Case Studies', icon: 'menu_book', desc: 'Official documentation and architecture whitepapers' },
];

export const INTERNSHIP_TIMELINES = [
  { id: 'immediate', label: 'Immediately Available', desc: 'Ready to join full-time or part-time now' },
  { id: '1-3-months', label: 'Within 1 – 3 Months', desc: 'Completing current semester first' },
  { id: 'summer-2026', label: 'Summer 2026', desc: 'Targeting summer internship window' },
  { id: 'exploring', label: 'Exploring Options', desc: 'Not actively seeking immediate offers' },
];
