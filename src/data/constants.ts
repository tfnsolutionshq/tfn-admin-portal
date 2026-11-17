import type { Category, PortalRole } from './types';

export const COURSE_FEE = 150000;
export const PAY_WINDOW_MIN = 30;
export const BANK = {
  bank: 'Bank name to be confirmed',
  name: 'TurboFlux Network Solutions Ltd',
  no: '0000000000',
};
export const WHATSAPP_LINK = 'https://chat.whatsapp.com/TFN-cohort-invite-link';
export const WA_NUMBER = '2347120033922';
export const HUB_ADDRESS =
  'Office B31, 4th Floor, Awka Trade Centre Complex, Plot 71 Emeka Anyaoku Boulevard, Aroma Junction, 420110, Awka';

export const CATS: Category[] = [
  { id: 'software', name: 'Software & Web', ic: 'code' },
  { id: 'infra', name: 'Cloud, Security & IT', ic: 'shield-check' },
  { id: 'data', name: 'Data & AI', ic: 'bar-chart-3' },
  { id: 'creative', name: 'Creative & Marketing', ic: 'palette' },
  { id: 'business', name: 'Business & Management', ic: 'briefcase' },
];

export const FEATURED = [
  'fullstack',
  'mobile',
  'data',
  'cloud',
  'cyber',
  'marketing',
  'graphics',
  'business',
  'product',
  'va',
];

export const KIDS = [
  {
    ic: 'code',
    t: 'Young Coders',
    d: 'Start with Scratch, then move on to HTML and simple Python. Build games and small websites.',
    tags: ['Scratch', 'HTML', 'Python'],
  },
  {
    ic: 'palette',
    t: 'Creative Studio',
    d: 'Design posters, edit short videos and bring ideas to life with Canva and CapCut.',
    tags: ['Canva', 'CapCut', 'Design'],
  },
  {
    ic: 'brain',
    t: 'AI Explorers',
    d: 'Find out how AI works, use it safely and creatively, and learn to spot what is real online.',
    tags: ['AI tools', 'Safe use', 'Creativity'],
  },
  {
    ic: 'shield-check',
    t: 'Digital Skills & Safety',
    d: 'Typing, computer basics, safe browsing, strong passwords and good online manners.',
    tags: ['Computer basics', 'Online safety'],
  },
  {
    ic: 'lightbulb',
    t: 'Young Entrepreneurs',
    d: 'Spot a problem, shape an idea, price it and pitch it like a real founder.',
    tags: ['Ideas', 'Pitching', 'Money basics'],
  },
  {
    ic: 'smartphone',
    t: 'App Makers',
    d: 'Turn an idea into a simple mobile app using beginner-friendly tools.',
    tags: ['App design', 'No-code tools'],
  },
];

export const STORIES = [
  { n: 'Chiamaka Obi', s: 'frontend', p: 4, q: 'I came in knowing no code. By the end I had a live portfolio site and my first freelance client.', r: 'Frontend Development' },
  { n: 'Tunde Adeyemi', s: 'cloud', p: 1, q: 'The projects made the difference. I could show real AWS work in my interviews.', r: 'Cloud & DevOps' },
  { n: 'Zainab Bello', s: 'marketing', p: 5, q: 'I ran my first paid campaign for a real business before the programme even ended.', r: 'Digital Marketing' },
  { n: 'Emeka Okafor', s: 'backend', p: 3, q: 'Building and deploying a real API gave me the confidence to apply for developer roles.', r: 'Backend Development' },
  { n: 'Amaka Udeh', s: 'graphics', p: 8, q: 'I left with a brand kit, a case study and the courage to price my own work.', r: 'Graphics Design' },
  { n: 'Ifeoma Nwosu', s: 'data', p: 2, q: 'Turning raw spreadsheets into a dashboard my manager actually uses was a proud moment.', r: 'Data Analytics & BI' },
  { n: 'Kelechi Onuoha', s: 'va', p: 9, q: 'I now support two clients abroad with calendars, inboxes and research, all remotely.', r: 'Virtual Assistant' },
  { n: 'Seun Ajayi', s: 'video', p: 6, q: 'My showreel got me my first paid shoot. The sound and colour modules changed my edits.', r: 'Video Editing' },
];

