import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { Ic } from '@/shared/components/Icon';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { FacilitatorsTab, InviteFacilitatorModal } from './FacilitatorsTab';
import { InviteStaffModal, StaffTab } from './StaffTab';
import { CreateStudentModal, StudentsTab } from './StudentsTab';

export function PeoplePage() {
  const { canAccess } = useAuth();
  const { openModal } = useOverlay();

  const canPeople = canAccess('people');
  const canStaff = canAccess('staff');

  const tabs = useMemo(
    () => [
      ...(canPeople
        ? [
            { id: 'stu', label: 'Students' },
            { id: 'fac', label: 'Facilitators' },
          ]
        : []),
      ...(canStaff ? [{ id: 'staff', label: 'Staff' }] : []),
    ],
    [canPeople, canStaff],
  );

  const [tab, setTab] = useState<string>(() => tabs[0]?.id || 'stu');

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.id === tab)) {
      setTab(tabs[0].id);
    }
  }, [tabs, tab]);

  return (
    <>
      <PageHeader
        title="People"
        sub="Manage students, facilitators and staff."
        actions={
          tabs.length > 0 ? (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => {
                if (tab === 'stu') openModal('New student', () => <CreateStudentModal />);
                else if (tab === 'fac')
                  openModal('Invite a facilitator', () => <InviteFacilitatorModal />);
                else openModal('Invite staff', () => <InviteStaffModal />);
              }}
            >
              <Ic name="plus" />
              {tab === 'stu'
                ? 'New student'
                : tab === 'fac'
                ? 'Invite facilitator'
                : 'Invite staff'}
            </button>
          ) : undefined
        }
      />

      <TabsBar tabs={tabs} active={tab} onChange={setTab} />

      {tab === 'stu' && canPeople && <StudentsTab />}
      {tab === 'fac' && canPeople && <FacilitatorsTab />}
      {tab === 'staff' && canStaff && <StaffTab />}
    </>
  );
}
