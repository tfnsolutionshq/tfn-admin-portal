import type { StudentSession } from '@/core/api/student.types';
import { Ic } from '@/shared/components/Icon';
import { downloadSessionIcs } from '@/shared/utils/ics';

/** Classes run on Lagos time, wherever the student's device is. */
function lagos(value: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(value).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', ...options });
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
const DATE: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
};

export function StudentSessionCard({ session: s }: { session: StudentSession }) {
  const online = s.mode === 'online';
  return (
    <div className="sess">
      <div className="sess-d">
        <b>{lagos(s.starts_at, { day: 'numeric' })}</b>
        <small>{lagos(s.starts_at, { month: 'short' })}</small>
      </div>
      <div className="sess-b">
        <b>{s.title}</b>
        <small>
          {lagos(s.starts_at, DATE)}, {lagos(s.starts_at, TIME)} to {lagos(s.ends_at, TIME)}
        </small>
        <span className="sess-m">
          <Ic name={online ? 'video' : 'map-pin'} />
          {online ? 'Online' : s.location || 'In person'}
        </span>
        {!s.link && s.link_visible_from && (
          <small>
            Join link available from{' '}
            {lagos(s.link_visible_from, { day: 'numeric', month: 'short', ...TIME })}
          </small>
        )}
      </div>
      <div className="sess-a">
        {s.link && (
          <a
            className="btn btn-brand btn-sm"
            href={s.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Ic name="video" />
            Join
          </a>
        )}
        <button
          type="button"
          className="btn btn-line btn-sm"
          onClick={() =>
            downloadSessionIcs({
              id: s.id,
              title: s.title,
              start: new Date(s.starts_at),
              end: new Date(s.ends_at),
              where: s.link || s.location || '',
            })
          }
        >
          <Ic name="calendar-days" />
          Add to calendar
        </button>
      </div>
    </div>
  );
}
