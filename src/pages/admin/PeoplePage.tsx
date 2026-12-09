import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { Ic } from '@/shared/components/Icon';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { FacilitatorsTab, InviteFacilitatorModal } from './FacilitatorsTab';
import { InviteStaffModal, StaffTab } from './StaffTab';
import { CreateStudentModal, StudentsTab } from './StudentsTab';

export function PeoplePage() {
  const { openModal } = useOverlay();
  const [tab, setTab] = useState('stu');

  return (
    <>
      <PageHeader
        title="People"
        sub="Manage students, facilitators and staff."
        actions={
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
            {tab === 'stu' ? 'New student' : tab === 'fac' ? 'Invite facilitator' : 'Invite staff'}
          </button>
        }
      />

      <TabsBar
        tabs={[
          { id: 'stu', label: 'Students' },
          { id: 'fac', label: 'Facilitators' },
          { id: 'staff', label: 'Staff' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'stu' && <StudentsTab />}
      {tab === 'fac' && <FacilitatorsTab />}
      {tab === 'staff' && <StaffTab />}
    </>
  );
}
