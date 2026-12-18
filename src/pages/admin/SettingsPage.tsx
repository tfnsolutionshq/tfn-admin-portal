import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { httpClient } from '@/core/api';
import type {
  AdminIntegrationItem,
  IntegrationsStatusResponse,
  PlatformBrandingSettings,
  PlatformFeatureFlags,
} from '@/core/api/settings.types';
import { ApiError } from '@/core/api/types';
import { CURRENCIES, TIMEZONES } from '@/data/constants';
import {
  useCreateIntegrationMutation,
  useDeleteIntegrationMutation,
  useIntegrationsStatusQuery,
  useMediaFileQuery,
  usePlatformSettingsQuery,
  useStandardFeeQuery,
  useUpdateIntegrationMutation,
  useUpdatePlatformSettingsMutation,
  useUpdateStandardFeeMutation,
  useUploadBrandingLogoMutation,
} from '@/hooks/queries';
import { SettingsNotificationsTab } from '@/pages/admin/SettingsNotificationsTab';
import { SettingsRolesTab } from '@/pages/admin/SettingsRolesTab';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';

/* ===== Helpers ===== */

const DEFAULT_PRIMARY = '#1F4FE0';
const DEFAULT_SECONDARY = '#FF7A1A';

const FEATURE_MODULES: { key: keyof PlatformFeatureFlags; label: string; icon: string }[] = [
  { key: 'hub', label: 'Hub and bookings', icon: 'door-closed' },
  { key: 'corporate', label: 'Corporate training', icon: 'building-2' },
  { key: 'kids', label: 'Kids & Teens programmes', icon: 'smile' },
  { key: 'talent', label: 'Talent directory', icon: 'user-check' },
  { key: 'careers', label: 'Careers', icon: 'briefcase' },
];

const INTEGRATION_META: Record<string, { label: string; description: string }> = {
  paystack: {
    label: 'Paystack',
    description: 'Online card and bank-transfer checkout for course enrolments.',
  },
  flutterwave: {
    label: 'Flutterwave',
    description: 'Alternative online payment gateway for local and international cards.',
  },
  zoom: {
    label: 'Zoom',
    description: 'Automatic online class meeting links for live cohort sessions.',
  },
  whatsapp: {
    label: 'WhatsApp Business',
    description: 'Automated WhatsApp reminders and payment notifications.',
  },
  smtp: {
    label: 'Email (SMTP)',
    description: 'Transactional emails for receipts, invites, and admissions updates.',
  },
};

function formatFeeAsTyped(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const [intPart, decPart] = cleaned.split('.');
  const strippedInt = (intPart || '0').replace(/^0+(?=\d)/, '');
  const formattedInt = strippedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (decPart !== undefined) {
    return `${formattedInt}.${decPart.slice(0, 2)}`;
  }
  return formattedInt;
}

function formatInitialFee(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  const num = Number(String(raw).replace(/,/g, ''));
  if (Number.isNaN(num) || num < 0) return '';
  const hasCents = Math.round(num * 100) % 100 !== 0;
  return formatFeeAsTyped(hasCents ? num.toFixed(2) : String(Math.round(num)));
}

function resolveMediaUrl(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) return '';
  const s = raw.trim();
  if (/^(https?:|blob:|data:)/i.test(s)) return s;
  try {
    const origin = new URL(httpClient.getBaseUrl()).origin;
    return s.startsWith('/') ? `${origin}${s}` : `${origin}/${s}`;
  } catch {
    return s;
  }
}

function brandingLogoUrl(branding: PlatformBrandingSettings | undefined): string {
  if (!branding) return '';
  const raw =
    branding.logo?.download_url ||
    branding.logo_media?.download_url ||
    branding.logo_url ||
    branding.logo?.url ||
    branding.logo_media?.url ||
    '';
  return resolveMediaUrl(raw);
}

const BUILTIN_INTEGRATION_KEYS = new Set(['paystack', 'flutterwave', 'zoom', 'whatsapp', 'smtp']);

interface NormalizedIntegration {
  key: string;
  label: string;
  category?: string;
  description: string;
  publicKey?: string;
  webhookUrl?: string;
  enabled: boolean;
  configured?: boolean;
  isBuiltin: boolean;
}

