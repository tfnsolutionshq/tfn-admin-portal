import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { cohortsOfFac, getCohort } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { fD, fDow, fT, sameDay, uid, ymd } from '@/shared/utils/format';

export function NewSessionModal({ defaultCohort }: { defaultCohort?: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const myCohorts = cohortsOfFac(db, ids.fac);
  const [cohortId, setCohortId] = useState(defaultCohort || myCohorts[0]?.id || '');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(ymd(new Date()));
  const [time, setTime] = useState('10:00');
  const [mode, setMode] = useState<'In person' | 'Online'>('In person');
  const [where, setWhere] = useState('TFN Hub, Awka');
  const [err, setErr] = useState('');

  const handleSave = () => {
    if (!title.trim()) {
      setErr('Give the session a title');
      return;
    }
    const [hh, mm] = (time || '10:00').split(':').map(Number);
    const st = new Date(`${date}T00:00:00`);
    st.setHours(hh || 10, mm || 0, 0, 0);
    const en = new Date(st.getTime() + 2 * 3600000);
    const c = getCohort(db, cohortId);

    updateDb((draft) => {
      draft.sessions.push({
        id: uid('s'),
        cohort: cohortId,
        title: title.trim(),
        start: st,
        end: en,
        mode,
        where: where.trim() || (mode === 'Online' ? 'https://meet.google.com/tfn' : 'TFN Hub, Awka'),
        past: en < new Date(),
      });
    });
    logAct('Emeka Nwosu', `scheduled "${title.trim()}" for ${c?.name || 'cohort'}`, 'calendar-days', 'schedule');
    closeOverlays();
    toast('Session added to schedule');
  };

  return (
    <>
      <div className="fld">
        <label>Cohort</label>
        <CustomDropdown
          value={cohortId}
          options={myCohorts.map((c) => ({ v: c.id, l: c.name }))}
          onChange={setCohortId}
        />
      </div>
      <div className="fld">
        <label>Title</label>
        <input
          className="inp"
          placeholder="e.g. Week 5: Live code review"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="fgrid">
        <div className="fld">
          <label>Date</label>
          <input
            type="date"
            className="inp"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>Start time</label>
          <input
            type="time"
            className="inp"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>Mode</label>
          <CustomDropdown
            value={mode}
            options={[
              { v: 'In person', l: 'In person' },
              { v: 'Online', l: 'Online' },
            ]}
            onChange={(v) => setMode(v as 'In person' | 'Online')}
          />
        </div>
        <div className="fld">
          <label>Room or meeting link</label>
          <input className="inp" value={where} onChange={(e) => setWhere(e.target.value)} />
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Save session
        </button>
      </div>
    </>
  );
}

export function FacSchedulePage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { openModal } = useOverlay();
  const [weekOffset, setWeekOffset] = useState(0);

  const cohorts = cohortsOfFac(db, ids.fac);
  const cids = new Set(cohorts.map((c) => c.id));

  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  const sessions = db.sessions.filter((s) => cids.has(s.cohort));

  return (
    <>
      <PageHeader
        title="Schedule"
        sub="Your sessions across all cohorts."
        actions={
          <>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Previous week"
            >
              <Ic name="chevron-left" />
            </button>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => setWeekOffset(0)}
            >
              This week
            </button>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Next week"
            >
              <Ic name="chevron-right" />
            </button>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('Schedule a session', () => <NewSessionModal />)}
            >
              <Ic name="plus" />
              New session
            </button>
          </>
        }
      />

      <div className="wkgrid">
        {days.map((d) => {
          const isToday = sameDay(d, now);
          const daySessions = sessions
            .filter((s) => sameDay(s.start, d))
            .sort((a, b) => a.start.getTime() - b.start.getTime());

          return (
            <div key={d.toISOString()} className={`wkd ${isToday ? 'today' : ''}`}>
              <div className="wkh">
                <b>{fDow(d)}</b>
                <span>{fD(d).split(' ')[0]}</span>
              </div>
              {daySessions.length ? (
                daySessions.map((s) => (
                  <div
                    key={s.id}
                    className={`wks ${s.mode === 'Online' ? 'on' : ''}`}
                  >
                    <b>{fT(s.start)}</b>
                    <span>{s.title}</span>
                    <small>{getCohort(db, s.cohort)?.name}</small>
                  </div>
                ))
              ) : (
                <small className="muted">No sessions</small>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

