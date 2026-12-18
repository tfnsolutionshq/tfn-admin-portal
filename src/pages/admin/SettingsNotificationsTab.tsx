import { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type {
  AdminNotificationDelivery,
  AdminNotificationTemplate,
  ChannelFlags,
  NotificationChannelsResponse,
  NotificationTemplatePreviewResponse,
} from '@/core/api/settings.types';
import { ApiError } from '@/core/api/types';
import {
  useCreateNotificationTemplateMutation,
  useDeleteNotificationTemplateMutation,
  useNotificationChannelsQuery,
  useNotificationDeliveriesQuery,
  useNotificationTemplateDetailQuery,
  useNotificationTemplatesListQuery,
  usePreviewNotificationTemplateMutation,
  useUpdateNotificationChannelsMutation,
  useUpdateNotificationTemplateMutation,
} from '@/hooks/queries';
import { safeDate } from '@/pages/admin/generalHelpers';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { fDT } from '@/shared/utils/format';

/* ===== Helpers ===== */

function formatTemplateKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function templateDisplayName(t: AdminNotificationTemplate): string {
  return t.label || t.name || formatTemplateKey(t.key);
}

interface NormalizedChannelRow {
  key: string;
  label: string;
  flags: ChannelFlags;
  locked: ChannelFlags;
}

function readChannelEntry(
  rec: Record<string, unknown>,
  ch: 'email' | 'whatsapp' | 'in_app',
): { enabled: boolean; locked: boolean } {
  // 1. Check if `rec.channels` is an array (e.g. ["email", "in_app"] or [{ channel: "email", enabled: true }])
  if (Array.isArray(rec.channels)) {
    const arr = rec.channels as unknown[];
    if (arr.every((x) => typeof x === 'string')) {
      const lower = (arr as string[]).map((s) => s.toLowerCase());
      const lockedArr = Array.isArray(rec.locked_channels)
        ? (rec.locked_channels as unknown[]).map((s) => String(s).toLowerCase())
        : [];
      return { enabled: lower.includes(ch), locked: lockedArr.includes(ch) };
    }
    const found = arr.find(
      (x) =>
        x &&
        typeof x === 'object' &&
        String((x as Record<string, unknown>).channel || (x as Record<string, unknown>).key || '').toLowerCase() === ch,
    ) as Record<string, unknown> | undefined;
    if (found) {
      return {
        enabled: Boolean(found.enabled ?? found.active ?? found.value ?? found.on),
        locked: Boolean(found.locked ?? found.required),
      };
    }
  }

  // 2. Check nested `rec.channels` object (e.g. { email: true, ... } or { email: { enabled: true, locked: false } })
  const nested =
    rec.channels && typeof rec.channels === 'object' && !Array.isArray(rec.channels)
      ? (rec.channels as Record<string, unknown>)
      : null;

  const rawVal =
    nested && ch in nested
      ? nested[ch]
      : ch in rec
        ? rec[ch]
        : `${ch}_enabled` in rec
          ? rec[`${ch}_enabled`]
          : undefined;

  const lockedList = Array.isArray(rec.locked_channels)
    ? (rec.locked_channels as unknown[]).map((s) => String(s).toLowerCase())
    : Array.isArray(rec.required_channels)
      ? (rec.required_channels as unknown[]).map((s) => String(s).toLowerCase())
      : [];

  if (rawVal && typeof rawVal === 'object') {
    const obj = rawVal as Record<string, unknown>;
    return {
      enabled: Boolean(obj.enabled ?? obj.active ?? obj.value ?? obj.on),
      locked: Boolean(obj.locked ?? obj.required) || lockedList.includes(ch),
    };
  }

  if (typeof rawVal === 'boolean' || typeof rawVal === 'number') {
    return { enabled: Boolean(rawVal), locked: lockedList.includes(ch) };
  }

  if (Array.isArray(rec.enabled_channels)) {
    const lower = (rec.enabled_channels as unknown[]).map((s) => String(s).toLowerCase());
    return { enabled: lower.includes(ch), locked: lockedList.includes(ch) };
  }

  return { enabled: false, locked: lockedList.includes(ch) };
}

function parseRowFromRecord(key: string, rec: Record<string, unknown>): NormalizedChannelRow {
  const email = readChannelEntry(rec, 'email');
  const whatsapp = readChannelEntry(rec, 'whatsapp');
  const inApp = readChannelEntry(rec, 'in_app');
  return {
    key,
    label:
      (typeof rec.label === 'string' && rec.label) ||
      (typeof rec.name === 'string' && rec.name) ||
      formatTemplateKey(key),
    flags: {
      email: email.enabled,
      whatsapp: whatsapp.enabled,
      in_app: inApp.enabled,
    },
    locked: {
      email: email.locked,
      whatsapp: whatsapp.locked,
      in_app: inApp.locked,
    },
  };
}

function normalizeChannelMatrix(data: NotificationChannelsResponse | undefined): NormalizedChannelRow[] {
  if (!data || typeof data !== 'object') return [];

  const source =
    (data.templates && typeof data.templates === 'object' ? data.templates : data) as unknown;

  const rows: NormalizedChannelRow[] = [];

  if (Array.isArray(source)) {
    for (const item of source) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const key = String(rec.key || rec.template || rec.id || '');
      if (!key) continue;
      rows.push(parseRowFromRecord(key, rec));
    }
    return rows;
  }

  for (const [key, val] of Object.entries(source as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    rows.push(parseRowFromRecord(key, val as Record<string, unknown>));
  }

  return rows;
}

function deliveryRecipientText(d: AdminNotificationDelivery): { primary: string; secondary: string } {
  if (d.recipient && typeof d.recipient === 'object') {
    return {
      primary: d.recipient.name || d.recipient.email || d.recipient.phone || '—',
      secondary: d.recipient.name ? d.recipient.email || d.recipient.phone || '' : '',
    };
  }
  const str = (typeof d.recipient === 'string' && d.recipient) || d.to || '';
  return {
    primary: d.recipient_name || d.recipient_email || str || '—',
    secondary: d.recipient_name ? d.recipient_email || str : '',
  };
}

function deliveryStatusPill(status: string | null | undefined): string {
  const k = String(status || '').toLowerCase();
  if (k === 'sent' || k === 'delivered' || k === 'completed') return 'Confirmed';
  if (k === 'failed' || k === 'bounced' || k === 'error') return 'Failed';
  if (k === 'queued' || k === 'pending') return 'Pending';
  return k ? k.replace(/^\w/, (c) => c.toUpperCase()) : 'Pending';
}

function slugifyTemplateKey(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s-]+/g, '_');
}

