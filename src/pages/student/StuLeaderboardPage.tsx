import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { getStudent, rosterOf } from '@/data/selectors';
import { Av } from '@/shared/components/ui/Avatar';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

export function StuLeaderboardPage() {
  const { db, updateDb } = usePlatformData();
  const { ids } = useAuth();
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();

  const me = getStudent(db, ids.stu)!;
  if (!cohort) return null;

  const list = rosterOf(db, cohort.id)
    .map((e) => e.s)
    .sort((a, b) => b.points - a.points);
  const rank = list.findIndex((x) => x.id === me.id) + 1;

  return (
    <>
      <PageHeader
        title="Leaderboard"
        sub={`${cohort.name} · points reward effort, not just scores.`}
      />
      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      <div className="cols c21">
        <Card title="Top learners">
          <ol className="lb">
            {list.slice(0, 10).map((x, i) => {
              const isMe = x.id === me.id;
              const hid = !x.leaderboard && !isMe;
              return (
                <li key={x.id} className={isMe ? 'me' : ''}>
                  <span className="rk">{i + 1}</span>
                  <Av name={hid ? '?' : x.name} size={34} />
                  <b>
                    {hid ? 'Anonymous learner' : x.name}
                    {isMe ? ' (you)' : ''}
                  </b>
                  <span className="pts">{hid ? '' : `${x.points} pts`}</span>
                </li>
              );
            })}
          </ol>
          {rank > 10 && (
            <div className="lbme">
              You are ranked <b>#{rank}</b> with {me.points} points.
            </div>
          )}
        </Card>

        <div>
          <Card title="Your streak">
            <div className="strk">
              <b>{me.streak}</b>
              <span>days in a row</span>
            </div>
            <div className="dots14">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} className={i >= 14 - me.streak ? 'on' : ''} />
              ))}
            </div>
            <p className="muted small">Complete a lesson each day to keep your streak.</p>
          </Card>

          <Card title="Weekly challenge">
            <p style={{ marginBottom: 8 }}>
              <b>Finish 3 lessons this week</b>
            </p>
            <Bar pct={66} />
            <small className="muted">2 of 3 done · +50 bonus points</small>
          </Card>

          <Card title="Privacy">
            <div className="swrow">
              <b>Show me on the leaderboard</b>
              <button
                type="button"
                className={`swt ${me.leaderboard ? 'on' : ''}`}
                aria-pressed={me.leaderboard}
                aria-label="Show me on the leaderboard"
                onClick={() =>
                  updateDb((draft) => {
                    const target = draft.students.find((x) => x.id === me.id);
                    if (target) target.leaderboard = !target.leaderboard;
                  })
                }
              />
            </div>
            <p className="muted small">
              Rankings are optional. If you opt out, others see you as an anonymous learner.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
