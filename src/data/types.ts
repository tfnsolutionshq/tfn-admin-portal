export type PortalRole = 'admin' | 'fac' | 'stu';

export interface Category {
  id: string;
  name: string;
  ic: string;
}

export interface TrackModule {
  n: string;
  t?: string;
}

export interface TrackLevel {
  kind: string;
  pre?: string;
  expect?: string;
  mods: TrackModule[];
  projs?: { k: string; t: string }[];
}

export interface Track {
  slug: string;
  name: string;
  short: string;
  ic: string;
  cat: string;
  line: string;
  tags: string[];
  tools: string;
  certs: string[];
  fq?: Record<string, string>;
  projs?: string[];
  levels: TrackLevel[];
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  email: string;
  status: 'Active' | 'Deactivated';
}

export interface Facilitator {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'Active' | 'Deactivated';
  skills: string[];
}

export interface Programme {
  id: string;
  name: string;
  full: string;
  cat: string;
  line: string;
  tags: string[];
  certs: string[];
  tools: string;
  status: 'Published' | 'In review' | 'Draft';
  version: number;
  kids: boolean;
  levels: number;
  modules: string[];
  feeOverride?: number | null;
  priceEnabled?: boolean;
  useCustomFee?: boolean;
  featured?: boolean;
  syllabusFile?: string | null;
}

export interface CohortFac {
  id: string;
  role: string;
}

export interface Cohort {
  id: string;
  prog: string;
  name: string;
  mode: 'In person' | 'Hybrid' | 'Online';
  start: Date;
  end: Date;
  cap: number;
  status: 'Running' | 'Open' | 'Draft' | 'Closed';
  facs: CohortFac[];
  days: number[];
  hour: number;
  dur: number;
  venue: string;
  wa: string;
  seed: number;
  stage: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: 'Female' | 'Male';
  state: string;
  joined: Date;
  status: 'Active' | 'Applicant' | 'Completed' | 'Deactivated';
  points: number;
  streak: number;
  badges: string[];
  leaderboard: boolean;
  talentOptIn: boolean;
  needsPassword: boolean;
  notifPrefs?: { email: boolean; whatsapp: boolean; reminders: boolean };
}

export interface Enrolment {
  id: string;
  sid: string;
  prog: string;
  cohort: string | null;
  status: 'Active' | 'Paid' | 'Awaiting payment' | 'Completed' | 'Withdrawn' | 'Deferred';
  progress: number;
  avg: number;
  last: Date;
  paid: boolean;
  recommended?: boolean;
  eligible?: boolean;
  hold?: Date;
  preferredCohort?: string;
}

export interface Session {
  id: string;
  cohort: string;
  title: string;
  start: Date;
  end: Date;
  mode: 'Online' | 'In person';
  where: string;
  past: boolean;
}

export interface ContentItem {
  id: string;
  type: 'video' | 'doc' | 'assignment' | 'quiz' | 'live';
  title: string;
  mins?: number;
  max?: number;
  ref?: string;
  file?: string | null;
  url?: string;
}

export interface ContentModule {
  id: string;
  title: string;
  week: number;
  due: Date;
  published: boolean;
  items: ContentItem[];
}

export interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
}

export interface Quiz {
  id: string;
  cohort: string;
  title: string;
  minutes: number;
  pass: number;
  questions: QuizQuestion[];
  published: boolean;
}

export interface Submission {
  id: string;
  item: string;
  cohort: string;
  sid: string;
  at: Date;
  text: string;
  link?: string;
  file?: string | null;
  status: 'Submitted' | 'Graded';
  score: number | null;
  feedback: string;
  max: number;
}

export interface QuizAttempt {
  id: string;
  qz: string;
  sid: string;
  cohort: string;
  score: number;
  total: number;
  at: Date;
  answers?: Record<number, number>;
}

export interface PostReply {
  author: string;
  text: string;
  at: Date;
}

export interface ClassroomPost {
  id: string;
  cohort: string;
  author: { t: PortalRole; id: string; name: string };
  kind: 'announcement' | 'discussion' | 'question';
  text: string;
  at: Date;
  pinned: boolean;
  replies: PostReply[];
  likes: number;
  attachment?: string | null;
}

