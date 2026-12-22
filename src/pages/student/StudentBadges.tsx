import type { StudentBadge } from '@/core/api/student.types';
import { Ic } from '@/shared/components/Icon';
import { Card } from '@/shared/components/ui/PageHeader';

export function StudentBadges({ badges }: { badges: StudentBadge[] }) {
  const earned = badges.filter((b) => b.earned).length;
  return (
    <Card title="Badges" right={<small className="muted">{`${earned} of ${badges.length} earned`}</small>}>
      <ul className="crit">
        {badges.map((b) => (
          <li key={b.key} className={b.earned ? 'ok' : ''}>
            <Ic name={b.earned ? 'award' : 'lock'} />
            <span>
              <b>{b.name}</b>
              <small>{b.description}</small>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
