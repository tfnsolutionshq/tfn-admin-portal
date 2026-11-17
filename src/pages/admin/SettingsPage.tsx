import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { AREAS, CURRENCIES, TIMEZONES } from '@/data/constants';
import type { RolePerm } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';

function NewRoleModal({ onAdd }: { onAdd: (name: string) => void }) {
  const { closeOverlays } = useOverlay();
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  return (
    <>
      <div className="fld">
        <label>Role name</label>
        <input
          className="inp"
          placeholder="e.g. Admissions lead"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <p className="muted small">The new role starts with the Admissions officer permissions.</p>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            if (!name.trim()) {
              setErr('Enter a role name');
              return;
            }
            onAdd(name.trim());
            closeOverlays();
          }}
        >
          Create role
        </button>
      </div>
    </>
  );
}

function EditTemplateModal({ tplName }: { tplName: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [body, setBody] = useState(db.templateBodies[tplName] || '');

  return (
    <>
      <div className="fld">
        <label>Message body</label>
        <textarea
          className="inp"
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>
      <p className="muted small">
        Available placeholders depend on the template, e.g. {'{{first_name}}'}, {'{{programme}}'},{' '}
        {'{{amount}}'}.
      </p>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            updateDb((draft) => {
              draft.templateBodies[tplName] = body;
            });
            logAct('Tochukwu Anyanwu', `edited the "${tplName}" message template`, 'pencil', 'system');
            closeOverlays();
            toast('Template saved');
          }}
        >
          Save template
        </button>
      </div>
    </>
  );
}

