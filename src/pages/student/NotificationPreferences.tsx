import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { StudentNotificationPreferences } from '@/core/api/student.types';
import {
  useNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from '@/hooks/queries';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { LoadError } from './LoadError';
import { SwitchRow } from './SwitchRow';

const CHANNELS: { key: keyof StudentNotificationPreferences; label: string }[] = [
  { key: 'email', label: 'Email' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'in_app', label: 'In-app' },
];

export function NotificationPreferences() {
  const { toast } = useToast();
  const prefsQ = useNotificationPreferencesQuery();
  const updateMut = useUpdateNotificationPreferencesMutation();

  if (prefsQ.isLoading) return <Loader label="Loading your preferences…" />;
  if (!prefsQ.data) return <LoadError onRetry={() => prefsQ.refetch()} />;

  const prefs = prefsQ.data;
  return (
    <Card title="Notifications">
      {CHANNELS.map((c) => (
        <SwitchRow
          key={c.key}
          label={c.label}
          checked={prefs[c.key]}
          disabled={updateMut.isPending || prefsQ.isFetching}
          onChange={(on) =>
            updateMut.mutate(
              { ...prefs, [c.key]: on },
              {
                onSuccess: () => toast('Preference saved'),
                onError: (err) =>
                  toast(
                    err instanceof ApiError ? err.message : 'Unable to save your preference',
                    'circle-alert',
                  ),
              },
            )
          }
        />
      ))}
    </Card>
  );
}
