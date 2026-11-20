import type { Cohort, Enrolment, Facilitator, HubSpace, PlatformDB, Programme, Student } from './types';
import { fT, sameDay } from '@/shared/utils/format';

export function getProg(db: PlatformDB, id: string): Programme | undefined {
  return db.progs.find((p) => p.id === id);
}

export function progTitle(db: PlatformDB, id: string): string {
  return getProg(db, id)?.name || id;
}

export function getCohort(db: PlatformDB, id: string): Cohort | undefined {
  return db.cohorts.find((c) => c.id === id);
}

export function getStudent(db: PlatformDB, id: string): Student | undefined {
  return db.students.find((s) => s.id === id);
}

export function getFac(db: PlatformDB, id: string): Facilitator | undefined {
  return db.facs.find((f) => f.id === id);
}

export function getEnrol(db: PlatformDB, sid: string, cohort?: string | null): Enrolment | undefined {
  return db.enrols.find((e) => e.sid === sid && (cohort === undefined || e.cohort === cohort));
}

export function enrolledCount(db: PlatformDB, c: Cohort): number {
  return db.enrols.filter((e) => e.cohort === c.id && ['Active', 'Completed'].includes(e.status)).length;
}

export function seatsLeft(db: PlatformDB, c: Cohort): number {
  return Math.max(0, c.cap - enrolledCount(db, c));
}

export function rosterOf(db: PlatformDB, cid: string) {
  return db.enrols
    .filter((e) => e.cohort === cid && ['Active', 'Completed'].includes(e.status))
    .map((e) => ({ ...e, s: getStudent(db, e.sid)! }))
    .filter((e) => Boolean(e.s));
}

export function facOfCohort(db: PlatformDB, c: Cohort) {
  return c.facs
    .map((f) => {
      const fac = getFac(db, f.id);
      return fac ? { ...fac, role: f.role } : null;
    })
    .filter((x): x is Facilitator & { role: string } => Boolean(x));
}

export function cohortsOfFac(db: PlatformDB, fid: string): Cohort[] {
  return db.cohorts.filter((c) => c.facs.some((f) => f.id === fid));
}

export function attPct(db: PlatformDB, sid: string, cohort: string): number {
  const past = db.sessions.filter((s) => s.cohort === cohort && s.past && db.att[s.id] && sid in db.att[s.id]);
  if (!past.length) return 0;
  return Math.round((past.filter((s) => db.att[s.id][sid]).length / past.length) * 100);
}

export function gradeOf(db: PlatformDB, sid: string, cid: string): number | null {
  const subs = db.subs.filter((s) => s.sid === sid && s.cohort === cid && s.status === 'Graded');
  const at = db.attempts.filter((a) => a.sid === sid && a.cohort === cid);
  const pts = [
    ...subs.map((s) => s.score || 0),
    ...at.map((a) => Math.round((a.score / a.total) * 100)),
  ];
  return pts.length ? Math.round(pts.reduce((a, b) => a + b, 0) / pts.length) : null;
}

export function toGrade(db: PlatformDB, fid: string) {
  const cids = new Set(cohortsOfFac(db, fid).map((c) => c.id));
  return db.subs.filter((s) => s.status === 'Submitted' && cids.has(s.cohort));
}

export function curMod(db: PlatformDB, c: Cohort): number {
  const mods = db.content[c.id] || [];
  if (!mods.length) return 0;
  return Math.min(
    mods.length - 1,
    Math.max(0, Math.floor(Math.round((Date.now() - c.start.getTime()) / 86400000) / 7))
  );
}

export function itemsOf(db: PlatformDB, cid: string) {
  return (db.content[cid] || [])
    .filter((m) => m.published)
    .flatMap((m) => m.items.map((it) => ({ ...it, mod: m })));
}

export function progressOf(db: PlatformDB, sid: string, cid: string): number {
  const c = getCohort(db, cid);
  if (!c) return 0;
  const cm = curMod(db, c);
  const items = itemsOf(db, cid).filter((it) => it.mod.week <= cm + 1);
  if (!items.length) return 0;
  const d = new Set(db.done[`${sid}|${cid}`] || []);
  return Math.round((items.filter((it) => d.has(it.id)).length / items.length) * 100);
}

export function criteria(db: PlatformDB, e: Enrolment) {
  const prog = e.cohort === 'c1' || e.cohort === 'c2' ? progressOf(db, e.sid, e.cohort) : e.progress;
  const att = e.cohort ? attPct(db, e.sid, e.cohort) || 85 : 85;
  const avg = e.sid === 's1' && e.cohort ? gradeOf(db, e.sid, e.cohort) || 80 : e.avg;
  const checks: [string, number, number, boolean][] = [
    ['Completion', prog, db.rules.completion, prog >= db.rules.completion],
    ['Attendance', att, db.rules.attendance, att >= db.rules.attendance],
    ['Average grade', avg, db.rules.pass, avg >= db.rules.pass],
  ];
  return { checks, ok: checks.every((c) => c[3]) };
}