export const TALENT = [
  { id: 't1', n: 'Chiamaka Obi', s: 'frontend', p: 4, role: 'Frontend developer', skills: ['React', 'TypeScript', 'Tailwind CSS'], av: 'Open to full-time', bio: 'Builds fast, accessible interfaces and enjoys turning designs into polished products.', proj: 'E-commerce frontend with cart, checkout and authentication.' },
  { id: 't2', n: 'Tunde Adeyemi', s: 'cloud', p: 1, role: 'Cloud and DevOps engineer', skills: ['AWS', 'Docker', 'Terraform'], av: 'Open to contract', bio: 'Automates deployments and keeps cloud costs and uptime under control.', proj: 'Auto-scaling web application with a CI/CD pipeline on AWS.' },
  { id: 't3', n: 'Ifeoma Nwosu', s: 'data', p: 2, role: 'Data analyst', skills: ['SQL', 'Power BI', 'Python'], av: 'Available for projects', bio: 'Turns messy data into dashboards and clear recommendations for decision-makers.', proj: 'Executive sales dashboard for a retail SME.' },
  { id: 't4', n: 'Emeka Okafor', s: 'backend', p: 3, role: 'Backend developer', skills: ['Python', 'Django', 'PostgreSQL'], av: 'Open to full-time', bio: 'Designs reliable APIs with clean data models and solid authentication.', proj: 'Social platform API with JWT authentication, deployed to the cloud.' },
  { id: 't5', n: 'Zainab Bello', s: 'marketing', p: 5, role: 'Digital marketer', skills: ['Meta Ads', 'SEO', 'Analytics'], av: 'Available for projects', bio: 'Plans and runs campaigns that bring in customers and reports on every naira spent.', proj: '30-day multi-channel campaign for a local brand.' },
  { id: 't6', n: 'Chidi Eze', s: 'cyber', p: 7, role: 'Security analyst', skills: ['SOC', 'Vulnerability assessment', 'Linux hardening'], av: 'Open to full-time', bio: 'Monitors threats, tests defences and writes reports that teams act on.', proj: 'Network security audit and phishing simulation for a mock company.' },
  { id: 't7', n: 'Amaka Udeh', s: 'graphics', p: 8, role: 'Graphic and brand designer', skills: ['Illustrator', 'Photoshop', 'Brand identity'], av: 'Available for projects', bio: 'Creates consistent visual identities, from logos to packaging.', proj: 'Complete brand kit and packaging for a food business.' },
  { id: 't8', n: 'Seun Ajayi', s: 'video', p: 6, role: 'Video editor', skills: ['Premiere Pro', 'After Effects', 'Colour grading'], av: 'Open to contract', bio: 'Edits promos, social series and event films with strong pacing and sound.', proj: 'Brand promo with motion graphics and social cut-downs.' },
  { id: 't9', n: 'Blessing Ekpo', s: 'project', p: 0, role: 'Project coordinator', skills: ['Agile & Scrum', 'MS Project', 'Risk management'], av: 'Open to full-time', bio: 'Keeps projects on time and stakeholders informed with clear plans and reporting.', proj: 'Full project management plan with schedule, budget and risk register.' },
  { id: 't10', n: 'Kelechi Onuoha', s: 'va', p: 9, role: 'Virtual assistant', skills: ['Executive support', 'Zapier', 'Customer support'], av: 'Available for projects', bio: 'Runs calendars, inboxes and research so busy founders can focus on growth.', proj: 'Virtual assistant toolkit with SOPs and an automated workflow.' },
  { id: 't11', n: 'Ngozi Anyanwu', s: 'product', p: 2, role: 'Product manager', skills: ['User research', 'Roadmapping', 'Figma'], av: 'Open to full-time', bio: 'Turns user problems into prioritised roadmaps and well-scoped products.', proj: 'Product case study from research to investor-style pitch.' },
  { id: 't12', n: 'Obinna Nwankwo', s: 'fullstack', p: 7, role: 'Full-stack developer', skills: ['Next.js', 'Node.js', 'PostgreSQL'], av: 'Open to contract', bio: 'Ships complete web products, from database design to deployment.', proj: 'Booking application with payments and an admin dashboard.' },
];

