import React from 'react';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { getCohort } from '@/data/selectors';
import type { Session } from '@/data/types';
import { fDow, fT } from '@/shared/utils/format';
import { Ic } from './Icon';

export function SessionCard({
  session,
  showCohort = false,
  actions,
}: {
  session: Session;
  showCohort?: boolean;
  actions?: React.ReactNode;
}) {
  const { db } = usePlatformData();
  const cohort = getCohort(db, session.cohort);
  const online = session.mode === 'Online';

  return (
    <div className={`sess ${session.past ? 'past' : ''}`}>
      <div className="sess-d">
        <b>{session.start.getDate()}</b>
        <small>{fDow(session.start)}</small>
      </div>
      <div className="sess-b">
        <b>{session.title}</b>
        <small>
          {fT(session.start)} to {fT(session.end)}
          {showCohort && cohort ? ` · ${cohort.name}` : ''}
        </small>
        <span className="sess-m">
          <Ic name={online ? 'video' : 'map-pin'} />
          {online ? 'Online' : `In person · ${session.where}`}
        </span>
      </div>
      <div className="sess-a">
        {online && !session.past && (
          <a
            className="btn btn-brand btn-sm"
            href={session.where}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Ic name="video" />
            Join
          </a>
        )}
        {actions}
      </div>
    </div>
  );
}