export function SettingsPage() {
  const { db, updateDb, logAct } = usePlatformData();
  const { brand, accent, setBrandColor, setAccentColor, resetColors } = useTheme();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState('academy');
  const [notifSub, setNotifSub] = useState('channels');
  const [name, setName] = useState(db.academy.name);
  const [domain, setDomain] = useState(db.academy.domain);
  const [currency, setCurrency] = useState(db.academy.currency);
  const [timezone, setTimezone] = useState(db.academy.timezone);
  const [rolesEdit, setRolesEdit] = useState<Record<string, RolePerm[]>>(() =>
    JSON.parse(JSON.stringify(db.roles))
  );

  const dirtyRoles = JSON.stringify(rolesEdit) !== JSON.stringify(db.roles);

  return (
    <>
      <PageHeader
        title="Settings"
        sub="Configure this academy. These options are what make the platform white-label."
      />

      <TabsBar
        tabs={[
          { id: 'academy', label: 'Academy' },
          { id: 'branding', label: 'Branding' },
          { id: 'roles', label: 'Roles and access' },
          { id: 'notifs', label: 'Notifications' },
          { id: 'integrations', label: 'Integrations' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'academy' && (
        <div className="cols c2">
          <Card
            title="Academy profile"
            right={
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() => {
                  updateDb((draft) => {
                    draft.academy = { ...draft.academy, name, domain, currency, timezone };
                  });
                  logAct('Tochukwu Anyanwu', 'updated academy profile settings', 'settings', 'system');
                  toast('Settings saved');
                }}
              >
                Save
              </button>
            }
          >
            <div className="fgrid">
              <div className="fld">
                <label>Academy name</label>
                <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="fld">
                <label>Custom domain</label>
                <input className="inp" value={domain} onChange={(e) => setDomain(e.target.value)} />
              </div>
              <div className="fld">
                <label>Currency</label>
                <CustomDropdown value={currency} options={CURRENCIES} onChange={setCurrency} />
              </div>
              <div className="fld">
                <label>Time zone</label>
                <CustomDropdown value={timezone} options={TIMEZONES} onChange={setTimezone} />
              </div>
            </div>
          </Card>

          <Card title="Feature modules">
            <p className="muted" style={{ marginBottom: 8 }}>
              Switch modules on or off for this academy. Turning one off hides it from the portals
              and the website.
            </p>
            {(
              [
                ['hub', 'Hub and bookings', 'door-closed'],
                ['corporate', 'Corporate training', 'building-2'],
                ['kids', 'Kids & Teens programmes', 'smile'],
                ['talent', 'Talent directory', 'user-check'],
                ['careers', 'Careers', 'briefcase'],
              ] as [keyof typeof db.flags, string, string][]
            ).map(([k, label, icName]) => (
              <div key={k} className="swrow">
                <Ic name={icName} />
                <b>{label}</b>
                <button
                  type="button"
                  className={`swt ${db.flags[k] ? 'on' : ''}`}
                  aria-pressed={db.flags[k]}
                  aria-label={label}
                  onClick={() => {
                    const next = !db.flags[k];
                    updateDb((draft) => {
                      draft.flags[k] = next;
                    });
                    logAct(
                      'Tochukwu Anyanwu',
                      `${next ? 'enabled' : 'disabled'} the ${k} module`,
                      'settings',
                      'system'
                    );
                    toast(`${k[0].toUpperCase() + k.slice(1)} module ${next ? 'enabled' : 'disabled'}`);
                  }}
                />
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'branding' && (
        <>
          <div className="cols c2">
            <Card title="Logo">
              <p className="muted" style={{ marginBottom: 12 }}>
                Shown in the sidebar and on learner-facing emails.
              </p>
              <div className="logo-row">
                {db.academy.logo ? (
                  <img src={db.academy.logo} alt="Academy logo" className="logo-prev" />
                ) : (
                  <span className="mark">TFN</span>
                )}
                <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                  <Ic name="upload" />
                  {db.academy.logo ? 'Replace logo' : 'Upload logo'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        updateDb((draft) => {
                          draft.academy.logo = String(reader.result);
                        });
                        logAct('Tochukwu Anyanwu', 'uploaded a new academy logo', 'settings', 'system');
                        toast('Logo updated');
                      };
                      reader.readAsDataURL(f);
                    }}
                  />
                </label>
                {db.academy.logo && (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      updateDb((draft) => {
                        draft.academy.logo = null;
                      });
                      toast('Logo removed');
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </Card>

            <Card title="Brand colours">
              <p className="muted">
                Each academy on the platform gets its own look. Changes apply instantly in all three
                portals.
              </p>
              <div className="colrow">
                <label htmlFor="c-brand">Primary</label>
                <input
                  type="color"
                  id="c-brand"
                  value={brand || '#1F4FE0'}
                  onChange={(e) => setBrandColor(e.target.value)}
                />
                <span>{brand || '#1F4FE0'}</span>
              </div>
              <div className="colrow">
                <label htmlFor="c-accent">Secondary</label>
                <input
                  type="color"
                  id="c-accent"
                  value={accent || '#FF7A1A'}
                  onChange={(e) => setAccentColor(e.target.value)}
                />
                <span>{accent || '#FF7A1A'}</span>
              </div>
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => {
                  resetColors();
                  toast('TFN colours restored');
                }}
              >
                Reset to TFN colours
              </button>
            </Card>
          </div>

          <div className="cols c2">
            <Card title="Preview">
              <div className="prevb">
                {db.academy.logo ? (
                  <img src={db.academy.logo} alt="" className="logo-prev" />
                ) : (
                  <span className="mark">TFN</span>
                )}
                <b>{db.academy.name}</b>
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

      {tab === 'roles' && (
        <Card
          title="Roles and access"
          right={
            <div className="row">
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() =>
                  openModal('Create a custom role', () => (
                    <NewRoleModal
                      onAdd={(roleName) => {
                        setRolesEdit((prev) => ({
                          ...prev,
                          [roleName]: JSON.parse(JSON.stringify(prev['Admissions officer'])),
                        }));
                        toast('Role added — remember to save changes');
                      }}
                    />
                  ))
                }
              >
                <Ic name="plus" />
                Create custom role
              </button>
              <button
                type="button"
                className={`btn btn-sm ${dirtyRoles ? 'btn-brand' : 'btn-line'}`}
                onClick={() => {
                  updateDb((draft) => {
                    draft.roles = JSON.parse(JSON.stringify(rolesEdit));
                  });
                  logAct('Tochukwu Anyanwu', 'updated role permissions', 'shield-check', 'system');
                  toast('Permissions saved');
                }}
              >
                Save changes
              </button>
            </div>
          }
        >
          <p className="muted" style={{ marginBottom: 14 }}>
            Set Read, Write and Delete separately for each area. Facilitators and students are scoped
            automatically to their own cohorts.
          </p>
          <div className="tw">
            <table className="tbl matrix">
              <thead>
                <tr>
                  <th>Role</th>
                  {AREAS.map((a) => (
                    <th key={a} className="c" colSpan={3}>
                      {a}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th />
                  {AREAS.map((a) => (
                    <>
                      <th key={`${a}-r`} className="c">
                        R
                      </th>
                      <th key={`${a}-w`} className="c">
                        W
                      </th>
                      <th key={`${a}-d`} className="c">
                        D
                      </th>
                    </>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(rolesEdit).map(([rName, perms]) => (
                  <tr key={rName}>
                    <td>
                      <b>{rName}</b>
                    </td>
                    {perms.map((p, i) =>
                      (['r', 'w', 'd'] as const).map((k) => (
                        <td key={`${i}-${k}`} className="c">
                          <button
                            type="button"
                            className={`tick sm ${p[k] ? 'on' : ''}`}
                            aria-label={`${rName} ${AREAS[i]} ${k}`}
                            aria-pressed={Boolean(p[k])}
                            onClick={() => {
                              setRolesEdit((prev) => {
                                const next = JSON.parse(JSON.stringify(prev)) as Record<
                                  string,
                                  RolePerm[]
                                >;
                                next[rName][i][k] = next[rName][i][k] ? 0 : 1;
                                if (k === 'd' && next[rName][i][k]) next[rName][i].w = 1;
                                if (k === 'w' && !next[rName][i][k]) next[rName][i].d = 0;
                                return next;
                              });
                            }}
                          >
                            {p[k] ? <Ic name="check" /> : null}
                          </button>
                        </td>
                      ))
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {dirtyRoles && (
            <div className="callout warn" style={{ marginTop: 14 }}>
              <Ic name="triangle-alert" />
              <span>You have unsaved permission changes.</span>
            </div>
          )}
        </Card>
      )}

      {tab === 'notifs' && (
        <>
          <TabsBar
            tabs={[
              { id: 'channels', label: 'Channels' },
              { id: 'templates', label: 'Message templates' },
            ]}
            active={notifSub}
            onChange={setNotifSub}
          />
          {notifSub === 'channels' ? (
            <Card title="Message channels">
              <p className="muted" style={{ marginBottom: 12 }}>
                Choose where each message is sent.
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
                    {db.templates.map(([tplName, ch], i) => (
                      <tr key={tplName}>
                        <td>
                          <b>{tplName}</b>
                        </td>
                        {ch.map((x, j) => (
                          <td key={j} className="c">
                            <button
                              type="button"
                              className={`swt ${x ? 'on' : ''}`}
                              aria-pressed={Boolean(x)}
                              aria-label={`${tplName} ${['email', 'WhatsApp', 'in-app'][j]}`}
                              onClick={() =>
                                updateDb((draft) => {
                                  draft.templates[i][1][j] = draft.templates[i][1][j] ? 0 : 1;
                                })
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small" style={{ marginTop: 10 }}>
                WhatsApp sends use the official Business API when connected.
              </p>
            </Card>
          ) : (
            <Card title="Message templates">
              <p className="muted" style={{ marginBottom: 12 }}>
                Edit the wording sent for each message. Placeholders like {'{{first_name}}'} are
                filled in automatically.
              </p>
              <DataTable
                rows={db.templates.map((t) => t[0])}
                rowKey={(n) => n}
                cols={[
                  { header: 'Template', render: (n) => <b>{n}</b> },
                  {
                    header: 'Preview',
                    render: (n) => (
                      <small className="sub">{(db.templateBodies[n] || '').slice(0, 70)}...</small>
                    ),
                  },
                  {
                    header: '',
                    className: 'ra',
                    render: (n) => (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() =>
                          openModal(`Edit message: ${n}`, () => <EditTemplateModal tplName={n} />)
                        }
                      >
                        <Ic name="pencil" />
                        Edit
                      </button>
                    ),
                  },
                ]}
              />
            </Card>
          )}
        </>
      )}

      {tab === 'integrations' && (
        <div className="grid3">
          {db.integrations.map(([intName, desc, on], i) => (
            <section key={intName} className="card">
              <div className="ch">
                <h3>{intName}</h3>
                <Pill status={on ? 'Active' : 'Draft'} text={on ? 'Connected' : 'Not connected'} />
              </div>
              <p className="muted" style={{ marginBottom: 14 }}>
                {desc}
              </p>
              <button
                type="button"
                className={`btn ${on ? 'btn-line' : 'btn-brand'} btn-sm`}
                onClick={() => {
                  const next = !on;
                  updateDb((draft) => {
                    draft.integrations[i][2] = next;
                  });
                  logAct(
                    'Tochukwu Anyanwu',
                    `${next ? 'connected' : 'disconnected'} ${intName}`,
                    'settings',
                    'system'
                  );
                  toast(`${intName} ${next ? 'connected' : 'disconnected'}`);
                }}
              >
                {on ? 'Disconnect' : 'Connect'}
              </button>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

