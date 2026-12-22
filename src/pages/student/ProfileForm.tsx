import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { StudentProfile } from '@/core/api/student.types';
import { useUpdateStudentProfileMutation } from '@/hooks/queries';

const FIELDS = [
  { key: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { key: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
  { key: 'whatsapp', label: 'WhatsApp number', type: 'tel', autoComplete: 'tel' },
  { key: 'state', label: 'State of residence', type: 'text', autoComplete: 'address-level1' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];

export function ProfileForm({ profile }: { profile: StudentProfile }) {
  const { toast } = useToast();
  const updateMut = useUpdateStudentProfileMutation();
  const [form, setForm] = useState<Record<FieldKey, string>>({
    name: profile.name || '',
    phone: profile.phone || '',
    whatsapp: profile.whatsapp || '',
    state: profile.state || '',
  });
  const [errs, setErrs] = useState<Record<string, string[]>>({});

  // Send only what changed, so an untouched field can never block the save.
  const changed = FIELDS.filter((f) => form[f.key].trim() !== (profile[f.key] || ''));

  const handleSave = async () => {
    setErrs({});
    if (!form.name.trim()) {
      setErrs({ name: ['Enter your full name.'] });
      return;
    }
    try {
      await updateMut.mutateAsync(
        Object.fromEntries(changed.map((f) => [f.key, form[f.key].trim() || null])),
      );
      toast('Profile updated');
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setErrs(err.errors);
      else
        toast(
          err instanceof ApiError ? err.message : 'Unable to update your profile right now',
          'circle-alert',
        );
    }
  };

  return (
    <>
      {FIELDS.map((f) => (
        <div key={f.key} className="fld">
          <label htmlFor={`stu-${f.key}`}>{f.label}</label>
          <input
            id={`stu-${f.key}`}
            type={f.type}
            autoComplete={f.autoComplete}
            className="inp"
            value={form[f.key]}
            onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
            disabled={updateMut.isPending}
          />
          {errs[f.key]?.[0] && <span className="emsg">{errs[f.key][0]}</span>}
        </div>
      ))}
      <button
        type="button"
        className="btn btn-brand btn-sm"
        style={{ marginTop: 12 }}
        onClick={handleSave}
        disabled={updateMut.isPending || !changed.length}
      >
        {updateMut.isPending ? 'Saving…' : 'Save changes'}
      </button>
    </>
  );
}
