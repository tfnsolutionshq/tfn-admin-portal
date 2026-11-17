import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getStudent } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';

export function StuLeaderboardPage() {
  const { db, updateDb } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const me = getStudent(db, ids.stu)!;
  const top = db.students
    .filter((s) => s.status === 'Active' && s.leaderboard)
    .sort((a, b) => b.points - a.points)
    .slice(0, 10);

  return (
    <>
      <PageHeader
        title="Leaderboard"
        sub="Weekly points, streaks and cohort standings."
        actions={
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => {
              const next = !me.leaderboard;
              updateDb((draft) => {
                const target = draft.students.find((x) => x.id === me.id);
                if (target) target.leaderboard = next;
              });
              toast(
                next
                  ? 'You appear on the leaderboard'
                  : 'You opted out of the public leaderboard'
              );
            }}
          >
            {me.leaderboard ? 'Hide me from leaderboard' : 'Show me on leaderboard'}
          </button>
        }
      />

      <div className="cols c21">
        <Card title="Top learners">
          <ul className="lb">
            {top.map((s, i) => (
              <li key={s.id} className={s.id === me.id ? 'me' : ''}>
                <span className="rk">{i + 1}</span>
                <Av name={s.name} size={32} />
                <b>
                  {s.name}
                  {s.id === me.id ? ' (you)' : ''}
                </b>
                <span className="pts">{s.points} pts</span>
              </li>
            ))}
          </ul>
          {!me.leaderboard && (
            <div className="lbme">
              You have opted out of the public leaderboard. Your points ({me.points}) are still
              tracked privately.
            </div>
          )}
        </Card>

        <div>
          <Card title="Your streak">
            <div className="strk">
              <b>{me.streak}</b>
              <span className="muted">days in a row</span>
            </div>
            <div className="dots14">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} className={i >= 14 - Math.min(14, me.streak) ? 'on' : ''} />
              ))}
            </div>
            <small className="muted">Complete a lesson or quiz every day to keep your streak.</small>
          </Card>

          <Card title="Weekly challenge">
            <div className="callout ok">
              <Ic name="trophy" />
              <span>Finish 3 lessons this week to earn +50 bonus points.</span>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