export function stuStatus(db: PlatformDB, s: Student): string {
  if (s.status === 'Deactivated') return 'Deactivated';
  const es = db.enrols.filter((e) => e.sid === s.id);
  if (es.some((e) => e.status === 'Active')) return 'Active';
  if (es.some((e) => e.status === 'Paid' && !e.cohort)) return 'Awaiting allocation';
  if (es.some((e) => e.status === 'Awaiting payment')) return 'Awaiting payment';
  if (es.some((e) => e.status === 'Completed')) return 'Completed';
  return s.status;
}

export function stuMode(db: PlatformDB, sid: string): 'setpass' | 'active' | 'waiting' | 'applicant' {
  const s = getStudent(db, sid);
  if (!s) return 'applicant';
  if (s.needsPassword) return 'setpass';
  const es = db.enrols.filter((e) => e.sid === s.id);
  if (es.some((e) => e.status === 'Active' && e.cohort)) return 'active';
  if (es.some((e) => e.status === 'Paid' && !e.cohort)) return 'waiting';
  return 'applicant';
}

export function queueOf(db: PlatformDB): Enrolment[] {
  return db.enrols.filter((e) => e.status === 'Paid' && !e.cohort);
}

export function newReqs(db: PlatformDB): number {
  return db.requests.filter((r) => r.status === 'New').length;
}

export function pendingPay(db: PlatformDB) {
  return db.payments.filter((p) => p.status === 'Awaiting confirmation');
}

export function openCohorts(db: PlatformDB, pid?: string): Cohort[] {
  return db.cohorts.filter(
    (c) => (!pid || c.prog === pid) && ['Open', 'Running'].includes(c.status) && seatsLeft(db, c) > 0
  );
}

export function revenue(db: PlatformDB): number {
  return db.payments.filter((p) => p.status === 'Confirmed').reduce((a, p) => a + p.amount, 0);
}

export function spaceNow(db: PlatformDB, sp: HubSpace): { label: string; tone: 'ok' | 'warn'; pct: number; used: number } {
  const nowDate = new Date();
  const bs = db.bookings.filter(
    (b) => b.space === sp.id && sameDay(b.start, nowDate) && b.status !== 'Cancelled'
  );
  const now = bs.filter((b) => b.start <= nowDate && b.end >= nowDate);
  if (sp.id === 'flexi') {
    const used =
      now.reduce((a, b) => a + b.guests, 0) ||
      bs.reduce((a, b) => a + (b.status === 'Checked in' ? b.guests : 0), 0);
    return {
      label: `${sp.cap - used} of ${sp.cap} desks vacant`,
      tone: used >= sp.cap ? 'warn' : 'ok',
      pct: (used / sp.cap) * 100,
      used,
    };
  }
  const active = now[0];
  if (active) {
    return {
      label: active.status === 'Checked in' ? 'In use now' : 'Reserved now',
      tone: 'warn',
      pct: 100,
      used: 1,
    };
  }
  const next = bs.filter((x) => x.start > nowDate).sort((a, c) => a.start.getTime() - c.start.getTime())[0];
  return {
    label: next ? `Vacant until ${fT(next.start)}` : 'Vacant all day',
    tone: 'ok',
    pct: 0,
    used: 0,
  };
}

export function occToday(db: PlatformDB, spaceId: string, cap: number): number {
  const now = new Date();
  const bs = db.bookings.filter(
    (b) => b.space === spaceId && sameDay(b.start, now) && b.status !== 'Cancelled'
  );
  if (spaceId === 'flexi') {
    return Math.min(100, Math.round((bs.reduce((a, b) => a + b.guests, 0) / cap) * 100));
  }
  const hrs = bs.reduce((a, b) => a + (b.end.getTime() - b.start.getTime()) / 3600000, 0);
  return Math.min(100, Math.round((hrs / 10) * 100));
}

export function toGradeCount(db: PlatformDB, fid: string): number {
  return toGrade(db, fid).length;
}

export function itemTitle(db: PlatformDB, id: string): string {
  for (const cid of Object.keys(db.content)) {
    for (const m of db.content[cid]) {
      const it = m.items.find((i) => i.id === id);
      if (it) return it.title;
    }
  }
  return id;
}

export function pctOf(db: PlatformDB, e: Enrolment, cid: string): number {
  return e.sid === 's1' ? progressOf(db, 's1', cid) : e.progress;
}

export function atRisk(db: PlatformDB, cid: string) {
  const c = getCohort(db, cid);
  if (!c || c.status !== 'Running') return [];
  return rosterOf(db, cid).filter(
    (e) =>
      e.status === 'Active' &&
      (pctOf(db, e, cid) < 35 || (Date.now() - e.last.getTime()) / 86400000 > 5)
  );
}

