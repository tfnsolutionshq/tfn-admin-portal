import type { Session } from '@/data/types';

type CalendarSession = Pick<Session, 'id' | 'title' | 'start' | 'end' | 'where'>;

export function downloadFile(name: string, text: string, type = 'text/html'): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function icsFor(s: CalendarSession): string {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TFN Academy//EN',
    'BEGIN:VEVENT',
    `UID:${s.id}@tfnacademy.ng`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(s.start)}`,
    `DTEND:${f(s.end)}`,
    `SUMMARY:${s.title}`,
    `LOCATION:${s.where}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadSessionIcs(s: CalendarSession): void {
  downloadFile(`session-${s.id}.ics`, icsFor(s), 'text/calendar');
}

