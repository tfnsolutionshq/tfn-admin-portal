import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { getCohort, progTitle } from '@/data/selectors';
import { ChipsBar } from '@/shared/components/ui/TabsBar';

export function useStudentCohort() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const activeEnrols = db.enrols.filter(
    (e) => e.sid === ids.stu && e.status === 'Active' && e.cohort
  );
  const [selectedCohort, setSelectedCohort] = useState<string>('');
  const currentId =
    selectedCohort && activeEnrols.some((e) => e.cohort === selectedCohort)
      ? selectedCohort
      : activeEnrols[0]?.cohort || '';
  const cohort = currentId ? getCohort(db, currentId) : undefined;

  return { activeEnrols, cohort, setSelectedCohort };
}

export function ProgSwitchChips({
  activeEnrols,
  currentId,
  onChange,
}: {
  activeEnrols: { cohort: string | null; prog: string }[];
  currentId: string;
  onChange: (cid: string) => void;
}) {
  const { db } = usePlatformData();
  if (activeEnrols.length <= 1) return null;
  return (
    <div className="pswitch">
      <ChipsBar
        chips={activeEnrols.map((e) => ({
          id: e.cohort || '',
          label: progTitle(db, e.prog),
        }))}
        active={currentId}
        onChange={onChange}
      />
    </div>
  );
}