/* ===== Create Template Modal ===== */

function CreateTemplateModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateNotificationTemplateMutation();

  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [description, setDescription] = useState('');
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const next: Record<string, string> = {};
    if (!label.trim()) next.label = 'Enter a template name.';
    if (!key.trim()) next.key = 'Enter a template key (e.g. welcome_email).';
    if (!subject.trim()) next.subject = 'Enter a subject line.';
    if (!body.trim()) next.body = 'Enter a message body.';
    if (Object.keys(next).length) {
      setFieldErrs(next);
      return;
    }

    try {
      await createMut.mutateAsync({
        name: label.trim(),
        key: slugifyTemplateKey(key),
        subject: subject.trim(),
        body: body.trim(),
        description: description.trim() || undefined,
        automatic_enabled: autoEnabled,
      });
      closeOverlays();
      toast(`Template "${label.trim()}" created.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          const cleanKey = k === 'name' ? 'label' : k;
          if (msgs[0]) errs[cleanKey] = msgs[0];
        }
        setFieldErrs(errs);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to create message template.');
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
          <label>Template name</label>
          <input
            className="inp"
            placeholder="e.g. Welcome email"
            value={label}
            onChange={(e) => {
              const v = e.target.value;
              setLabel(v);
              if (!keyTouched) setKey(slugifyTemplateKey(v));
              setFieldErrs((prev) => ({ ...prev, label: '' }));
            }}
          />
          {fieldErrs.label && <span className="emsg">{fieldErrs.label}</span>}
        </div>

        <div className="fld">
          <label>Template key</label>
          <input
            className="inp"
            placeholder="e.g. welcome_email"
            value={key}
            onChange={(e) => {
              setKeyTouched(true);
              setKey(e.target.value);
              setFieldErrs((prev) => ({ ...prev, key: '' }));
            }}
          />
          {fieldErrs.key && <span className="emsg">{fieldErrs.key}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Subject</label>
          <input
            className="inp"
            placeholder="e.g. Welcome to {{programme}} — TFN Academy"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setFieldErrs((prev) => ({ ...prev, subject: '' }));
            }}
          />
          {fieldErrs.subject && <span className="emsg">{fieldErrs.subject}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Message body</label>
          <textarea
            className="inp"
            rows={5}
            placeholder="Hello {{first_name}}, ..."
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setFieldErrs((prev) => ({ ...prev, body: '' }));
            }}
          />
          <small className="muted">
            Use double braces for placeholders, e.g. {'{{first_name}}'}, {'{{programme}}'},{' '}
            {'{{amount}}'}.
          </small>
          {fieldErrs.body && <span className="emsg">{fieldErrs.body}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Description (optional)</label>
          <input
            className="inp"
            placeholder="When this message is sent"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      <label className="chk" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          checked={autoEnabled}
          onChange={(e) => setAutoEnabled(e.target.checked)}
        />
        <span>
          <b>Automatic scheduled sending</b>
          <small>Enable for automated time-based reminders.</small>
        </span>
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
          {createMut.isPending ? 'Creating…' : 'Create template'}
        </button>
      </div>
    </>
  );
}

/* ===== Delete Template Modal ===== */

function DeleteTemplateModal({ template }: { template: AdminNotificationTemplate }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteNotificationTemplateMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(template.id);
      closeOverlays();
      toast(`Deleted template "${templateDisplayName(template)}".`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete template.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to delete <b>{templateDisplayName(template)}</b> (
        <code>{template.key}</code>)? This cannot be undone.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete template'}
        </button>
      </div>
    </>
  );
}

/* ===== Edit Template Modal (with Live Server Preview) ===== */

function EditTemplateModal({ templateId }: { templateId: string }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const detailQ = useNotificationTemplateDetailQuery(templateId);
  const updateMut = useUpdateNotificationTemplateMutation();
  const previewMut = usePreviewNotificationTemplateMutation();

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [autoEnabled, setAutoEnabled] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState(false);
  const [preview, setPreview] = useState<NotificationTemplatePreviewResponse | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    const t = detailQ.data;
    if (!t || hydrated) return;
    setSubject(t.subject || '');
    setBody(t.body || '');
    if (typeof t.automatic_enabled === 'boolean') {
      setAutoEnabled(t.automatic_enabled);
    }
    setHydrated(true);
  }, [detailQ.data, hydrated]);

  if (detailQ.isLoading) {
    return <Loader label="Loading template…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load template.'}</span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => detailQ.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const tpl = detailQ.data;
  if (!tpl) return null;

  const placeholders =
    (Array.isArray(tpl.placeholders) && tpl.placeholders) ||
    (Array.isArray(tpl.available_placeholders) && tpl.available_placeholders) ||
    [];
  const supportsAutomatic =
    typeof tpl.is_scheduled === 'boolean' ? tpl.is_scheduled : true;

  const handlePreview = async () => {
    setFormErr('');
    try {
      const res = await previewMut.mutateAsync({
        id: tpl.id,
        payload: { subject, body },
      });
      setPreview(res);
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to generate preview.');
    }
  };

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const next: Record<string, string> = {};
    if (!subject.trim()) next.subject = 'Enter a subject line.';
    if (!body.trim()) next.body = 'Enter a message body.';
    if (Object.keys(next).length) {
      setFieldErrs(next);
      return;
    }

    try {
      const autoChanged =
        supportsAutomatic && autoEnabled !== Boolean(tpl.automatic_enabled);
      await updateMut.mutateAsync({
        id: tpl.id,
        payload: {
          subject: subject.trim(),
          body: body.trim(),
          ...(autoChanged ? { automatic_enabled: autoEnabled } : {}),
        },
      });
      closeOverlays();
      toast(`Template "${templateDisplayName(tpl)}" saved.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) errs[k] = msgs[0];
        }
        setFieldErrs(errs);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to save template.');
      }
    }
  };

  return (
    <>
      {tpl.description && (
        <p className="muted small" style={{ marginBottom: 12 }}>
          {tpl.description}
        </p>
      )}

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label>Subject</label>
        <input
          className="inp"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            setFieldErrs((prev) => ({ ...prev, subject: '' }));
          }}
        />
        {fieldErrs.subject && <span className="emsg">{fieldErrs.subject}</span>}
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label>Message body</label>
        <textarea
          className="inp"
          rows={6}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setFieldErrs((prev) => ({ ...prev, body: '' }));
          }}
        />
        {fieldErrs.body && <span className="emsg">{fieldErrs.body}</span>}
      </div>

      {placeholders.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <small className="muted" style={{ display: 'block', marginBottom: 6 }}>
            Available placeholders (click to append):
          </small>
          <div className="tagl">
            {placeholders.map((ph) => {
              const token = ph.startsWith('{{') ? ph : `{{${ph}}}`;
              return (
                <button
                  key={ph}
                  type="button"
                  className="tg"
                  style={{ cursor: 'pointer', border: 'none' }}
                  onClick={() => setBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`)}
                >
                  {token}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {supportsAutomatic && (
        <label className="chk" style={{ marginTop: 12 }}>
          <input
            type="checkbox"
            checked={autoEnabled}
            onChange={(e) => setAutoEnabled(e.target.checked)}
          />
          <span>
            <b>Automatic scheduled sending enabled</b>
            <small>Applies to automated reminders (sessions, assignments, expiring holds).</small>
          </span>
        </label>
      )}

      {preview && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 10,
            border: '1px solid var(--line-2)',
            background: 'var(--bg-soft, rgba(59,130,246,.05))',
          }}
        >
          <small className="muted" style={{ display: 'block', marginBottom: 4 }}>
            Rendered preview
          </small>
          <b style={{ display: 'block', marginBottom: 6 }}>
            {preview.rendered_subject || preview.subject || subject}
          </b>
          <div style={{ fontSize: 13, whiteSpace: 'pre-line', lineHeight: 1.55 }}>
            {preview.rendered_body || preview.body || body}
          </div>
        </div>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={previewMut.isPending}
          onClick={handlePreview}
        >
          <Ic name="eye" />
          {previewMut.isPending ? 'Previewing…' : 'Preview'}
        </button>
        <div className="row" style={{ gap: 8, marginLeft: 'auto' }}>
          <button
            type="button"
            className="btn btn-line"
            disabled={updateMut.isPending}
            onClick={closeOverlays}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-brand"
            disabled={updateMut.isPending}
            onClick={handleSave}
          >
            {updateMut.isPending ? 'Saving…' : 'Save template'}
          </button>
        </div>
      </div>
    </>
  );
}

/* ===== Main Settings Notifications Tab ===== */

export function SettingsNotificationsTab() {
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [subTab, setSubTab] = useState<'channels' | 'templates' | 'deliveries'>('channels');

  // Channels state
  const channelsQ = useNotificationChannelsQuery(subTab === 'channels');
  const updateChannelsMut = useUpdateNotificationChannelsMutation();
  const serverRows = useMemo(() => normalizeChannelMatrix(channelsQ.data), [channelsQ.data]);
  const [draftChannels, setDraftChannels] = useState<Record<string, ChannelFlags>>({});

  useEffect(() => {
    if (!serverRows.length) return;
    const map: Record<string, ChannelFlags> = {};
    for (const r of serverRows) {
      map[r.key] = { ...r.flags };
    }
    setDraftChannels(map);
  }, [serverRows]);

  const channelsDirty = useMemo(() => {
    for (const r of serverRows) {
      const d = draftChannels[r.key];
      if (!d) continue;
      if (
        d.email !== r.flags.email ||
        d.whatsapp !== r.flags.whatsapp ||
        d.in_app !== r.flags.in_app
      ) {
        return true;
      }
    }
    return false;
  }, [serverRows, draftChannels]);

  // Templates list state
  const [tplQuery, setTplQuery] = useState('');
  const [debouncedTplQuery, setDebouncedTplQuery] = useState('');
  const [tplSort, setTplSort] = useState('key');
  const [tplPage, setTplPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTplQuery(tplQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [tplQuery]);

  const templatesQ = useNotificationTemplatesListQuery(
    {
      page: tplPage,
      per_page: 10,
      q: debouncedTplQuery || undefined,
      sort: tplSort,
    },
    subTab === 'templates',
  );

  // Delivery log state
  const [delQuery, setDelQuery] = useState('');
  const [debouncedDelQuery, setDebouncedDelQuery] = useState('');
  const [delTemplate, setDelTemplate] = useState('');
  const [delChannel, setDelChannel] = useState('');
  const [delStatus, setDelStatus] = useState('');
  const [delFrom, setDelFrom] = useState('');
  const [delTo, setDelTo] = useState('');
  const [delSort, setDelSort] = useState('-created_at');
  const [delPage, setDelPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedDelQuery(delQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [delQuery]);

  const allTemplatesForFilterQ = useNotificationTemplatesListQuery(
    { per_page: 100, sort: 'key' },
    subTab === 'deliveries',
  );

  const deliveriesQ = useNotificationDeliveriesQuery(
    {
      page: delPage,
      per_page: 10,
      q: debouncedDelQuery || undefined,
      template: delTemplate || undefined,
      channel: delChannel || undefined,
      status: delStatus || undefined,
      from: delFrom || undefined,
      to: delTo || undefined,
      sort: delSort,
    },
    subTab === 'deliveries',
  );

  const templateFilterOptions = useMemo(
    () => [
      { v: '', l: 'All templates' },
      ...(allTemplatesForFilterQ.data?.data || []).map((t) => ({
        v: t.key,
        l: templateDisplayName(t),
      })),
    ],
    [allTemplatesForFilterQ.data],
  );

  const handleSaveChannels = async () => {
    const changedTemplates: Record<string, ChannelFlags> = {};
    for (const r of serverRows) {
      const d = draftChannels[r.key];
      if (!d) continue;
      if (
        d.email !== r.flags.email ||
        d.whatsapp !== r.flags.whatsapp ||
        d.in_app !== r.flags.in_app
      ) {
        changedTemplates[r.key] = {
          email: Boolean(d.email),
          whatsapp: Boolean(d.whatsapp),
          in_app: Boolean(d.in_app),
        };
      }
    }
    if (!Object.keys(changedTemplates).length) return;

    try {
      await updateChannelsMut.mutateAsync({ templates: changedTemplates });
      toast('Notification channels updated.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to save notification channels.',
        'circle-alert',
      );
    }
  };

  const tplRows = templatesQ.data?.data || [];
  const tplMeta = templatesQ.data?.meta;
  const delRows = deliveriesQ.data?.data || [];
  const delMeta = deliveriesQ.data?.meta;

  return (
    <>
      <TabsBar
        tabs={[
          { id: 'channels', label: 'Channels' },
          { id: 'templates', label: 'Message templates' },
          { id: 'deliveries', label: 'Delivery log' },
        ]}
        active={subTab}
        onChange={(id) => setSubTab(id as 'channels' | 'templates' | 'deliveries')}
      />

      {subTab === 'channels' && (
        <Card
          title="Message channels"
          right={
            <button
              type="button"
              className={`btn btn-sm ${channelsDirty ? 'btn-brand' : 'btn-line'}`}
              disabled={!channelsDirty || updateChannelsMut.isPending}
              onClick={handleSaveChannels}
            >
              {updateChannelsMut.isPending ? 'Saving…' : 'Save changes'}
            </button>
          }
        >
          {channelsQ.isLoading ? (
            <Loader label="Loading channel matrix…" />
          ) : channelsQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>
                {(channelsQ.error as Error)?.message || 'Unable to load notification channels.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => channelsQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : serverRows.length === 0 ? (
            <div className="empty">
              <Ic name="bell" />
              <p>No notification templates configured.</p>
            </div>
          ) : (
            <>
              <p className="muted" style={{ marginBottom: 12 }}>
                Choose which channels each automated message is sent through.
              </p>
              <div className="tw">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Template</th>
                      <th className="c">Email</th>
                      <th className="c">WhatsApp</th>
                      <th className="c">In-app</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serverRows.map((row) => {
                      const flags = draftChannels[row.key] || row.flags;
                      return (
                        <tr key={row.key}>
                          <td>
                            <b>{row.label}</b>
                            <small className="sub">{row.key}</small>
                          </td>
                          {(['email', 'whatsapp', 'in_app'] as const).map((ch) => {
                            const isLocked = row.locked[ch];
                            return (
                              <td key={ch} className="c">
                                <button
                                  type="button"
                                  className={`swt ${flags[ch] ? 'on' : ''}`}
                                  disabled={isLocked}
                                  title={
                                    isLocked
                                      ? 'This channel is required and cannot be switched off'
                                      : undefined
                                  }
                                  aria-pressed={flags[ch]}
                                  aria-label={`${row.label} ${ch}`}
                                  onClick={() => {
                                    if (isLocked) return;
                                    setDraftChannels((prev) => ({
                                      ...prev,
                                      [row.key]: {
                                        ...(prev[row.key] || row.flags),
                                        [ch]: !flags[ch],
                                      },
                                    }));
                                  }}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {channelsDirty && (
                <div className="callout warn" style={{ marginTop: 12 }}>
                  <Ic name="triangle-alert" />
                  <span>You have unsaved channel changes.</span>
                </div>
              )}
              <p className="muted small" style={{ marginTop: 10 }}>
                WhatsApp sends use the official Business API when connected.
              </p>
            </>
          )}
        </Card>
      )}

      {subTab === 'templates' && (
        <>
          <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
            <SearchBox
              value={tplQuery}
              onChange={(v) => {
                setTplQuery(v);
                setTplPage(1);
              }}
              placeholder="Search templates"
            />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 165 }}>
                <CustomDropdown
                  value={tplSort}
                  options={[
                    { v: 'key', l: 'Template (A–Z)' },
                    { v: '-key', l: 'Template (Z–A)' },
                    { v: '-updated_at', l: 'Recently updated' },
                  ]}
                  onChange={(v) => {
                    setTplSort(v);
                    setTplPage(1);
                  }}
                />
              </div>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() => openModal('New message template', () => <CreateTemplateModal />)}
              >
                <Ic name="plus" />
                New template
              </button>
            </div>
          </div>

          <Card title="Message templates">
            {templatesQ.isLoading ? (
              <Loader label="Loading message templates…" />
            ) : templatesQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>
                  {(templatesQ.error as Error)?.message || 'Unable to load message templates.'}
                </span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => templatesQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : tplRows.length === 0 ? (
              <div className="empty">
                <Ic name="mail" />
                <p>No message templates match your search.</p>
              </div>
            ) : (
              <>
                <DataTable
                  rows={tplRows}
                  rowKey={(t) => t.id}
                  onRowClick={(t) =>
                    openModal(`Edit template: ${templateDisplayName(t)}`, () => (
                      <EditTemplateModal templateId={t.id} />
                    ))
                  }
                  cols={[
                    {
                      header: 'Template',
                      className: 'nowrap',
                      render: (t) => (
                        <>
                          <b>{templateDisplayName(t)}</b>
                          <small className="sub">{t.key}</small>
                        </>
                      ),
                    },
                    {
                      header: 'Subject & preview',
                      className: 'col-title',
                      render: (t) => (
                        <>
                          <span>{t.subject || '—'}</span>
                          {t.body && (
                            <small className="sub">
                              {t.body.slice(0, 80)}
                              {t.body.length > 80 ? '…' : ''}
                            </small>
                          )}
                        </>
                      ),
                    },
                    {
                      header: 'Updated',
                      className: 'nowrap',
                      render: (t) => (t.updated_at ? fDT(safeDate(t.updated_at)) : '—'),
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (t) => (
                        <div
                          className="row"
                          style={{ justifyContent: 'flex-end', gap: 6 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() =>
                              openModal(`Edit template: ${templateDisplayName(t)}`, () => (
                                <EditTemplateModal templateId={t.id} />
                              ))
                            }
                          >
                            <Ic name="pencil" />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            title={`Delete ${templateDisplayName(t)}`}
                            onClick={() =>
                              openModal(`Delete template`, () => (
                                <DeleteTemplateModal template={t} />
                              ))
                            }
                          >
                            <Ic name="trash-2" />
                          </button>
                        </div>
                      ),
                    },
                  ]}
                />
                <Pagination
                  page={tplMeta?.current_page ?? tplPage}
                  totalPages={Math.max(1, tplMeta?.last_page ?? 1)}
                  totalRows={tplMeta?.total ?? tplRows.length}
                  perPage={10}
                  onPageChange={setTplPage}
                />
              </>
            )}
          </Card>
        </>
      )}

      {subTab === 'deliveries' && (
        <>
          <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
            <SearchBox
              value={delQuery}
              onChange={(v) => {
                setDelQuery(v);
                setDelPage(1);
              }}
              placeholder="Search recipient or subject"
            />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 165 }}>
                <CustomDropdown
                  value={delTemplate}
                  options={templateFilterOptions}
                  onChange={(v) => {
                    setDelTemplate(v);
                    setDelPage(1);
                  }}
                  placeholder="All templates"
                />
              </div>
              <div style={{ minWidth: 135 }}>
                <CustomDropdown
                  value={delChannel}
                  options={[
                    { v: '', l: 'All channels' },
                    { v: 'email', l: 'Email' },
                    { v: 'whatsapp', l: 'WhatsApp' },
                    { v: 'in_app', l: 'In-app' },
                  ]}
                  onChange={(v) => {
                    setDelChannel(v);
                    setDelPage(1);
                  }}
                />
              </div>
              <div style={{ minWidth: 130 }}>
                <CustomDropdown
                  value={delStatus}
                  options={[
                    { v: '', l: 'All statuses' },
                    { v: 'sent', l: 'Sent' },
                    { v: 'delivered', l: 'Delivered' },
                    { v: 'failed', l: 'Failed' },
                    { v: 'queued', l: 'Queued' },
                  ]}
                  onChange={(v) => {
                    setDelStatus(v);
                    setDelPage(1);
                  }}
                />
              </div>
              <input
                type="date"
                className="inp"
                aria-label="From date"
                title="From date"
                style={{ width: 135, height: 34, padding: '4px 8px', fontSize: 12.5 }}
                value={delFrom}
                onChange={(e) => {
                  setDelFrom(e.target.value);
                  setDelPage(1);
                }}
              />
              <input
                type="date"
                className="inp"
                aria-label="To date"
                title="To date"
                style={{ width: 135, height: 34, padding: '4px 8px', fontSize: 12.5 }}
                value={delTo}
                onChange={(e) => {
                  setDelTo(e.target.value);
                  setDelPage(1);
                }}
              />
              <div style={{ minWidth: 145 }}>
                <CustomDropdown
                  value={delSort}
                  options={[
                    { v: '-created_at', l: 'Newest first' },
                    { v: 'created_at', l: 'Oldest first' },
                    { v: 'status', l: 'Status' },
                  ]}
                  onChange={(v) => {
                    setDelSort(v);
                    setDelPage(1);
                  }}
                />
              </div>
            </div>
          </div>

          <Card title="Notification delivery log">
            {deliveriesQ.isLoading ? (
              <Loader label="Loading delivery log…" />
            ) : deliveriesQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>
                  {(deliveriesQ.error as Error)?.message || 'Unable to load delivery log.'}
                </span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => deliveriesQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : delRows.length === 0 ? (
              <div className="empty">
                <Ic name="send" />
                <p>No notification deliveries match the current filters.</p>
              </div>
            ) : (
              <>
                <DataTable
                  rows={delRows}
                  rowKey={(d) => d.id}
                  cols={[
                    {
                      header: 'Recipient',
                      className: 'nowrap',
                      render: (d) => {
                        const r = deliveryRecipientText(d);
                        return (
                          <>
                            <b>{r.primary}</b>
                            {r.secondary && <small className="sub">{r.secondary}</small>}
                          </>
                        );
                      },
                    },
                    {
                      header: 'Template',
                      className: 'nowrap',
                      render: (d) => {
                        const key = d.template_key || d.template || '';
                        return (
                          <>
                            <span>{d.template_name || (key ? formatTemplateKey(key) : '—')}</span>
                            {d.subject && <small className="sub">{d.subject}</small>}
                          </>
                        );
                      },
                    },
                    {
                      header: 'Channel',
                      className: 'nowrap',
                      render: (d) => (
                        <span className="pl mute">
                          {String(d.channel || 'email').replace(/_/g, '-')}
                        </span>
                      ),
                    },
                    {
                      header: 'Status',
                      className: 'nowrap',
                      render: (d) => (
                        <>
                          <Pill
                            status={deliveryStatusPill(d.status)}
                            text={
                              d.status
                                ? String(d.status).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
                                : 'Pending'
                            }
                          />
                          {(d.error_message || d.error) && (
                            <small className="sub" style={{ color: 'var(--bad)' }}>
                              {d.error_message || d.error}
                            </small>
                          )}
                        </>
                      ),
                    },
                    {
                      header: 'Sent',
                      className: 'nowrap',
                      render: (d) => {
                        const ts = d.sent_at || d.created_at;
                        return ts ? fDT(safeDate(ts)) : '—';
                      },
                    },
                  ]}
                />
                <Pagination
                  page={delMeta?.current_page ?? delPage}
                  totalPages={Math.max(1, delMeta?.last_page ?? 1)}
                  totalRows={delMeta?.total ?? delRows.length}
                  perPage={10}
                  onPageChange={setDelPage}
                />
              </>
            )}
          </Card>
        </>
      )}
    </>
  );
}