function normalizeIntegrations(
  data: IntegrationsStatusResponse | undefined,
  fallbackFlags?: Record<string, boolean | undefined>,
): NormalizedIntegration[] {
  const result: NormalizedIntegration[] = [];

  if (Array.isArray(data)) {
    for (const item of data) {
      const key = String(item.key || item.id || item.name || '').trim();
      if (!key) continue;
      const lower = key.toLowerCase();
      const meta = INTEGRATION_META[lower];
      const enabled =
        typeof item.enabled === 'boolean'
          ? item.enabled
          : typeof item.is_enabled === 'boolean'
          ? item.is_enabled
          : typeof item.connected === 'boolean'
          ? item.connected
          : typeof item.is_connected === 'boolean'
          ? item.is_connected
          : String(item.status || '').toLowerCase() === 'connected';
      result.push({
        key,
        label: item.label || item.name || meta?.label || key.toUpperCase(),
        category: typeof item.category === 'string' ? item.category : undefined,
        description: item.description || meta?.description || '',
        publicKey:
          (typeof item.public_key === 'string' && item.public_key) ||
          (typeof item.api_key === 'string' && item.api_key) ||
          undefined,
        webhookUrl: typeof item.webhook_url === 'string' ? item.webhook_url : undefined,
        enabled,
        configured: typeof item.configured === 'boolean' ? item.configured : undefined,
        isBuiltin: item.is_custom === true ? false : BUILTIN_INTEGRATION_KEYS.has(lower),
      });
    }
    return result;
  }

  if (data && typeof data === 'object') {
    const rec = data as Record<string, unknown>;
    const inner = Array.isArray(rec.integrations)
      ? (rec.integrations as AdminIntegrationItem[])
      : Array.isArray(rec.items)
      ? (rec.items as AdminIntegrationItem[])
      : null;

    if (inner) {
      return normalizeIntegrations(inner, fallbackFlags);
    }

    for (const [rawKey, val] of Object.entries(rec)) {
      const lower = rawKey.toLowerCase();
      const meta = INTEGRATION_META[lower];
      if (typeof val === 'boolean') {
        result.push({
          key: rawKey,
          label: meta?.label || rawKey.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
          description: meta?.description || '',
          enabled: val,
          isBuiltin: BUILTIN_INTEGRATION_KEYS.has(lower),
        });
      } else if (val && typeof val === 'object') {
        const obj = val as Record<string, unknown>;
        const enabled =
          typeof obj.enabled === 'boolean'
            ? obj.enabled
            : typeof obj.is_enabled === 'boolean'
            ? obj.is_enabled
            : typeof obj.connected === 'boolean'
            ? obj.connected
            : typeof obj.is_connected === 'boolean'
            ? obj.is_connected
            : String(obj.status || '').toLowerCase() === 'connected';
        result.push({
          key: (typeof obj.key === 'string' && obj.key) || rawKey,
          label:
            (typeof obj.label === 'string' && obj.label) ||
            (typeof obj.name === 'string' && obj.name) ||
            meta?.label ||
            rawKey.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
          category: typeof obj.category === 'string' ? obj.category : undefined,
          description:
            (typeof obj.description === 'string' && obj.description) || meta?.description || '',
          publicKey:
            (typeof obj.public_key === 'string' && obj.public_key) ||
            (typeof obj.api_key === 'string' && obj.api_key) ||
            undefined,
          webhookUrl: typeof obj.webhook_url === 'string' ? obj.webhook_url : undefined,
          enabled,
          configured: typeof obj.configured === 'boolean' ? obj.configured : undefined,
          isBuiltin: obj.is_custom === true ? false : BUILTIN_INTEGRATION_KEYS.has(lower),
        });
      }
    }
    return result;
  }

  if (fallbackFlags) {
    for (const [k, v] of Object.entries(fallbackFlags)) {
      const lower = k.toLowerCase();
      const meta = INTEGRATION_META[lower];
      result.push({
        key: k,
        label: meta?.label || k,
        description: meta?.description || '',
        enabled: Boolean(v),
        isBuiltin: BUILTIN_INTEGRATION_KEYS.has(lower),
      });
    }
  }

  return result;
}

/* ===== Add Integration Modal ===== */

const INTEGRATION_CATEGORIES = [
  { v: 'payment', l: 'Payment' },
  { v: 'email', l: 'Email / SMTP' },
  { v: 'messaging', l: 'Messaging (WhatsApp / SMS)' },
  { v: 'video', l: 'Video conferencing' },
  { v: 'analytics', l: 'Analytics' },
  { v: 'other', l: 'Other' },
];

function slugifyIntegrationKey(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s-]+/g, '_');
}