export const BLOG = [
  { slug: 'choose-your-first-tech-skill', t: 'How to choose your first tech skill', cat: 'Career Guides', read: '5 min read', ic: 'compass', v: 0, ex: 'Too many options can freeze you. Here is a simple way to pick one skill and start.' },
  { slug: 'beginner-projects-for-your-portfolio', t: 'Five beginner projects that make a portfolio stand out', cat: 'Career Guides', read: '4 min read', ic: 'layers', v: 1, ex: 'Employers want proof. These starter projects show real skill without needing years of experience.' },
  { slug: 'what-does-a-devops-engineer-do', t: 'What does a DevOps engineer actually do?', cat: 'Industry Insights', read: '5 min read', ic: 'cloud', v: 2, ex: 'A plain-language look at the role that keeps modern software running.' },
  { slug: 'digital-marketing-skills-businesses-need', t: 'Digital marketing skills businesses look for', cat: 'Industry Insights', read: '4 min read', ic: 'megaphone', v: 0, ex: 'From content to analytics, here is what turns marketing knowledge into results.' },
  { slug: 'learn-faster-studying-part-time', t: 'How to learn faster when you study part-time', cat: 'Study Tips', read: '4 min read', ic: 'book-open', v: 1, ex: 'Short, regular practice beats occasional long sessions. A few habits that help.' },
  { slug: 'start-as-a-virtual-assistant', t: 'Getting started as a virtual assistant for global clients', cat: 'Career Guides', read: '5 min read', ic: 'headphones', v: 2, ex: 'Remote admin support is a practical way to earn from home. Here is how to begin.' },
  { slug: 'why-kids-should-learn-digital-skills', t: 'Why children should start learning digital skills early', cat: 'Kids & Teens', read: '4 min read', ic: 'smile', v: 0, ex: 'Digital skills are life skills. Starting young builds confidence, creativity and safety.' },
  { slug: 'certifications-that-help-beginners', t: 'How certifications help beginners get noticed', cat: 'Career Guides', read: '4 min read', ic: 'award', v: 1, ex: 'A certification is not a shortcut, but it can open doors when paired with real projects.' },
];

export const HUB_SPACES = [
  { id: 'training', n: 'Training room', cap: 28, ic: 'presentation', v: 0, d: 'Host small-size entrepreneurship sessions, workshops and webinar trainings.' },
  { id: 'flexi', n: 'Flexi working desk', cap: 12, ic: 'laptop', v: 1, d: 'A desk of your own in a calm shared space, whenever you need it.' },
  { id: 'meeting', n: 'Enclosed meeting room', cap: 10, ic: 'door-closed', v: 2, d: 'A fully enclosed, private space for meetings, interviews and focused team sessions.' },
];

export const HUB_PRICES: Record<string, Record<string, number>> = {
  training: { h: 10000, d: 50000, m: 700000, y: 7500000 },
  flexi: { d: 3500, m: 40000, y: 420000 },
  meeting: { h: 5000, d: 25000, m: 350000, y: 3800000 },
};

export const HUB_MAXGUESTS: Record<string, number> = {
  training: 28,
  flexi: 12,
  meeting: 3,
};

export const CAREERS = [
  { id: 'r1', t: 'Programme Instructor: Frontend and Full-Stack', dept: 'Teaching', type: 'Full-time', loc: 'Awka, in person and hybrid', sum: 'Teach project-based web development and mentor learners from first lesson to capstone.' },
  { id: 'r2', t: 'Programme Instructor: Cloud, Security and Networking', dept: 'Teaching', type: 'Full-time', loc: 'Awka, in person and hybrid', sum: 'Guide learners through AWS, DevOps, cybersecurity and networking labs.' },
  { id: 'r3', t: 'Creative and Digital Marketing Instructor', dept: 'Teaching', type: 'Part-time', loc: 'Awka, in person and hybrid', sum: 'Teach design, video, social media and digital marketing through real campaigns.' },
  { id: 'r4', t: 'Admissions and Student Support Officer', dept: 'Operations', type: 'Full-time', loc: 'Awka', sum: 'Be the first point of contact for applicants and support learners throughout their journey.' },
  { id: 'r5', t: 'Hub Community Manager', dept: 'Hub', type: 'Full-time', loc: 'Awka', sum: 'Run the day-to-day experience of the TFN Hub and look after its members.' },
  { id: 'r6', t: 'Content and Social Media Executive', dept: 'Marketing', type: 'Full-time', loc: 'Awka or hybrid', sum: 'Tell the TFN Academy story across social media, the blog and video.' },
  { id: 'r7', t: 'Industry Mentor', dept: 'Community', type: 'Volunteer', loc: 'Hybrid', sum: 'Share your experience with learners through talks, reviews and career guidance.' },
];

