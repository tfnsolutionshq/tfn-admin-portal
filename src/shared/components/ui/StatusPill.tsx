import { Ic } from '../Icon';

const PILL_CLS: Record<string, string> = {
  Published: 'ok',
  Active: 'ok',
  Running: 'ok',
  Open: 'info',
  Confirmed: 'ok',
  Paid: 'ok',
  Issued: 'ok',
  Valid: 'ok',
  Completed: 'ok',
  Resolved: 'ok',
  Awarded: 'ok',
  Available: 'ok',
  'Checked in': 'ok',
  Graded: 'ok',
  Present: 'ok',
  'Test passed': 'ok',
  Connected: 'ok',
  'In review': 'warn',
  'In progress': 'warn',
  'Awaiting confirmation': 'warn',
  'Awaiting verification': 'warn',
  'Awaiting payment': 'warn',
  'Awaiting allocation': 'warn',
  'Awaiting test': 'warn',
  Pending: 'warn',
  Requested: 'warn',
  Submitted: 'warn',
  New: 'info',
  Scheduled: 'info',
  Refunded: 'info',
  Draft: 'mute',
  Expired: 'mute',
  Closed: 'mute',
  Archived: 'mute',
  Disabled: 'mute',
  Withdrawn: 'mute',
  'Not connected': 'mute',
  Revoked: 'bad',
  Failed: 'bad',
  Declined: 'bad',
  Rejected: 'bad',
  Cancelled: 'bad',
  Deactivated: 'bad',
  Full: 'bad',
  Absent: 'bad',
  'Test failed': 'bad',
  Urgent: 'bad',
};

export function Pill({
  status,
  text,
  icon,
  className = '',
}: {
  status: string;
  text?: string;
  icon?: string;
  className?: string;
}) {
  const tone = PILL_CLS[status] || 'mute';
  return (
    <span className={`pl ${tone} ${className}`}>
      {icon && <Ic name={icon} />}
      {text ?? status}
    </span>
  );
}

