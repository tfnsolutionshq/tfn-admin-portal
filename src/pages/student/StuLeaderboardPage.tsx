import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { StudentDashboard } from '@/core/api/student.types';
import { useLeaderboardVisibilityMutation, useStudentLeaderboardQuery } from '@/hooks/queries';
import { Av } from '@/shared/components/ui/Avatar';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { CohortOnly } from './CohortOnly';
import { LoadError } from './LoadError';
import { SwitchRow } from './SwitchRow';

const STREAK_DAYS = 14;

function Leaderboard({ dashboard }: { dashboard: StudentDashboard }) {
  const { toast } = useToast();
  const boardQ = useStudentLeaderboardQuery();
  const visibilityMut = useLeaderboardVisibilityMutation();

  if (boardQ.isLoading) return <Loader label="Loading the leaderboard…" />;
  if (!boardQ.data) return <LoadError onRetry={() => boardQ.refetch()} />;

  const { entries, me, top } = boardQ.data;
  const { streak, cohort } = dashboard;

  return (
    <>
      <PageHeader
        title="Leaderboard"
        sub={`${cohort.name} · points reward effort, not just scores.`}
      />
      <div className="cols c21">
        <Card title="Top learners">
          {entries.length ? (
            <ol className="lb">
              {entries.map((x, i) => {
                const isMe = x.ref === me.ref;
                const name = x.name || 'Anonymous learner';
                return (
                  <li key={x.ref || i} className={isMe ? 'me' : ''}>
                    <span className="rk">{x.rank ?? i + 1}</span>
                    <Av name={x.name || '?'} size={34} />
                    <b>
                      {name}
                      {isMe ? ' (you)' : ''}
                    </b>
                    <span className="pts">{x.points} pts</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState
              title="No rankings yet"
              text="Rankings appear once learners start earning points."
              icon="trophy"
            />
          )}
          {me.rank !== null && me.rank > top && (
            <div className="lbme">
              You are ranked <b>#{me.rank}</b> with {me.points} points.
            </div>
          )}
        </Card>

        <div>
          <Card title="Your streak">
            <div className="strk">
              <b>{streak.current}</b>
              <span>{streak.current === 1 ? 'day in a row' : 'days in a row'}</span>
            </div>
            <div className="dots14">
              {Array.from({ length: STREAK_DAYS }, (_, i) => (
                <i key={i} className={i >= STREAK_DAYS - streak.current ? 'on' : ''} />
              ))}
            </div>
            <p className="muted small">Complete a lesson each day to keep your streak.</p>
          </Card>

          <Card title="Privacy">
            <SwitchRow
              label="Show me on the leaderboard"
              checked={me.visible}
              disabled={visibilityMut.isPending || boardQ.isFetching}
              onChange={(visible) =>
                visibilityMut.mutate(visible, {
                  onSuccess: () => toast('Preference saved'),
                  onError: (err) =>
                    toast(
                      err instanceof ApiError ? err.message : 'Unable to save your preference',
                      'circle-alert',
                    ),
                })
              }
            />
            <p className="muted small">
              Rankings are optional. If you opt out, others see you as an anonymous learner.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

export function StuLeaderboardPage() {
  return <CohortOnly>{(d) => <Leaderboard dashboard={d} />}</CohortOnly>;
}
