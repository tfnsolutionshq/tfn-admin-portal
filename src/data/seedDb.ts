import {
  BLOG,
  CAREERS,
  CATS,
  COURSE_FEE,
  HUB_MAXGUESTS,
  HUB_PRICES,
  HUB_SPACES,
  KIDS,
  PROMOS,
  QBANK,
  STORIES,
  TALENT,
} from './constants';
import { TRACKS } from './tracks';
import type {
  ActivityItem,
  Certificate,
  ClassroomPost,
  Cohort,
  ContentModule,
  Enrolment,
  Facilitator,
  HubBooking,
  InboxRequest,
  Payment,
  PlatformDB,
  Programme,
  Quiz,
  QuizAttempt,
  RolePerm,
  Session,
  StaffMember,
  Student,
  Submission,
} from './types';
import { uid } from '@/shared/utils/format';

export function createSeedDB(): PlatformDB {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];
  const int = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

  const NOW = new Date();
  const dayAt = (n: number, h = 9, m = 0) => {
    const d = new Date(NOW);
    d.setDate(d.getDate() + n);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const minsFromNow = (n: number) => new Date(NOW.getTime() + n * 60000);

  const cats = [...CATS, { id: 'kids', name: 'Kids & Teens', ic: 'smile' }];

  const staff: StaffMember[] = [
    { id: 'u1', name: 'Tochukwu Anyanwu', role: 'Platform manager', email: 'tochukwu@tfnacademy.ng', status: 'Active' },
    { id: 'u2', name: 'Ijeoma Okoye', role: 'Admissions officer', email: 'ijeoma@tfnacademy.ng', status: 'Active' },
    { id: 'u3', name: 'Bayo Alabi', role: 'Finance officer', email: 'bayo@tfnacademy.ng', status: 'Active' },
    { id: 'u4', name: 'Nkem Dike', role: 'Content editor', email: 'nkem@tfnacademy.ng', status: 'Active' },
    { id: 'u5', name: 'Sule Garba', role: 'Hub manager', email: 'sule@tfnacademy.ng', status: 'Active' },
    { id: 'u6', name: 'Rita Ezeh', role: 'Support agent', email: 'rita@tfnacademy.ng', status: 'Active' },
  ];

  const facs: Facilitator[] = [
    { id: 'f1', name: 'Emeka Nwosu', email: 'emeka@tfnacademy.ng', phone: '0803 411 2200', status: 'Active', skills: ['Frontend', 'Backend', 'Full-Stack'] },
    { id: 'f2', name: 'Ifeoma Chukwu', email: 'ifeoma@tfnacademy.ng', phone: '0805 902 7711', status: 'Active', skills: ['Digital Marketing', 'Graphics Design'] },
    { id: 'f3', name: 'Chidi Obi', email: 'chidi@tfnacademy.ng', phone: '0810 224 9087', status: 'Active', skills: ['Cybersecurity', 'Data Analytics'] },
    { id: 'f4', name: 'Amaka Okeke', email: 'amaka@tfnacademy.ng', phone: '0902 117 3345', status: 'Deactivated', skills: ['Project Management'] },
  ];

  const progs: Programme[] = TRACKS.map((t) => ({
    id: t.slug,
    name: t.short,
    full: t.name,
    cat: t.cat,
    line: t.line,
    tags: [...t.tags],
    certs: [...t.certs],
    tools: t.tools,
    status: 'Published',
    version: 1,
    kids: false,
    levels: t.levels.length,
    modules: t.levels[0].mods.map((m) => m.n),
  }));

  KIDS.forEach((k, i) =>
    progs.push({
      id: `kid-${i}`,
      name: k.t,
      full: k.t,
      cat: 'kids',
      line: k.d,
      tags: [...k.tags],
      certs: [],
      tools: 'Tablet or laptop',
      status: i < 3 ? 'Published' : 'Draft',
      version: 1,
      kids: true,
      levels: 1,
      modules: ['Getting started', 'Build your first project', 'Share and present'],
    })
  );

  const itProg = progs.find((p) => p.id === 'itsupport');
  if (itProg) itProg.status = 'In review';
  const vaProg = progs.find((p) => p.id === 'va');
  if (vaProg) vaProg.status = 'Draft';

  const P = (id: string) => progs.find((p) => p.id === id)!;

  const cohorts: Cohort[] = [
    { id: 'c1', prog: 'frontend', name: 'Frontend Cohort A', mode: 'In person', start: dayAt(-28), end: dayAt(56), cap: 25, status: 'Running', facs: [{ id: 'f1', role: 'Lead' }], days: [1, 3, 5], hour: 10, dur: 2.5, venue: 'TFN Hub, Awka', wa: 'https://chat.whatsapp.com/frontendA', seed: 21, stage: 3 },
    { id: 'c2', prog: 'marketing', name: 'Digital Marketing Cohort A', mode: 'Hybrid', start: dayAt(-14), end: dayAt(70), cap: 24, status: 'Running', facs: [{ id: 'f2', role: 'Lead' }], days: [2, 4], hour: 14, dur: 2, venue: 'TFN Hub, Awka', wa: 'https://chat.whatsapp.com/marketingA', seed: 17, stage: 1 },
    { id: 'c3', prog: 'cyber', name: 'Cybersecurity Cohort A', mode: 'In person', start: dayAt(-42), end: dayAt(42), cap: 20, status: 'Running', facs: [{ id: 'f3', role: 'Lead' }], days: [2, 4], hour: 10, dur: 2.5, venue: 'TFN Hub, Awka', wa: 'https://chat.whatsapp.com/cyberA', seed: 19, stage: 5 },
    { id: 'c4', prog: 'data', name: 'Data Analytics Cohort B', mode: 'Hybrid', start: dayAt(10), end: dayAt(94), cap: 24, status: 'Open', facs: [{ id: 'f3', role: 'Lead' }], days: [1, 3], hour: 14, dur: 2.5, venue: 'TFN Hub, Awka', wa: 'https://chat.whatsapp.com/dataB', seed: 9, stage: 0 },
    { id: 'c5', prog: 'graphics', name: 'Graphics Design Cohort A', mode: 'Hybrid', start: dayAt(21), end: dayAt(105), cap: 20, status: 'Open', facs: [{ id: 'f2', role: 'Lead' }], days: [1, 3, 5], hour: 10, dur: 2, venue: 'TFN Hub, Awka', wa: 'https://chat.whatsapp.com/graphicsA', seed: 3, stage: 0 },
    { id: 'c6', prog: 'kid-0', name: 'Young Coders Holiday Cohort', mode: 'In person', start: dayAt(60), end: dayAt(81), cap: 20, status: 'Draft', facs: [], days: [1, 2, 3, 4, 5], hour: 10, dur: 3, venue: 'TFN Hub, Awka', wa: '', seed: 0, stage: 0 },
  ];
  const C = (id: string) => cohorts.find((c) => c.id === id)!;

  const FIRST = ['Ada', 'Chinedu', 'Ngozi', 'Emeka', 'Ifeoma', 'Tunde', 'Zainab', 'Chidi', 'Amaka', 'Seun', 'Blessing', 'Kelechi', 'Obinna', 'Chiamaka', 'Uche', 'Nneka', 'Tobi', 'Halima', 'Sola', 'Ikenna', 'Yetunde', 'Femi', 'Adaeze', 'Kingsley', 'Ruth', 'Samuel', 'Funke', 'Victor', 'Precious', 'Daniel', 'Esther', 'Michael', 'Joy', 'Ugo', 'Bola', 'Maryam', 'Ayo', 'Cynthia', 'Peter', 'Linda', 'Tosin', 'Ebuka', 'Nkechi', 'Dara'];
  const LAST = ['Okafor', 'Eze', 'Nwafor', 'Nwosu', 'Chukwu', 'Adeyemi', 'Bello', 'Obi', 'Okeke', 'Ajayi', 'Ekpo', 'Onuoha', 'Nwankwo', 'Udeh', 'Anyanwu', 'Ogbu', 'Abubakar', 'Balogun', 'Okonkwo', 'Igwe', 'Afolabi', 'Mbah', 'Uzor', 'Ibe'];

  const students: Student[] = [];
  const enrols: Enrolment[] = [];
  const used = new Set<string>();

  function mkStudent(id: string, name: string, status: Student['status'], extra: Partial<Student> = {}): Student {
    const [f, l] = name.split(' ');
    const s: Student = {
      id,
      name,
      email: `${f}.${l}@mail.com`.toLowerCase(),
      phone: `0${pick(['803', '805', '810', '816', '902', '913'])} ${int(100, 999)} ${int(1000, 9999)}`,
      gender: pick(['Female', 'Male']),
      state: pick(['Anambra', 'Anambra', 'Enugu', 'Lagos', 'Imo', 'Abuja (FCT)']),
      joined: dayAt(-int(20, 90)),
      status,
      points: int(80, 640),
      streak: int(0, 18),
      badges: [],
      leaderboard: true,
      talentOptIn: false,
      needsPassword: false,
      ...extra,
    };
    students.push(s);
    return s;
  }

  function mkEnrol(sid: string, prog: string, cohort: string | null, status: Enrolment['status'], progress: number, extra: Partial<Enrolment> = {}): Enrolment {
    const e: Enrolment = {
      id: uid('e'),
      sid,
      prog,
      cohort,
      status,
      progress,
      avg: progress ? int(58, 94) : 0,
      last: dayAt(-int(0, 6), int(8, 20)),
      paid: status !== 'Awaiting payment',
      recommended: false,
      ...extra,
    };
    enrols.push(e);
    return e;
  }

  mkStudent('s1', 'Ada Okafor', 'Active', { gender: 'Female', state: 'Anambra', points: 742, streak: 9, badges: ['Early bird', '7-day streak', 'Quiz ace'], talentOptIn: true, email: 'ada.okafor@mail.com', phone: '0803 118 4421' });
  mkStudent('s2', 'Chinedu Eze', 'Active', { gender: 'Male', state: 'Enugu', points: 0, streak: 0, needsPassword: true, email: 'chinedu.eze@mail.com', phone: '0805 662 9014' });
  mkStudent('s3', 'Ngozi Nwafor', 'Applicant', { gender: 'Female', state: 'Lagos', points: 0, streak: 0, email: 'ngozi.nwafor@mail.com', phone: '0816 773 2250' });
  ['Ada Okafor', 'Chinedu Eze', 'Ngozi Nwafor'].forEach((n) => used.add(n));

  function freshName(): string {
    let n: string;
    do {
      n = `${pick(FIRST)} ${pick(LAST)}`;
    } while (used.has(n));
    used.add(n);
    return n;
  }

  let sn = 4;
  cohorts.forEach((c, cIdx) => {
    const want = c.id === 'c1' ? c.seed - 1 : c.seed;
    for (let i = 0; i < want; i++) {
      const s = mkStudent(`s${sn++}`, freshName(), 'Active');
      const base = [58, 38, 72, 4, 2, 0][cIdx] ?? 30;
      mkEnrol(s.id, c.prog, c.id, 'Active', c.stage === 0 ? 0 : Math.min(98, Math.max(5, base + int(-22, 22))));
    }
  });

  mkEnrol('s1', 'frontend', 'c1', 'Active', 0, { avg: 84 });
  mkEnrol('s1', 'marketing', 'c2', 'Active', 0, { avg: 78 });
  mkEnrol('s2', 'data', null, 'Paid', 0, { paid: true });

  const queue: [string, string][] = [
    ['Tosin Bello', 'cloud'],
    ['Halima Abubakar', 'marketing'],
    ['Victor Igwe', 'graphics'],
  ];
  queue.forEach(([n, p]) => {
    used.add(n);
    const s = mkStudent(`s${sn++}`, n, 'Active');
    mkEnrol(s.id, p, null, 'Paid', 0);
  });

  mkEnrol('s3', 'graphics', null, 'Awaiting payment', 0, { paid: false, hold: minsFromNow(24) });
  ([
    ['Dara Okonkwo', 'data'],
    ['Ebuka Uzor', 'cyber'],
  ] as [string, string][]).forEach(([n, p]) => {
    used.add(n);
    const s = mkStudent(`s${sn++}`, n, 'Applicant');
    mkEnrol(s.id, p, null, 'Awaiting payment', 0, { paid: false, hold: minsFromNow(int(8, 28)) });
  });

  ['Seun Ajayi', 'Zainab Bello', 'Tunde Adeyemi'].forEach((n, i) => {
    used.add(n);
    const s = mkStudent(`s${sn++}`, n, 'Completed', { talentOptIn: true });
    mkEnrol(s.id, ['frontend', 'marketing', 'cloud'][i], null, 'Completed', 100, { avg: 88 + i });
  });
  ['Kelechi Onuoha', 'Amaka Udeh'].forEach((n, i) => {
    used.add(n);
    const s = mkStudent(`s${sn++}`, n, 'Completed');
    mkEnrol(s.id, ['graphics', 'data'][i], null, 'Completed', 100, { avg: 91 - i * 4, eligible: true });
  });

  used.add('Peter Ibe');
  mkStudent(`s${sn++}`, 'Peter Ibe', 'Deactivated');
  students.forEach((s) => {
    if (s.status === 'Deactivated') mkEnrol(s.id, 'frontend', null, 'Withdrawn', 20);
  });

  students.forEach((s, i) => {
    if (!s.badges.length) {
      s.badges = i % 5 === 0 ? ['Early bird'] : i % 7 === 0 ? ['Quiz ace', '7-day streak'] : [];
    }
  });

  const sessions: Session[] = [];
  const att: Record<string, Record<string, boolean>> = {};
  function topicFor(c: Cohort, i: number): string {
    const p = P(c.prog);
    return p.modules[Math.min(i, p.modules.length - 1)] || 'Workshop';
  }
  cohorts
    .filter((c) => c.status !== 'Draft')
    .forEach((c) => {
      const days: number[] = [];
      for (let n = -30; n <= 30; n++) {
        const d = dayAt(n);
        if (c.days.includes(d.getDay()) && d >= new Date(c.start.getTime() - 86400000) && d <= c.end) {
          days.push(n);
        }
      }
      days.forEach((n, k) => {
        const st = dayAt(n, c.hour, 0);
        const en = new Date(st.getTime() + c.dur * 3600000);
        const online = c.mode === 'Hybrid' ? k % 2 === 1 : false;
        sessions.push({
          id: `${c.id}-s${k}`,
          cohort: c.id,
          title: `Session ${k + 1}: ${topicFor(c, Math.floor(k / 2))}`,
          start: st,
          end: en,
          mode: online ? 'Online' : 'In person',
          where: online ? `https://meet.google.com/tfn-${c.id}-${k}` : c.venue,
          past: en < NOW,
        });
      });
    });

  sessions
    .filter((s) => s.past)
    .forEach((s) => {
      att[s.id] = {};
      enrols
        .filter((e) => e.cohort === s.cohort && e.status === 'Active')
        .forEach((e) => {
          att[s.id][e.sid] = rnd() < (e.sid === 's1' ? 0.95 : 0.84);
        });
    });

  const content: Record<string, ContentModule[]> = {};
  const quizzes: Record<string, Quiz> = {};
  const subs: Submission[] = [];
  const attempts: QuizAttempt[] = [];
  const done: Record<string, string[]> = {};

  function qsFor(c: Cohort, n: number, k: number) {
    const p = P(c.prog);
    const bankKey = p.cat === 'software' || p.cat === 'infra' || p.cat === 'data' ? 'software' : p.cat === 'creative' ? 'creative' : 'general';
    const bank = QBANK[bankKey];
    return Array.from({ length: n }, (_, i) => {
      const q = bank[(i + k) % bank.length];
      return { q: q[0], options: [...q[1]], correct: q[2] };
    });
  }

  cohorts
    .filter((c) => c.status !== 'Draft')
    .forEach((c) => {
      const p = P(c.prog);
      const mods = p.modules.slice(0, 8);
      content[c.id] = mods.map((title, i) => {
        const m: ContentModule = {
          id: `${c.id}-m${i}`,
          title,
          week: i + 1,
          due: new Date(c.start.getTime() + (i + 1) * 7 * 86400000 - 86400000),
          published: true,
          items: [],
        };
        m.items.push({ id: `${m.id}-v`, type: 'video', title: `Lesson ${i + 1}.1: ${title}`, mins: int(12, 28) });
        m.items.push({ id: `${m.id}-d`, type: 'doc', title: 'Slides and reading pack' });
        if (i % 2 === 0) {
          m.items.push({ id: `${m.id}-a`, type: 'assignment', title: `Assignment ${i + 1}: ${title}`, max: 100 });
        } else {
          const qid = `${m.id}-q`;
          m.items.push({ id: qid, type: 'quiz', title: `Quiz ${i + 1}: ${title}`, ref: qid });
          quizzes[qid] = { id: qid, cohort: c.id, title: `Quiz ${i + 1}: ${title}`, minutes: 10, pass: 60, questions: qsFor(c, 4, i), published: true };
        }
        return m;
      });
    });

  const curModLocal = (c: Cohort) => Math.min((content[c.id] || []).length - 1, Math.max(0, Math.floor(Math.round((NOW.getTime() - c.start.getTime()) / 86400000) / 7)));
  function seedDone(sid: string, cid: string, upTo: number, partial: number) {
    const mods = content[cid] || [];
    const arr: string[] = [];
    mods.forEach((m, i) => {
      if (i < upTo) m.items.forEach((it) => arr.push(it.id));
      else if (i === upTo) m.items.slice(0, partial).forEach((it) => arr.push(it.id));
    });
    done[`${sid}|${cid}`] = arr;
  }
  seedDone('s1', 'c1', curModLocal(C('c1')), 2);
  seedDone('s1', 'c2', curModLocal(C('c2')), 1);

  const itemsOfLocal = (cid: string) => (content[cid] || []).filter((m) => m.published).flatMap((m) => m.items.map((it) => ({ ...it, mod: m })));
  const progressOfLocal = (sid: string, cid: string) => {
    const items = itemsOfLocal(cid).filter((it) => it.mod.week <= curModLocal(C(cid)) + 1);
    if (!items.length) return 0;
    const d = new Set(done[`${sid}|${cid}`] || []);
    return Math.round((items.filter((it) => d.has(it.id)).length / items.length) * 100);
  };
  ['c1', 'c2'].forEach((cid) => {
    const e = enrols.find((x) => x.sid === 's1' && x.cohort === cid);
    if (e) e.progress = progressOfLocal('s1', cid);
  });

  (content.c1 || []).forEach((m, i) =>
    m.items
      .filter((it) => it.type === 'assignment')
      .forEach((it) => {
        const list = enrols.filter((e) => e.cohort === 'c1' && e.status === 'Active').slice(0, 14);
        list.forEach((e, k) => {
          if (i < curModLocal(C('c1'))) {
            subs.push({ id: uid('sb'), item: it.id, cohort: 'c1', sid: e.sid, at: dayAt(-20 + i), text: 'Submitted project link and short write-up.', link: 'https://github.com/student/project', status: 'Graded', score: int(55, 96), feedback: pick(['Clean structure. Work on naming.', 'Good effort. Add more comments.', 'Strong result, nice use of layout.']), max: 100 });
          } else if (i === curModLocal(C('c1')) && (k < 6 || e.sid === 's1')) {
            subs.push({ id: uid('sb'), item: it.id, cohort: 'c1', sid: e.sid, at: dayAt(-int(0, 2), int(9, 20)), text: 'My attempt is attached. Happy to revise.', link: 'https://github.com/student/project', status: 'Submitted', score: null, feedback: '', max: 100 });
          }
        });
      })
  );
  (content.c1 || [])
    .filter((_, i) => i < curModLocal(C('c1')))
    .flatMap((m) => m.items.filter((it) => it.type === 'assignment'))
    .forEach((it) =>
      subs.push({ id: uid('sb'), item: it.id, cohort: 'c1', sid: 's1', at: dayAt(-18), text: 'Submitted my project with a short write-up.', link: 'https://codepen.io/ada/pen/layout', status: 'Graded', score: int(78, 92), feedback: 'Well structured. Keep your naming consistent.', max: 100 })
    );

  Object.values(quizzes)
    .filter((q) => q.cohort === 'c1')
    .slice(0, 1)
    .forEach((q) =>
      attempts.push({ id: uid('at'), qz: q.id, sid: 's1', cohort: 'c1', score: 3, total: q.questions.length, at: dayAt(-12) })
    );

  const posts: ClassroomPost[] = [];
  const addPost = (cohort: string, author: ClassroomPost['author'], kind: ClassroomPost['kind'], text: string, agoHrs: number, extra: Partial<ClassroomPost> = {}) =>
    posts.push({ id: uid('p'), cohort, author, kind, text, at: new Date(Date.now() - agoHrs * 3600000), pinned: false, replies: [], likes: int(0, 9), ...extra });
  addPost('c1', { t: 'fac', id: 'f1', name: 'Emeka Nwosu' }, 'announcement', 'Welcome to week 4. This week we move into JavaScript. Please finish the CSS assignment before Wednesday and bring your laptops charged.', 20, { pinned: true });
  addPost('c1', { t: 'stu', id: 's9', name: 'Chiamaka Obi' }, 'question', 'Is it okay to use Tailwind for the assignment or should we stick to plain CSS?', 14, { replies: [{ author: 'Emeka Nwosu', text: 'Plain CSS for assignment 3. Tailwind comes in week 6.', at: new Date(Date.now() - 13 * 3600000) }] });
  addPost('c1', { t: 'fac', id: 'f1', name: 'Emeka Nwosu' }, 'announcement', 'Reminder: Friday session is a live code review. Share your repo links in the thread below.', 6);
  addPost('c1', { t: 'stu', id: 's1', name: 'Ada Okafor' }, 'discussion', 'Shared my layout practice on CodePen. Feedback welcome!', 3, { likes: 7 });
  addPost('c2', { t: 'fac', id: 'f2', name: 'Ifeoma Chukwu' }, 'announcement', 'Hybrid note: Thursday is online. The meeting link is in the schedule tab. Please join five minutes early.', 30, { pinned: true });
  addPost('c2', { t: 'stu', id: 's1', name: 'Ada Okafor' }, 'question', 'For the audience persona task, can we choose a local business we know?', 10);
  addPost('c3', { t: 'fac', id: 'f3', name: 'Chidi Obi' }, 'announcement', 'Lab safety reminder: only test inside the provided virtual machines.', 40, { pinned: true });
  addPost('c4', { t: 'fac', id: 'f3', name: 'Chidi Obi' }, 'announcement', 'Welcome to Data Analytics Cohort B. Install Power BI Desktop before day one.', 8, { pinned: true });

  const requests: InboxRequest[] = [];
  const rq = (type: InboxRequest['type'], title: string, name: string, email: string, summary: string, status: InboxRequest['status'], owner: string | null, hoursAgo: number, extra: Partial<InboxRequest> = {}) =>
    requests.push({ id: uid('r'), type, title, from: { name, email }, summary, status, owner, at: new Date(Date.now() - hoursAgo * 3600000), notes: [], ...extra });
  rq('application', 'Application: Data Analytics', 'Dara Okonkwo', 'dara@mail.com', 'Applied for Data Analytics (Beginner). Prefers the Data Cohort B. Payment window open.', 'New', null, 2, { details: { fullName: 'Dara Okonkwo', email: 'dara@mail.com', phone: '0803 221 4471', gender: 'Male', state: 'Lagos', education: 'University graduate', status: 'Graduate, looking for work', programme: 'data', path: 'paid', mode: 'in-person' } });
  rq('application', 'Application: Cybersecurity', 'Ebuka Uzor', 'ebuka@mail.com', 'Applied for Cybersecurity (Advanced). Holds CompTIA Security+. Awaiting payment.', 'In progress', 'u2', 5, { details: { fullName: 'Ebuka Uzor', email: 'ebuka@mail.com', phone: '0805 662 9014', gender: 'Male', state: 'Anambra', education: 'Postgraduate', status: 'Employed', programme: 'cyber', path: 'paid', mode: 'in-person' } });
  rq('scholarship', 'Scholarship: Women in Tech (60%)', 'Adaeze Nwosu', 'adaeze@mail.com', 'Applying for Digital Marketing. Letter of motivation attached. Aptitude test not yet taken.', 'New', null, 3, { scheme: 'women', details: { fullName: 'Adaeze Nwosu', email: 'adaeze@mail.com', phone: '0812 340 5567', gender: 'Female', state: 'Imo', education: 'Some university', status: 'In school or university', programme: 'marketing', path: 'scholarship', scholarshipId: 'women', mode: 'in-person', motivation: "I want to build a career in tech marketing but cannot afford the course fee right now. I have run my church youth group's social pages for two years and want to turn that into a real skill." } });
  rq('scholarship', 'Scholarship: Merit Excellence (100%)', 'Obinna Ajayi', 'obinna@mail.com', 'CGPA 4.2. Applying for Backend Development. Two references provided.', 'In progress', 'u2', 26, { scheme: 'merit', details: { fullName: 'Obinna Ajayi', email: 'obinna@mail.com', phone: '0703 891 2210', gender: 'Male', state: 'Abuja (FCT)', education: 'University graduate', status: 'Graduate, looking for work', programme: 'backend', path: 'scholarship', scholarshipId: 'merit', mode: 'in-person', motivation: 'I graduated with a 4.2 CGPA in Computer Science and want hands-on backend experience that my degree did not cover. I am aiming for a junior backend role within a year.' } });
  rq('scholarship', 'Scholarship: Talent Discovery (40%)', 'Nneka Bello', 'nneka@mail.com', 'Aptitude test score 88%. Financial evidence uploaded.', 'In progress', 'u2', 50, { scheme: 'talent', details: { fullName: 'Nneka Bello', email: 'nneka@mail.com', phone: '0906 221 7743', gender: 'Female', state: 'Enugu', education: 'Secondary school', status: 'Running a business', programme: 'data', path: 'scholarship', scholarshipId: 'talent', mode: 'in-person', motivation: 'I run a small provisions business and taught myself Excel to track stock. I want formal data skills but cannot cover the full fee alone.' } });
  rq('scholarship', 'Scholarship: Young Innovators (50%)', 'Parent of Tobi, age 11', 'grace@mail.com', 'Parent applying for Young Coders holiday cohort. Creative sample attached.', 'New', null, 7, { scheme: 'young', details: { fullName: 'Tobi (parent: Grace Okonkwo)', email: 'grace@mail.com', phone: '0812 774 3301', gender: 'Male', state: 'Lagos', education: 'Secondary school', status: 'In school or university', programme: 'kid-0', path: 'scholarship', scholarshipId: 'young', mode: 'in-person', motivation: 'My son is 11 and has been teaching himself basic Scratch games from YouTube. He would benefit from structured, supervised holiday lessons.' } });
  rq('consultation', 'Hiring request: Frontend developer', 'Okafor Logistics Ltd', 'hr@okaforlogistics.ng', 'Looking for a React developer on a 3-month contract. Budget NGN 300,000 to 700,000.', 'New', null, 4);
  rq('consultation', 'Hiring request: Social media manager', 'FreshCart', 'people@freshcart.ng', 'Need a part-time social media manager. Interested in profile: Zainab Bello.', 'In progress', 'u2', 30);
  rq('proposal', 'Corporate training proposal', 'First Anambra Microfinance Bank', 'learning@fambank.ng', 'Cybersecurity awareness and AI productivity for 120 staff across three branches. On-site preferred.', 'New', null, 6);
  rq('proposal', 'Corporate training proposal', 'Federal Polytechnic Oko', 'ict@fpoko.edu.ng', 'Digital skills bootcamp for 40 lecturers. Online delivery requested.', 'In progress', 'u1', 72);
  rq('contact', 'Question: Fees and instalments', 'Linda Mbah', 'linda@mail.com', 'Asks if the course fee can be paid in two instalments.', 'New', null, 1, { urgent: true });
  rq('contact', 'Question: Laptop requirements', 'Femi Afolabi', 'femi@mail.com', 'Wants to know if a 4GB laptop is enough for the Frontend course.', 'Resolved', 'u6', 48);
  rq('career', 'Career application: Hub Community Manager', 'Yetunde Balogun', 'yetunde@mail.com', 'Five years in hospitality. CV attached.', 'New', null, 12);
  rq('career', 'Career application: Programme Instructor (Cloud)', 'Samuel Igwe', 'samuel@mail.com', 'AWS Solutions Architect. Four years teaching.', 'In progress', 'u1', 60);
  rq('hub', 'Hub booking: Training room', 'Anambra Startup Network', 'events@asn.ng', 'Half-day webinar training, 22 guests. Requested date next Saturday.', 'New', null, 9, { phone: '0809 213 4470', details: { space: 'training', guests: 22, plan: 'Daily', date: 'next Saturday' } });
  rq('kids', 'Kids programme interest: Creative Studio', 'Mrs. Ngozi Abara', 'ngozi.abara@mail.com', 'Interested for her two children (ages 9 and 13).', 'New', null, 15);

  const payments: Payment[] = [];
  enrols
    .filter((e) => e.paid && e.status !== 'Withdrawn')
    .forEach((e, i) => {
      const disc = i % 9 === 0 ? 15000 : i % 14 === 0 ? 5000 : 0;
      payments.push({ id: `PAY-${3000 + i}`, sid: e.sid, prog: e.prog, amount: COURSE_FEE - disc, discount: disc, code: disc === 15000 ? 'TFN10' : disc ? 'WELCOME5000' : '', method: i % 3 === 0 ? 'Bank transfer' : 'Online', status: 'Confirmed', at: dayAt(-int(1, 40), int(8, 18)), ref: `TFN-${10000 + i * 7}` });
    });
  const dara = students.find((x) => x.name === 'Dara Okonkwo');
  const ebuka = students.find((x) => x.name === 'Ebuka Uzor');
  if (dara) payments.push({ id: 'PAY-3900', sid: dara.id, prog: 'data', amount: COURSE_FEE, discount: 0, code: '', method: 'Bank transfer', status: 'Awaiting confirmation', at: dayAt(0, 9, 20), ref: 'TFN-77120' });
  if (ebuka) payments.push({ id: 'PAY-3901', sid: ebuka.id, prog: 'cyber', amount: COURSE_FEE - 22500, discount: 22500, code: 'EARLYBIRD', method: 'Bank transfer', status: 'Awaiting confirmation', at: dayAt(0, 11, 5), ref: 'TFN-77133' });
  payments.push({ id: 'PAY-3902', sid: 's7', prog: 'frontend', amount: COURSE_FEE, discount: 0, code: '', method: 'Online', status: 'Failed', at: dayAt(-2, 15, 40), ref: 'TFN-76011' });

  const discounts = Object.entries(PROMOS).map(([code, p], i) => ({
    code,
    label: p.label,
    pct: p.pct || 0,
    flat: p.flat || 0,
    uses: [42, 17, 9][i],
    limit: [null, 100, 50][i],
    expires: [null, dayAt(30), dayAt(14)][i],
    status: 'Active' as const,
    type: 'campaign' as const,
    scholarship: null,
    owner: null,
  }));

  const awards: PlatformDB['awards'] = [
    { id: 'a1', applicant: 'Obinna Ajayi', email: 'obinna@mail.com', scheme: 'merit', prog: 'backend', status: 'Test passed', score: 92, code: null },
    { id: 'a2', applicant: 'Nneka Bello', email: 'nneka@mail.com', scheme: 'talent', prog: 'data', status: 'Test passed', score: 88, code: null },
    { id: 'a3', applicant: 'Adaeze Nwosu', email: 'adaeze@mail.com', scheme: 'women', prog: 'marketing', status: 'Awaiting test', score: null, code: null },
    { id: 'a4', applicant: 'Kingsley Ibe', email: 'kingsley@mail.com', scheme: 'community', prog: 'frontend', status: 'Awarded', score: null, code: 'SCH-COMMUNITY-K2F9' },
    { id: 'a5', applicant: 'Maryam Bello', email: 'maryam@mail.com', scheme: 'women', prog: 'cyber', status: 'Awarded', score: null, code: 'SCH-WOMEN-9TQX' },
    { id: 'a6', applicant: 'Ugo Nwankwo', email: 'ugo@mail.com', scheme: 'talent', prog: 'cloud', status: 'Declined', score: 61, code: null },
  ];

  const certs: Certificate[] = [];
  students
    .filter((s) => s.status === 'Completed')
    .forEach((s, i) => {
      const e = enrols.find((x) => x.sid === s.id);
      if (!e || e.eligible) return;
      certs.push({ no: `TFN-CERT-${String(i + 1).padStart(4, '0')}`, sid: s.id, prog: e.prog, issued: dayAt(-int(3, 40)), status: 'Issued' });
    });
  certs.push({ no: 'TFN-CERT-0099', sid: 's5', prog: 'frontend', issued: dayAt(-60), status: 'Revoked' });

  const spaces = HUB_SPACES.map((s) => ({
    id: s.id,
    name: s.n,
    cap: s.cap,
    maxGuests: HUB_MAXGUESTS[s.id],
    rates: { ...HUB_PRICES[s.id] },
    status: 'Available' as const,
  }));

  const bookings: HubBooking[] = [];
  const bk = (space: string, client: string, plan: string, dayN: number, h1: number, h2: number, guests: number, status: HubBooking['status'], amount: number, email?: string, phone?: string) =>
    bookings.push({
      id: `BK-${2100 + bookings.length}`,
      space,
      client,
      plan,
      start: dayAt(dayN, h1),
      end: dayAt(dayN, h2),
      guests,
      status,
      amount,
      email: email || `${client.toLowerCase().replace(/[^a-z]+/g, '.')}@mail.com`,
      phone: phone || `080${int(10000000, 99999999)}`,
    });
  bk('training', 'Anambra Startup Network', 'Daily', 0, 9, 17, 22, 'Checked in', 50000);
  bk('flexi', 'Chike Obi (freelancer)', 'Monthly', 0, 8, 18, 1, 'Checked in', 40000);
  bk('flexi', 'Amaka Eze', 'Daily', 0, 9, 18, 1, 'Checked in', 3500);
  bk('flexi', 'Dev Collective', 'Daily', 0, 9, 18, 4, 'Confirmed', 14000);
  bk('meeting', 'Nkiru Law Chambers', 'Hourly', 0, 11, 13, 6, 'Confirmed', 10000);
  bk('meeting', 'Verde Capital', 'Hourly', 1, 10, 12, 5, 'Paid', 10000);
  bk('training', 'Fresh Minds NGO', 'Hourly', 1, 14, 17, 25, 'Requested', 30000);
  bk('training', 'Anambra Startup Network', 'Daily', 5, 9, 17, 22, 'Requested', 50000);
  bk('flexi', 'Ifeanyi Okoro', 'Weekly block', 2, 9, 18, 2, 'Paid', 21000);
  bk('meeting', 'Pathway Consulting', 'Hourly', 3, 9, 11, 4, 'Confirmed', 10000);
  bk('training', 'GreenFarm Co-op', 'Daily', -3, 9, 17, 18, 'Completed', 50000);
  bk('flexi', 'Ruth Mbah', 'Daily', -1, 9, 18, 1, 'Cancelled', 3500);

  const cms: PlatformDB['cms'] = {
    blog: { label: 'Blog posts', ic: 'newspaper', items: BLOG.map((b, i) => ({ id: `b${i}`, title: b.t, cat: b.cat, excerpt: b.ex, status: i < 6 ? 'Published' : 'Draft' })), fields: [['title', 'Title', 'text'], ['cat', 'Category', 'select', ['Career Guides', 'Industry Insights', 'Study Tips', 'Student Life', 'Kids & Teens']], ['excerpt', 'Excerpt', 'textarea']], cols: ['title', 'cat'] },
    stories: { label: 'Student stories', ic: 'quote', items: STORIES.map((s, i) => ({ id: `st${i}`, title: s.n, cat: s.r, excerpt: s.q, status: i < 6 ? 'Published' : 'Draft' })), fields: [['title', 'Student name', 'text'], ['cat', 'Programme', 'text'], ['excerpt', 'Quote', 'textarea']], cols: ['title', 'cat'] },
    talent: { label: 'Talent profiles', ic: 'user-check', items: TALENT.map((t, i) => ({ id: `t${i}`, title: t.n, cat: t.role, excerpt: t.bio, status: i < 9 ? 'Published' : 'Draft', consent: i !== 11 })), fields: [['title', 'Name', 'text'], ['cat', 'Role', 'text'], ['excerpt', 'Short bio', 'textarea']], cols: ['title', 'cat'] },
    careers: { label: 'Careers', ic: 'briefcase', items: CAREERS.map((c, i) => ({ id: `cr${i}`, title: c.t, cat: c.dept, excerpt: c.sum, status: i < 6 ? 'Published' : 'Draft' })), fields: [['title', 'Role title', 'text'], ['cat', 'Department', 'select', ['Teaching', 'Operations', 'Hub', 'Marketing', 'Community']], ['excerpt', 'Summary', 'textarea']], cols: ['title', 'cat'] },
    faqs: {
      label: 'FAQs',
      ic: 'circle-help',
      items: [
        ['Do I need any tech experience?', 'No. Beginner stages start from basic computer skills.'],
        ['How do I apply, and what happens next?', 'Complete your details, pay the standard course fee or apply for a scholarship, then join your cohort community.'],
        ['Are classes in person or online?', 'In person and hybrid. Online and virtual learning is coming soon.'],
        ['What do I need to take part?', 'A laptop that meets the minimum specification, stable internet and a power backup.'],
        ['Will I get a certification?', 'Programmes prepare you for recognised certifications. TFN certificates can be verified online.'],
        ['Is there a minimum age?', 'No. Children and teenagers can join holiday programmes.'],
      ].map((f, i) => ({ id: `q${i}`, title: f[0], cat: 'General', excerpt: f[1], status: 'Published' })),
      fields: [['title', 'Question', 'text'], ['cat', 'Group', 'text'], ['excerpt', 'Answer', 'textarea']],
      cols: ['title', 'cat'],
    },
    videos: {
      label: 'Videos',
      ic: 'video',
      items: [
        { id: 'v0', title: 'Tour of the TFN Hub', cat: 'Home page', excerpt: 'Walk through the co-working space, training room and meeting rooms.', status: 'Draft' },
        { id: 'v1', title: 'Inside our training sessions', cat: 'Home page', excerpt: 'See learners building projects and collaborating.', status: 'Draft' },
        { id: 'v2', title: 'Student highlights', cat: 'Home page', excerpt: 'Testimonials and milestones from learners.', status: 'Draft' },
      ],
      fields: [['title', 'Title', 'text'], ['cat', 'Placement', 'text'], ['excerpt', 'Description', 'textarea']],
      cols: ['title', 'cat'],
    },
  };

  const activity: ActivityItem[] = [];
  const actSeed: [string, string, string, number, string][] = [
    ['Dara Okonkwo', 'submitted an application for Data Analytics', 'inbox', 2, 'request'],
    ['Bayo Alabi', 'confirmed payment PAY-3041 (NGN 150,000)', 'banknote', 3, 'payment'],
    ['Emeka Nwosu', 'posted an announcement in Frontend Cohort A', 'megaphone', 6, 'classroom'],
    ['Ijeoma Okoye', 'approved a Talent Discovery scholarship review', 'award', 9, 'admissions'],
    ['Sule Garba', 'confirmed hub booking BK-2104', 'door-closed', 11, 'hub'],
    ['Ifeoma Chukwu', 'scheduled an online session for Digital Marketing Cohort A', 'calendar-days', 14, 'schedule'],
    ['Nkem Dike', 'published the blog post "How certifications help beginners"', 'newspaper', 20, 'cms'],
    ['System', 'Certificate TFN-CERT-0003 issued to Tunde Adeyemi', 'badge-check', 26, 'certificate'],
    ['Ada Okafor', 'completed lesson 4.1 in Frontend Cohort A', 'check', 28, 'learning'],
    ['Tochukwu Anyanwu', 'created Data Analytics Cohort B', 'layers', 40, 'cohort'],
  ];
  actSeed.forEach(([actor, text, ic, hoursAgo, kind]) =>
    activity.push({ id: uid('ac'), actor, text, ic, kind, at: new Date(Date.now() - hoursAgo * 3600000) })
  );

  const notifs: PlatformDB['notifs'] = {
    admin: [
      { t: '3 payments are waiting for confirmation', ic: 'banknote', at: dayAt(0, 9) },
      { t: '4 new applications in the inbox', ic: 'inbox', at: dayAt(0, 8) },
      { t: 'Cybersecurity Cohort A is full', ic: 'layers', at: dayAt(-1, 16) },
    ],
    fac: [
      { t: '6 submissions are waiting to be graded', ic: 'clipboard-check', at: dayAt(0, 8) },
      { t: 'Your Wednesday session starts at 10:00', ic: 'calendar-days', at: dayAt(-1, 18) },
    ],
    stu: [
      { t: 'Quiz 4 is due this week', ic: 'clipboard-list', at: dayAt(0, 8) },
      { t: 'New announcement in Frontend Cohort A', ic: 'megaphone', at: dayAt(0, 7) },
    ],
  };

  const rawRoles: Record<string, number[]> = {
    'Platform manager': [1, 1, 1, 1, 1, 1, 1, 1],
    'Admissions officer': [0, 1, 1, 0, 0, 0, 0, 1],
    'Finance officer': [0, 0, 0, 1, 0, 0, 0, 0],
    'Content editor': [1, 0, 0, 0, 0, 0, 1, 0],
    'Hub manager': [0, 0, 0, 0, 0, 1, 0, 0],
    'Support agent': [0, 0, 0, 0, 0, 0, 0, 1],
  };
  const roles: Record<string, RolePerm[]> = {};
  Object.entries(rawRoles).forEach(([r, flags]) => {
    roles[r] = flags.map((v) =>
      r === 'Platform manager' ? { r: 1, w: 1, d: 1 } : v ? { r: 1, w: 1, d: 0 } : { r: 0, w: 0, d: 0 }
    );
  });

  return {
    cats,
    staff,
    facs,
    progs,
    cohorts,
    students,
    enrols,
    sessions,
    att,
    content,
    quizzes,
    subs,
    attempts,
    done,
    posts,
    requests,
    payments,
    discounts,
    awards,
    certs,
    spaces,
    bookings,
    cms,
    activity,
    notifs,
    rules: { completion: 90, attendance: 80, pass: 60, capstone: true },
    flags: { hub: true, corporate: true, kids: true, talent: true, careers: true },
    templates: [
      ['Welcome and login details', [1, 1, 1]],
      ['Payment receipt', [1, 1, 1]],
      ['Cohort allocation confirmed', [1, 1, 1]],
      ['Session reminder', [1, 1, 1]],
      ['Assignment due soon', [1, 0, 1]],
      ['Certificate issued', [1, 1, 1]],
      ['Payment window expiring', [1, 1, 0]],
    ],
    templateBodies: {
      'Welcome and login details': 'Hi {{first_name}}, welcome to TFN Academy! Your account is ready — set your password here: {{login_link}}',
      'Payment receipt': 'Hi {{first_name}}, we have received your payment of {{amount}} for {{programme}}. Your receipt is attached.',
      'Cohort allocation confirmed': 'Hi {{first_name}}, you have been placed in {{cohort_name}}. Classes start {{start_date}}.',
      'Session reminder': 'Reminder: your {{programme}} session starts at {{time}} today.',
      'Assignment due soon': 'Hi {{first_name}}, {{assignment_name}} is due in {{days_left}} days.',
      'Certificate issued': 'Congratulations {{first_name}}! Your certificate for {{programme}} has been issued: {{cert_link}}',
      'Payment window expiring': 'Hi {{first_name}}, your seat hold for {{programme}} expires in {{minutes_left}} minutes.',
    },
    integrations: [
      ['Paystack', 'Online payments', true],
      ['Flutterwave', 'Online payments', false],
      ['Zoom', 'Live classes', true],
      ['Google Meet', 'Live classes', true],
      ['WhatsApp Business', 'Cohort and support messages', false],
      ['SMTP email', 'Transactional email', true],
    ],
    academy: {
      name: 'TFN Academy',
      domain: 'learn.tfnacademy.ng',
      currency: 'NGN',
      timezone: 'Africa/Lagos',
      logo: null,
    },
    roles,
  };
}