export interface InboxNote {
  author: string;
  text: string;
  at: Date;
}

export interface InboxRequest {
  id: string;
  type: 'application' | 'scholarship' | 'consultation' | 'proposal' | 'contact' | 'career' | 'hub' | 'kids';
  title: string;
  from: { name: string; email: string };
  summary: string;
  status: 'New' | 'In progress' | 'Resolved' | 'Declined';
  owner: string | null;
  at: Date;
  notes: InboxNote[];
  urgent?: boolean;
  scheme?: string;
  phone?: string;
  details?: Record<string, string | number | undefined>;
}

export interface Payment {
  id: string;
  sid: string;
  prog: string;
  amount: number;
  discount: number;
  code: string;
  method: 'Online' | 'Bank transfer' | 'Cash';
  status: 'Confirmed' | 'Awaiting confirmation' | 'Failed';
  at: Date;
  ref: string;
}

export interface DiscountCode {
  code: string;
  label: string;
  pct: number;
  flat: number;
  uses: number;
  limit: number | null;
  expires: Date | null;
  status: 'Active' | 'Disabled';
  type: 'campaign' | 'scholarship';
  scholarship: string | null;
  owner: string | null;
}

export interface ScholarshipAward {
  id: string;
  applicant: string;
  email: string;
  scheme: string;
  prog: string;
  status: 'Awaiting test' | 'Test passed' | 'Awarded' | 'Declined';
  score: number | null;
  code: string | null;
}

export interface Certificate {
  no: string;
  sid: string;
  prog: string;
  issued: Date;
  status: 'Issued' | 'Revoked';
}

export interface HubSpace {
  id: string;
  name: string;
  cap: number;
  maxGuests: number;
  rates: Record<string, number>;
  status: 'Available' | 'Maintenance';
}

export interface HubBooking {
  id: string;
  space: string;
  client: string;
  plan: string;
  start: Date;
  end: Date;
  guests: number;
  status: 'Requested' | 'Confirmed' | 'Paid' | 'Checked in' | 'Completed' | 'Cancelled';
  amount: number;
  email: string;
  phone: string;
}

export interface CmsItem {
  id: string;
  title: string;
  cat: string;
  excerpt: string;
  status: 'Published' | 'Draft';
  consent?: boolean;
  photo?: string | null;
  videoFile?: string | null;
}

export interface CmsCollection {
  label: string;
  ic: string;
  items: CmsItem[];
  fields: [string, string, 'text' | 'textarea' | 'select', string[]?][];
  cols: string[];
}

export interface ActivityItem {
  id: string;
  actor: string;
  text: string;
  ic: string;
  kind: string;
  at: Date;
}

export interface NotificationItem {
  t: string;
  ic: string;
  at: Date;
}

export interface RolePerm {
  r: number;
  w: number;
  d: number;
}

export interface PlatformDB {
  cats: Category[];
  staff: StaffMember[];
  facs: Facilitator[];
  progs: Programme[];
  cohorts: Cohort[];
  students: Student[];
  enrols: Enrolment[];
  sessions: Session[];
  att: Record<string, Record<string, boolean>>;
  content: Record<string, ContentModule[]>;
  quizzes: Record<string, Quiz>;
  subs: Submission[];
  attempts: QuizAttempt[];
  done: Record<string, string[]>;
  posts: ClassroomPost[];
  requests: InboxRequest[];
  payments: Payment[];
  discounts: DiscountCode[];
  awards: ScholarshipAward[];
  certs: Certificate[];
  spaces: HubSpace[];
  bookings: HubBooking[];
  cms: Record<string, CmsCollection>;
  activity: ActivityItem[];
  notifs: Record<PortalRole, NotificationItem[]>;
  rules: { completion: number; attendance: number; pass: number; capstone: boolean };
  flags: { hub: boolean; corporate: boolean; kids: boolean; talent: boolean; careers: boolean };
  templates: [string, [number, number, number]][];
  templateBodies: Record<string, string>;
  integrations: [string, string, boolean][];
  academy: { name: string; domain: string; currency: string; timezone: string; logo: string | null };
  roles: Record<string, RolePerm[]>;
}