export const SCHOLS = [
  { id: 'merit', n: 'Merit Excellence Award', pct: 100, ic: 'award', d: 'For outstanding academic performers with a demonstrated passion for technology. Open to all Nigerians aged 18–30.' },
  { id: 'community', n: 'Community Builder Grant', pct: 50, ic: 'users', d: 'For candidates who show community leadership and a commitment to giving back to their local tech ecosystem after graduation.' },
  { id: 'women', n: 'Women in Tech Scholarship', pct: 60, ic: 'sparkles', d: 'For women entering the technology industry, especially from underrepresented states across Nigeria.' },
  { id: 'talent', n: 'Talent Discovery Bursary', pct: 40, ic: 'zap', d: 'For candidates who show exceptional raw talent in our aptitude assessment but face financial constraints to enrol.' },
  { id: 'young', n: 'Young Innovators Bursary', pct: 50, ic: 'smile', d: 'For children and teenagers with curiosity and creativity who want to join our holiday programmes but need financial support.' },
  { id: 'inclusion', n: 'Access & Inclusion Grant', pct: 50, ic: 'heart', d: 'For learners living with a disability who need support to access training, so that talent is never held back by circumstance.' },
  { id: 'switcher', n: 'Career Switcher Grant', pct: 30, ic: 'compass', d: 'For working adults moving into tech, creative or business roles who want a structured path to a new career.' },
];

export const PROMOS: Record<string, { pct?: number; flat?: number; label: string }> = {
  TFN10: { pct: 10, label: '10% off your course fee' },
  EARLYBIRD: { pct: 15, label: '15% early-bird discount' },
  WELCOME5000: { flat: 5000, label: 'NGN 5,000 off your course fee' },
};

export const INITIAL_SCHOL_TEST = {
  pass: 70,
  minutes: 45,
  questions: [
    { q: 'A client wants a task done by Friday but gives no budget. What do you do first?', options: ['Ask clarifying questions about scope and budget before starting', 'Start immediately and hope for the best', 'Refuse the task', 'Wait for them to follow up'], correct: 0 },
    { q: 'You notice a mistake in work you already submitted. What is the best next step?', options: ['Flag it to whoever is affected as soon as you notice', 'Hope nobody notices', 'Fix it silently without telling anyone', 'Wait until asked'], correct: 0 },
    { q: 'Which shows the strongest sign of initiative?', options: ['Identifying a problem and proposing a solution before being asked', 'Waiting for detailed instructions on everything', 'Only doing the minimum required', 'Avoiding new tasks'], correct: 0 },
    { q: 'If you do not understand part of a lesson, the best first step is to', options: ['Note the specific part you are stuck on and ask for help', 'Skip it and hope it does not matter', 'Give up on the module', "Copy someone else's answer"], correct: 0 },
    { q: 'A good way to show you can learn independently is to', options: ['Research and try a few approaches before asking for help', 'Only ever follow step-by-step videos', 'Avoid anything unfamiliar', 'Memorise answers without understanding them'], correct: 0 },
    { q: 'Which best describes a growth mindset?', options: ['Believing ability improves with effort and practice', 'Believing skill is fixed at birth', 'Avoiding challenges that might expose weakness', 'Blaming tools when something goes wrong'], correct: 0 },
  ],
};