function AddIntegrationModal({ existingCategories = [] }: { existingCategories?: string[] }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateIntegrationMutation();

  const catOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of INTEGRATION_CATEGORIES) map.set(c.v, c.l);
    for (const raw of existingCategories) {
      const k = raw.trim();
      if (k && !map.has(k)) {
        map.set(k, k.replace(/[_-]+/g, ' ').replace(/^\w/, (ch) => ch.toUpperCase()));
      }
    }
    return Array.from(map.entries()).map(([v, l]) => ({ v, l }));
  }, [existingCategories]);

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [category, setCategory] = useState(() => catOptions[0]?.v || 'payment');
  const [description, setDescription] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Enter an integration name.';
    if (!key.trim()) next.key = 'Enter an integration key (e.g. paystack, mailgun).';
    if (Object.keys(next).length) {
      setFieldErrs(next);
      return;
    }

    try {
      await createMut.mutateAsync({
        name: name.trim(),
        key: slugifyIntegrationKey(key),
        category,
        description: description.trim() || undefined,
        public_key: apiKey.trim() || undefined,
        secret_key: secretKey.trim() || undefined,
        webhook_url: webhookUrl.trim() || undefined,
        enabled,
      });
      closeOverlays();
      toast(`Integration "${name.trim()}" added.`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404 || err.status === 405) {
          setFormErr(
            'Creating integrations via API is not enabled on the backend yet (POST /admin/integrations).',
          );
          return;
        }
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) errs[k] = msgs[0];
        }
        setFieldErrs(errs);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to add integration.');
      }
    }
  };

  return (
    <>
      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Provider / name</label>
          <input
            className="inp"
            placeholder="e.g. Paystack, Mailgun, Zoom"
            value={name}
            onChange={(e) => {
              const v = e.target.value;
              setName(v);
              if (!keyTouched) setKey(slugifyIntegrationKey(v));
              setFieldErrs((prev) => ({ ...prev, name: '' }));
            }}
          />
          {fieldErrs.name && <span className="emsg">{fieldErrs.name}</span>}
        </div>

        <div className="fld">
          <label>Key</label>
          <input
            className="inp"
            placeholder="e.g. paystack"
            value={key}
            onChange={(e) => {
              setKeyTouched(true);
              setKey(e.target.value);
              setFieldErrs((prev) => ({ ...prev, key: '' }));
            }}
          />
          {fieldErrs.key && <span className="emsg">{fieldErrs.key}</span>}
        </div>

        <div className="fld">
          <label>Category</label>
          <CustomDropdown
            value={category}
            options={catOptions}
            onChange={(v) => {
              setCategory(v);
              setFieldErrs((prev) => ({ ...prev, category: '' }));
            }}
          />
          {fieldErrs.category && <span className="emsg">{fieldErrs.category}</span>}
        </div>

        <div className="fld">
          <label>Webhook URL (optional)</label>
          <input
            className="inp"
            placeholder="https://..."
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
          />
          {fieldErrs.webhook_url && <span className="emsg">{fieldErrs.webhook_url}</span>}
        </div>

        <div className="fld">
          <label>Public / API key (optional)</label>
          <input
            className="inp"
            placeholder="pk_live_..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          {fieldErrs.public_key && <span className="emsg">{fieldErrs.public_key}</span>}
          {fieldErrs.api_key && <span className="emsg">{fieldErrs.api_key}</span>}
        </div>

        <div className="fld">
          <label>Secret key / token (optional)</label>
          <input
            type="password"
            className="inp"
            placeholder="sk_live_..."
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
          />
          {fieldErrs.secret_key && <span className="emsg">{fieldErrs.secret_key}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Description (optional)</label>
          <textarea
            className="inp"
            rows={2}
            placeholder="What this integration is used for."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 10,
          fontSize: 13,
          cursor: 'pointer',
        }}
      >
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        <span>Enable immediately</span>
      </label>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={createMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={createMut.isPending}
          onClick={handleSave}
        >
          {createMut.isPending ? 'Saving…' : 'Add integration'}
        </button>
      </div>
    </>
  );
}

/* ===== Edit Integration Modal ===== */

function EditIntegrationModal({ item }: { item: NormalizedIntegration }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const updateIntegrationMut = useUpdateIntegrationMutation();

  const [name, setName] = useState(item.label || '');
  const [category, setCategory] = useState(item.category || 'other');
  const [description, setDescription] = useState(item.description || '');
  const [publicKey, setPublicKey] = useState(item.publicKey || '');
  const [secretKey, setSecretKey] = useState('');
  const [webhookUrl, setWebhookUrl] = useState(item.webhookUrl || '');
  const [enabled, setEnabled] = useState(item.enabled);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const catOptions = useMemo(() => {
    if (category && !INTEGRATION_CATEGORIES.some((c) => c.v === category)) {
      return [{ v: category, l: category }, ...INTEGRATION_CATEGORIES];
    }
    return INTEGRATION_CATEGORIES;
  }, [category]);

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    if (!name.trim()) {
      setFieldErrs({ name: 'Enter an integration name.' });
      return;
    }

    try {
      await updateIntegrationMut.mutateAsync({
        key: item.key,
        payload: {
          name: name.trim(),
          category,
          description: description.trim() || null,
          ...(publicKey.trim() ? { public_key: publicKey.trim() } : {}),
          ...(secretKey.trim() ? { secret_key: secretKey.trim() } : {}),
          webhook_url: webhookUrl.trim() || null,
          enabled,
        },
      });
      closeOverlays();
      toast(`Integration "${name.trim()}" updated.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) errs[k] = msgs[0];
        }
        setFieldErrs(errs);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to update integration.');
      }
    }
  };

  return (
    <>
      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Provider / name</label>
          <input
            className="inp"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFieldErrs((prev) => ({ ...prev, name: '' }));
            }}
          />
          {fieldErrs.name && <span className="emsg">{fieldErrs.name}</span>}
        </div>

        <div className="fld">
          <label>Key</label>
          <input className="inp" value={item.key} disabled />
        </div>

        <div className="fld">
          <label>Category</label>
          <CustomDropdown value={category} options={catOptions} onChange={setCategory} />
          {fieldErrs.category && <span className="emsg">{fieldErrs.category}</span>}
        </div>

        <div className="fld">
          <label>Webhook URL (optional)</label>
          <input
            className="inp"
            placeholder="https://..."
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
          />
          {fieldErrs.webhook_url && <span className="emsg">{fieldErrs.webhook_url}</span>}
        </div>

        <div className="fld">
          <label>Public / API key (optional)</label>
          <input
            className="inp"
            placeholder="Leave blank to keep existing key"
            value={publicKey}
            onChange={(e) => setPublicKey(e.target.value)}
          />
          {fieldErrs.public_key && <span className="emsg">{fieldErrs.public_key}</span>}
        </div>

        <div className="fld">
          <label>New secret key / token (optional)</label>
          <input
            type="password"
            className="inp"
            placeholder="Leave blank to keep existing secret"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
          />
          {fieldErrs.secret_key && <span className="emsg">{fieldErrs.secret_key}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Description (optional)</label>
          <textarea
            className="inp"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {fieldErrs.description && <span className="emsg">{fieldErrs.description}</span>}
        </div>
      </div>

      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 10,
          fontSize: 13,
          cursor: 'pointer',
        }}
      >
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        <span>Connected / enabled</span>
      </label>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={updateIntegrationMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={updateIntegrationMut.isPending}
          onClick={handleSave}
        >
          {updateIntegrationMut.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </>
  );
}

/* ===== Delete Integration Modal ===== */

function DeleteIntegrationModal({ item }: { item: NormalizedIntegration }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteIntegrationMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(item.key);
      closeOverlays();
      toast(`Removed integration "${item.label}".`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to remove integration.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to remove <b>{item.label}</b> (<code>{item.key}</code>)? This cannot
        be undone.
      </p>
      {err && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{err}</span>
        </div>
      )}
      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={deleteMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={deleteMut.isPending}
          onClick={handleDelete}
        >
          {deleteMut.isPending ? 'Removing…' : 'Remove integration'}
        </button>
      </div>
    </>
  );
}

/* ===== Main Settings Page ===== */

export function SettingsPage() {
  const { canAccess } = useAuth();
  const { openModal } = useOverlay();
  const { brand, accent, setBrandColor, setAccentColor, resetColors } = useTheme();
  const { toast } = useToast();

  const canSettings = canAccess('settings');
  const canRoles = canAccess(['settings', 'staff']);

  const visibleTabs = useMemo(
    () => [
      ...(canSettings
        ? [
            { id: 'academy', label: 'Academy' },
            { id: 'branding', label: 'Branding' },
          ]
        : []),
      ...(canRoles ? [{ id: 'roles', label: 'Roles and access' }] : []),
      ...(canSettings
        ? [
            { id: 'notifs', label: 'Notifications' },
            { id: 'integrations', label: 'Integrations' },
          ]
        : []),
    ],
    [canSettings, canRoles],
  );

  const [tab, setTab] = useState<'academy' | 'branding' | 'roles' | 'notifs' | 'integrations'>(
    () => (visibleTabs[0]?.id as 'academy' | 'branding' | 'roles' | 'notifs' | 'integrations') || 'academy',
  );

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === tab)) {
      setTab(visibleTabs[0].id as 'academy' | 'branding' | 'roles' | 'notifs' | 'integrations');
    }
  }, [visibleTabs, tab]);

  // Queries
  const settingsQ = usePlatformSettingsQuery(
    canSettings && (tab === 'academy' || tab === 'branding' || tab === 'integrations'),
  );
  const standardFeeQ = useStandardFeeQuery(canSettings && tab === 'academy');
  const integrationsQ = useIntegrationsStatusQuery(canSettings && tab === 'integrations');

  const updateMut = useUpdatePlatformSettingsMutation();
  const updateStandardFeeMut = useUpdateStandardFeeMutation();
  const updateIntegrationMut = useUpdateIntegrationMutation();
  const uploadLogoMut = useUploadBrandingLogoMutation();

  // Academy profile form state
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [currency, setCurrency] = useState('NGN');
  const [timezone, setTimezone] = useState('Africa/Lagos');
  const [profileHydrated, setProfileHydrated] = useState(false);
  const [profileErrs, setProfileErrs] = useState<Record<string, string>>({});
  const [profileFormErr, setProfileFormErr] = useState('');

  // Standard course fee form state
  const [standardFee, setStandardFee] = useState('');
  const [feeHydrated, setFeeHydrated] = useState(false);
  const [feeFieldErr, setFeeFieldErr] = useState('');
  const [feeFormErr, setFeeFormErr] = useState('');

  // Branding state
  const [primaryColor, setPrimaryColor] = useState(brand || DEFAULT_PRIMARY);
  const [secondaryColor, setSecondaryColor] = useState(accent || DEFAULT_SECONDARY);
  const [logoUrl, setLogoUrl] = useState('');
  const [logoBroken, setLogoBroken] = useState(false);

  const logoMediaId = settingsQ.data?.branding?.logo_media_id || null;
  const directLogoUrl = brandingLogoUrl(settingsQ.data?.branding);
  const logoFileQ = useMediaFileQuery(logoMediaId, Boolean(logoMediaId && !directLogoUrl));

  // Per-toggle busy trackers
  const [busyFeature, setBusyFeature] = useState<string | null>(null);
  const [busyIntegration, setBusyIntegration] = useState<string | null>(null);

  useEffect(() => {
    const s = settingsQ.data;
    if (!s) return;
    if (!profileHydrated) {
      setName(s.profile?.name || '');
      setDomain(s.profile?.domain || '');
      setCurrency(s.profile?.currency || 'NGN');
      setTimezone(s.profile?.timezone || 'Africa/Lagos');
      setPrimaryColor(s.branding?.primary_color || brand || DEFAULT_PRIMARY);
      setSecondaryColor(s.branding?.secondary_color || accent || DEFAULT_SECONDARY);
      setProfileHydrated(true);
    }
  }, [settingsQ.data, profileHydrated, brand, accent]);

  useEffect(() => {
    const f = standardFeeQ.data;
    if (!f || feeHydrated) return;
    const rawFee =
      f.fee ??
      f.standard_fee ??
      f.amount ??
      (typeof f.fee_kobo === 'number' ? f.fee_kobo / 100 : undefined);
    setStandardFee(formatInitialFee(rawFee));
    setFeeHydrated(true);
  }, [standardFeeQ.data, feeHydrated]);

  useEffect(() => {
    const resolved =
      directLogoUrl ||
      resolveMediaUrl(logoFileQ.data?.download_url || logoFileQ.data?.url || '');
    if (resolved) {
      setLogoUrl(resolved);
      setLogoBroken(false);
    } else if (!logoMediaId) {
      setLogoUrl('');
      setLogoBroken(false);
    }
  }, [directLogoUrl, logoFileQ.data, logoMediaId]);

  const featureFlags = settingsQ.data?.features || {};

  const integrationsList = useMemo(
    () => normalizeIntegrations(integrationsQ.data, settingsQ.data?.integrations),
    [integrationsQ.data, settingsQ.data?.integrations],
  );

  const handleSaveProfile = async () => {
    setProfileErrs({});
    setProfileFormErr('');
    if (!name.trim()) {
      setProfileErrs({ name: 'Enter an academy name.' });
      return;
    }

    try {
      await updateMut.mutateAsync({
        profile: {
          name: name.trim(),
          domain: domain.trim(),
          currency,
          timezone,
        },
      });
      toast('Academy profile settings saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          const cleanKey = k.replace(/^profile\./, '');
          if (msgs[0]) errs[cleanKey] = msgs[0];
        }
        setProfileErrs(errs);
        setProfileFormErr(err.message);
      } else {
        setProfileFormErr('Unable to save academy profile settings.');
      }
    }
  };

  const handleSaveStandardFee = async () => {
    setFeeFieldErr('');
    setFeeFormErr('');
    const cleaned = standardFee.replace(/,/g, '').trim();
    if (!cleaned) {
      setFeeFieldErr('Enter a standard course fee.');
      return;
    }
    const num = Number(cleaned);
    if (Number.isNaN(num) || num < 0) {
      setFeeFieldErr('Enter a valid fee amount.');
      return;
    }

    try {
      const hasCents = Math.round(num * 100) % 100 !== 0;
      await updateStandardFeeMut.mutateAsync({
        fee: hasCents ? num.toFixed(2) : String(Math.round(num)),
      });
      toast('Standard course fee saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        const feeErr = err.errors?.fee?.[0];
        if (feeErr) setFeeFieldErr(feeErr);
        setFeeFormErr(err.message || 'Unable to save standard course fee.');
      } else {
        setFeeFormErr('Unable to save standard course fee.');
      }
    }
  };

  const handleToggleFeature = async (key: keyof PlatformFeatureFlags, label: string) => {
    const next = !featureFlags[key];
    setBusyFeature(String(key));
    try {
      await updateMut.mutateAsync({
        features: { [key]: next },
      });
      toast(`${label} ${next ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : `Unable to update ${label}.`,
        'circle-alert',
      );
    } finally {
      setBusyFeature(null);
    }
  };

  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      toast('Logo must be PNG, JPEG, WebP, or SVG.', 'circle-alert');
      return;
    }
    try {
      const uploaded = await uploadLogoMut.mutateAsync(file);
      await updateMut.mutateAsync({
        branding: { logo_media_id: uploaded.id },
      });
      const nextUrl = resolveMediaUrl(uploaded.download_url || uploaded.url || '');
      if (nextUrl) {
        setLogoUrl(nextUrl);
        setLogoBroken(false);
      }
      toast('Academy logo updated.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to upload logo.',
        'circle-alert',
      );
    }
  };

  const handleRemoveLogo = async () => {
    try {
      await updateMut.mutateAsync({
        branding: { logo_media_id: null },
      });
      setLogoUrl('');
      setLogoBroken(false);
      toast('Academy logo removed.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to remove logo.',
        'circle-alert',
      );
    }
  };

  const handleSaveColors = async () => {
    try {
      await updateMut.mutateAsync({
        branding: {
          primary_color: primaryColor,
          secondary_color: secondaryColor,
        },
      });
      setBrandColor(primaryColor);
      setAccentColor(secondaryColor);
      toast('Brand colours saved.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to save brand colours.',
        'circle-alert',
      );
    }
  };

  const handleResetColors = async () => {
    setPrimaryColor(DEFAULT_PRIMARY);
    setSecondaryColor(DEFAULT_SECONDARY);
    resetColors();
    try {
      await updateMut.mutateAsync({
        branding: {
          primary_color: DEFAULT_PRIMARY,
          secondary_color: DEFAULT_SECONDARY,
        },
      });
      toast('TFN brand colours restored.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to reset brand colours.',
        'circle-alert',
      );
    }
  };

  const handleToggleIntegration = async (item: NormalizedIntegration) => {
    const next = !item.enabled;
    setBusyIntegration(item.key);
    try {
      try {
        await updateIntegrationMut.mutateAsync({
          key: item.key,
          payload: { enabled: next },
        });
      } catch (patchErr) {
        if (
          item.isBuiltin &&
          patchErr instanceof ApiError &&
          [404, 405, 422].includes(patchErr.status)
        ) {
          await updateMut.mutateAsync({
            integrations: { [item.key.toLowerCase()]: next },
          });
        } else {
          throw patchErr;
        }
      }
      toast(`${item.label} ${next ? 'connected' : 'disconnected'}.`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : `Unable to update ${item.label}.`,
        'circle-alert',
      );
    } finally {
      setBusyIntegration(null);
    }
  };

  const currencyOptions = useMemo(() => {
    if (currency && !CURRENCIES.some((c) => c.v === currency)) {
      return [{ v: currency, l: currency }, ...CURRENCIES];
    }
    return CURRENCIES;
  }, [currency]);

  const timezoneOptions = useMemo(() => {
    if (timezone && !TIMEZONES.some((t) => t.v === timezone)) {
      return [{ v: timezone, l: timezone }, ...TIMEZONES];
    }
    return TIMEZONES;
  }, [timezone]);

  return (
    <>
      <PageHeader
        title="Settings"
        sub="Configure this academy. These options control live platform behaviour and branding."
      />

      <TabsBar
        tabs={visibleTabs}
        active={tab}
        onChange={(id) =>
          setTab(id as 'academy' | 'branding' | 'roles' | 'notifs' | 'integrations')
        }
      />

      {tab === 'academy' && (
        <>
          {settingsQ.isLoading ? (
            <Card>
              <Loader label="Loading platform settings…" />
            </Card>
          ) : settingsQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>
                {(settingsQ.error as Error)?.message || 'Unable to load platform settings.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => settingsQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="cols c2">
              <div>
                <Card
                  title="Academy profile"
                  right={
                    <button
                      type="button"
                      className="btn btn-brand btn-sm"
                      disabled={updateMut.isPending}
                      onClick={handleSaveProfile}
                    >
                      {updateMut.isPending ? 'Saving…' : 'Save'}
                    </button>
                  }
                >
                  {profileFormErr && (
                    <div className="callout bad" style={{ marginBottom: 12 }}>
                      <Ic name="circle-alert" />
                      <span>{profileFormErr}</span>
                    </div>
                  )}
                  <div className="fgrid">
                    <div className="fld">
                      <label>Academy name</label>
                      <input
                        className="inp"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setProfileErrs((prev) => ({ ...prev, name: '' }));
                        }}
                      />
                      {profileErrs.name && <span className="emsg">{profileErrs.name}</span>}
                    </div>
                    <div className="fld">
                      <label>Custom domain</label>
                      <input
                        className="inp"
                        placeholder="e.g. academy.tfnsolutions.us"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                      />
                      {profileErrs.domain && <span className="emsg">{profileErrs.domain}</span>}
                    </div>
                    <div className="fld">
                      <label>Currency</label>
                      <CustomDropdown
                        value={currency}
                        options={currencyOptions}
                        onChange={setCurrency}
                      />
                      {profileErrs.currency && <span className="emsg">{profileErrs.currency}</span>}
                    </div>
                    <div className="fld">
                      <label>Time zone</label>
                      <CustomDropdown
                        value={timezone}
                        options={timezoneOptions}
                        onChange={setTimezone}
                      />
                      {profileErrs.timezone && <span className="emsg">{profileErrs.timezone}</span>}
                    </div>
                  </div>
                </Card>

                <Card
                  title="Standard course fee"
                  right={
                    <button
                      type="button"
                      className="btn btn-brand btn-sm"
                      disabled={updateStandardFeeMut.isPending || standardFeeQ.isLoading}
                      onClick={handleSaveStandardFee}
                    >
                      {updateStandardFeeMut.isPending ? 'Saving…' : 'Save fee'}
                    </button>
                  }
                >
                  <p className="muted" style={{ marginBottom: 12 }}>
                    Default tuition fee applied to programmes that do not have an individual price
                    override.
                  </p>
                  {standardFeeQ.isLoading ? (
                    <Loader size="sm" label="Loading standard fee…" />
                  ) : standardFeeQ.isError ? (
                    <div className="callout bad" style={{ marginBottom: 12 }}>
                      <Ic name="circle-alert" />
                      <span>
                        {(standardFeeQ.error as Error)?.message || 'Unable to load standard fee.'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => standardFeeQ.refetch()}
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <>
                      {feeFormErr && (
                        <div className="callout bad" style={{ marginBottom: 12 }}>
                          <Ic name="circle-alert" />
                          <span>{feeFormErr}</span>
                        </div>
                      )}
                      <div className="fld">
                        <label htmlFor="s-standard-fee">
                          Standard fee ({currency || 'NGN'})
                        </label>
                        <input
                          id="s-standard-fee"
                          type="text"
                          inputMode="decimal"
                          className="inp"
                          placeholder="e.g. 175,000"
                          value={standardFee}
                          onChange={(e) => {
                            setStandardFee(formatFeeAsTyped(e.target.value));
                            setFeeFieldErr('');
                            setFeeFormErr('');
                          }}
                        />
                        {feeFieldErr && <span className="emsg">{feeFieldErr}</span>}
                      </div>
                    </>
                  )}
                </Card>
              </div>

              <Card title="Feature modules">
                <p className="muted" style={{ marginBottom: 8 }}>
                  Switch modules on or off for this academy. Changes take effect live across the
                  portals and website.
                </p>
                {FEATURE_MODULES.map((m) => {
                  const isOn = Boolean(featureFlags[m.key]);
                  const isBusy = busyFeature === String(m.key);
                  return (
                    <div key={String(m.key)} className="swrow">
                      <Ic name={m.icon} />
                      <b>{m.label}</b>
                      <button
                        type="button"
                        className={`swt ${isOn ? 'on' : ''}`}
                        aria-pressed={isOn}
                        aria-label={m.label}
                        disabled={isBusy}
                        onClick={() => handleToggleFeature(m.key, m.label)}
                      />
                    </div>
                  );
                })}
              </Card>
            </div>
          )}
        </>
      )}

      {tab === 'branding' && (
        <>
          {settingsQ.isLoading ? (
            <Card>
              <Loader label="Loading branding settings…" />
            </Card>
          ) : settingsQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>
                {(settingsQ.error as Error)?.message || 'Unable to load branding settings.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => settingsQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="cols c2">
                <Card title="Logo">
                  <p className="muted" style={{ marginBottom: 12 }}>
                    Shown in the sidebar and on learner-facing emails.
                  </p>
                  <div className="logo-row">
                    {logoUrl && !logoBroken ? (
                      <img
                        src={logoUrl}
                        alt="Academy logo"
                        className="logo-prev"
                        onError={() => setLogoBroken(true)}
                      />
                    ) : (
                      <span className="mark">TFN</span>
                    )}
                    <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                      <Ic name="upload" />
                      {uploadLogoMut.isPending
                        ? 'Uploading…'
                        : logoUrl && !logoBroken
                        ? 'Replace logo'
                        : 'Upload logo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        style={{ display: 'none' }}
                        disabled={uploadLogoMut.isPending || updateMut.isPending}
                        onChange={(e) => {
                          handleUploadLogo(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        disabled={updateMut.isPending}
                        onClick={handleRemoveLogo}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </Card>

                <Card
                  title="Brand colours"
                  right={
                    <button
                      type="button"
                      className="btn btn-brand btn-sm"
                      disabled={updateMut.isPending}
                      onClick={handleSaveColors}
                    >
                      {updateMut.isPending ? 'Saving…' : 'Save colours'}
                    </button>
                  }
                >
                  <p className="muted">
                    Preview colours live below, then save to apply them across the platform.
                  </p>
                  <div className="colrow">
                    <label htmlFor="c-brand">Primary</label>
                    <input
                      type="color"
                      id="c-brand"
                      value={primaryColor}
                      onChange={(e) => {
                        setPrimaryColor(e.target.value);
                        setBrandColor(e.target.value);
                      }}
                    />
                    <span>{primaryColor}</span>
                  </div>
                  <div className="colrow">
                    <label htmlFor="c-accent">Secondary</label>
                    <input
                      type="color"
                      id="c-accent"
                      value={secondaryColor}
                      onChange={(e) => {
                        setSecondaryColor(e.target.value);
                        setAccentColor(e.target.value);
                      }}
                    />
                    <span>{secondaryColor}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    disabled={updateMut.isPending}
                    onClick={handleResetColors}
                  >
                    Reset to TFN colours
                  </button>
                </Card>
              </div>

              <div className="cols c2">
                <Card title="Preview">
                  <div className="prevb">
                    {logoUrl && !logoBroken ? (
                      <img src={logoUrl} alt="" className="logo-prev" />
                    ) : (
                      <span className="mark">TFN</span>
                    )}
                    <b>{name || 'TFN Academy'}</b>
                    <div className="chips">
                      <span className="chip on">Primary</span>
                      <span className="pl warn">Accent</span>
                    </div>
                    <button type="button" className="btn btn-brand btn-sm">
                      Primary button
                    </button>
                    <button type="button" className="btn btn-accent btn-sm">
                      Accent button
                    </button>
                  </div>
                </Card>
              </div>
            </>
          )}
        </>
      )}

      {tab === 'roles' && canRoles && <SettingsRolesTab />}

      {tab === 'notifs' && <SettingsNotificationsTab />}

      {tab === 'integrations' && (
        <>
          <div className="toolbar" style={{ marginBottom: 14 }}>
            <span className="muted">
              Connect payment gateways, email, messaging, and video providers.
            </span>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Add integration', () => (
                  <AddIntegrationModal
                    existingCategories={integrationsList
                      .map((i) => i.category)
                      .filter((c): c is string => Boolean(c))}
                  />
                ))
              }
            >
              <Ic name="plus" />
              Add integration
            </button>
          </div>
          {integrationsQ.isLoading ? (
            <Card>
              <Loader label="Loading integrations status…" />
            </Card>
          ) : integrationsQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>
                {(integrationsQ.error as Error)?.message || 'Unable to load integrations status.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => integrationsQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : integrationsList.length === 0 ? (
            <Card>
              <div className="empty">
                <Ic name="settings" />
                <p>No integrations returned by the server.</p>
              </div>
            </Card>
          ) : (
            <div
              className="grid3"
              style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}
            >
              {integrationsList.map((item) => {
                const isBusy = busyIntegration === item.key;
                return (
                  <section key={item.key} className="card">
                    <div className="ch">
                      <h3>{item.label}</h3>
                      <Pill
                        status={item.enabled ? 'Connected' : 'Not connected'}
                        text={item.enabled ? 'Connected' : 'Not connected'}
                      />
                    </div>
                    {item.description && (
                      <p className="muted" style={{ marginBottom: 10 }}>
                        {item.description}
                      </p>
                    )}
                    {item.configured !== undefined && (
                      <p className="muted small" style={{ marginBottom: 12 }}>
                        Credentials: <b>{item.configured ? 'Configured' : 'Not configured'}</b>
                      </p>
                    )}
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`btn ${item.enabled ? 'btn-line' : 'btn-brand'} btn-sm`}
                        disabled={isBusy}
                        onClick={() => handleToggleIntegration(item)}
                      >
                        {isBusy ? 'Updating…' : item.enabled ? 'Disconnect' : 'Connect'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        title={`Edit ${item.label}`}
                        onClick={() =>
                          openModal(`Edit ${item.label}`, () => (
                            <EditIntegrationModal item={item} />
                          ))
                        }
                      >
                        <Ic name="pencil" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        title={`Remove ${item.label}`}
                        onClick={() =>
                          openModal(`Remove ${item.label}`, () => (
                            <DeleteIntegrationModal item={item} />
                          ))
                        }
                      >
                        <Ic name="trash-2" />
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