export const QBANK: Record<string, [string, string[], number][]> = {
  software: [
    ['Which HTML element is used for the main navigation links?', ['<nav>', '<div>', '<section>', '<aside>'], 0],
    ['What does CSS Flexbox mainly help with?', ['Laying out items in one dimension', 'Storing data', 'Running servers', 'Compressing images'], 0],
    ['Which keyword declares a block-scoped variable in JavaScript?', ['let', 'var', 'int', 'dim'], 0],
    ['What does the DOM represent?', ['The page as a tree of objects', 'A database schema', 'A server process', 'A CSS file'], 0],
    ['Which method converts a JSON string to an object?', ['JSON.parse()', 'JSON.stringify()', 'JSON.object()', 'Object.json()'], 0],
    ['What does HTTP status 404 mean?', ['Not found', 'Success', 'Server error', 'Unauthorised'], 0],
  ],
  creative: [
    ['What does SEO stand for?', ['Search engine optimisation', 'Social engagement output', 'Site editing order', 'Sales email outreach'], 0],
    ['Which metric shows the share of visitors who leave after one page?', ['Bounce rate', 'Click rate', 'Open rate', 'Reach'], 0],
    ['A call to action is best placed...', ['Where the reader can act on it', 'Hidden in the footer', 'Only in the headline', 'Nowhere'], 0],
    ['What is a target audience persona?', ['A profile of an ideal customer', 'A paid ad format', 'A logo style', 'A website theme'], 0],
    ['Which channel is best for B2B professional networking?', ['LinkedIn', 'Snapchat', 'Pinterest', 'Twitch'], 0],
    ['What is A/B testing?', ['Comparing two versions to see which performs better', 'Testing two logos on paper', 'Auditing two budgets', 'A type of ad network'], 0],
  ],
  general: [
    ['Which practice best keeps a project on schedule?', ['Regular check-ins against milestones', 'Skipping planning', 'Avoiding feedback', 'Working without deadlines'], 0],
    ['What is the best first step when you are stuck?', ['Break the problem into smaller parts', 'Give up', 'Start over without notes', 'Wait for someone else'], 0],
    ['What does a portfolio show?', ['Proof of what you can do', 'Only your grades', 'Your age', 'Your address'], 0],
    ['Why give feedback to peers?', ['It helps everyone improve', 'It wastes time', 'It is optional and unhelpful', 'It slows the class'], 0],
  ],
};

export const RT: Record<string, [string, string]> = {
  application: ['Application', 'graduation-cap'],
  scholarship: ['Scholarship', 'award'],
  consultation: ['Hiring', 'user-check'],
  proposal: ['Corporate', 'building-2'],
  contact: ['Message', 'mail'],
  career: ['Career', 'briefcase'],
  hub: ['Hub booking', 'door-closed'],
  kids: ['Kids & Teens', 'smile'],
};

export const AREAS = ['Programmes', 'Cohorts', 'Admissions', 'Finance', 'Certificates', 'Hub', 'Website', 'Classrooms'];

export const CURRENCIES = [
  { v: 'NGN', l: 'NGN — Nigerian naira' },
  { v: 'GHS', l: 'GHS — Ghanaian cedi' },
  { v: 'KES', l: 'KES — Kenyan shilling' },
  { v: 'ZAR', l: 'ZAR — South African rand' },
  { v: 'USD', l: 'USD — US dollar' },
];

export const TIMEZONES = [
  { v: 'Africa/Lagos', l: 'West Africa Time (UTC+1) — Lagos, Abuja' },
  { v: 'Africa/Accra', l: 'Greenwich Mean Time (UTC+0) — Accra' },
  { v: 'Africa/Nairobi', l: 'East Africa Time (UTC+3) — Nairobi' },
  { v: 'Africa/Johannesburg', l: 'South Africa Time (UTC+2) — Johannesburg' },
];

export interface DemoUser {
  role: PortalRole;
  id: string;
  name: string;
  title: string;
  group: string;
  email: string;
}

export const DEMO_USERS: DemoUser[] = [
  { role: 'admin', id: 'u1', name: 'Tochukwu Anyanwu', title: 'Platform manager', group: 'Admin portal', email: 'tochukwu@tfnacademy.ng' },
  { role: 'fac', id: 'f1', name: 'Emeka Nwosu', title: 'Facilitator · Frontend cohort', group: 'Facilitator workspace', email: 'emeka@tfnacademy.ng' },
  { role: 'fac', id: 'f2', name: 'Ifeoma Chukwu', title: 'Facilitator · Marketing cohort', group: 'Facilitator workspace', email: 'ifeoma@tfnacademy.ng' },
  { role: 'fac', id: 'f3', name: 'Chidi Obi', title: 'Facilitator · Cyber and Data', group: 'Facilitator workspace', email: 'chidi@tfnacademy.ng' },
  { role: 'stu', id: 's1', name: 'Ada Okafor', title: 'Student · active in two programmes', group: 'Student portal', email: 'ada.okafor@mail.com' },
  { role: 'stu', id: 's2', name: 'Chinedu Eze', title: 'Student · paid, awaiting a cohort', group: 'Student portal', email: 'chinedu.eze@mail.com' },
  { role: 'stu', id: 's3', name: 'Ngozi Nwafor', title: 'Student · applicant, payment pending', group: 'Student portal', email: 'ngozi.nwafor@mail.com' },
];

