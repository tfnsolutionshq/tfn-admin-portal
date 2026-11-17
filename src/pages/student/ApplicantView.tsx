import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { BANK, COURSE_FEE } from '@/data/constants';
import { getCohort, getProg, getStudent, openCohorts, progTitle, seatsLeft } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { fD, ngn } from '@/shared/utils/format';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ApplicantView() {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const student = getStudent(db, ids.stu)!;
  const enrol = db.enrols.find((x) => x.sid === ids.stu && x.status === 'Awaiting payment');
  const [appliedCode, setAppliedCode] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [codeErr, setCodeErr] = useState('');
  const [prefCohort, setPrefCohort] = useState(
    enrol ? enrol.preferredCohort || openCohorts(db, enrol.prog)[0]?.id || '' : ''
  );

  if (!enrol) return null;
  const prog = getProg(db, enrol.prog)!;
  const claim = db.payments.find(
    (x) => x.sid === ids.stu && x.status === 'Awaiting confirmation'
  );
  const cos = openCohorts(db, enrol.prog);

  const discountObj = appliedCode
    ? db.discounts.find((d) => d.code === appliedCode && d.status === 'Active')
    : undefined;
  const disc = discountObj
    ? discountObj.pct
      ? Math.round((COURSE_FEE * discountObj.pct) / 100)
      : Math.min(discountObj.flat || 0, COURSE_FEE)
    : 0;
  const due = COURSE_FEE - disc;
  const left = enrol.hold
    ? Math.max(0, Math.round((enrol.hold.getTime() - Date.now()) / 60000))
    : 0;

  const steps: [string, 'done' | 'cur' | ''][] = [
    ['Application received', 'done'],
    ['Payment', 'cur'],
    ['Cohort', ''],
    ['Start learning', ''],
  ];

  const handleApplyCode = () => {
    const code = codeInput.trim().toUpperCase();
    if (!code) {
      setCodeErr('Enter a code');
      return;
    }
    const d = db.discounts.find((x) => x.code === code && x.status === 'Active');
    if (!d) {
      setCodeErr("That code isn't valid or has expired");
      return;
    }
    if (d.type === 'scholarship' && d.owner && d.owner !== student.email) {
      setCodeErr('That code is issued to a different applicant');
      return;
    }
    setAppliedCode(code);
    setCodeInput('');
    setCodeErr('');
    toast(`${code} applied: ${d.label}`);
  };

  const handleRenewHold = () => {
    updateDb((draft) => {
      const target = draft.enrols.find((x) => x.id === enrol.id);
      if (target) target.hold = new Date(Date.now() + 30 * 60000);
    });
    toast('Seat hold renewed for 30 minutes');
  };

  const handlePayOnline = () => {
    let placedCohortName = '';
    updateDb((draft) => {
      const target = draft.enrols.find((x) => x.id === enrol.id);
      if (!target) return;
      target.status = 'Paid';
      target.paid = true;
      target.hold = undefined;
      if (appliedCode) {
        const d = draft.discounts.find((x) => x.code === appliedCode);
        if (d) d.uses += 1;
      }
      draft.payments.unshift({
        id: `PAY-${3910 + draft.payments.length}`,
        sid: ids.stu,
        prog: target.prog,
        amount: due,
        discount: disc,
        code: appliedCode,
        method: 'Online',
        status: 'Confirmed',
        at: new Date(),
        ref: `TFN-${Math.floor(70000 + Math.random() * 9999)}`,
      });
      const c = prefCohort ? getCohort(draft, prefCohort) : undefined;
      if (c && seatsLeft(draft, c) > 0) {
        target.cohort = c.id;
        target.status = 'Active';
        placedCohortName = c.name;
      }
    });
    logAct(student.name, `paid for ${progTitle(db, enrol.prog)} online`, 'wallet', 'payment');
    toast(
      placedCohortName
        ? `Payment confirmed. You are in ${placedCohortName}!`
        : 'Payment confirmed. Admissions will place you in a cohort.'
    );
  };

  const handlePayTransfer = () => {
    updateDb((draft) => {
      draft.payments.unshift({
        id: `PAY-${3910 + draft.payments.length}`,
        sid: ids.stu,
        prog: enrol.prog,
        amount: due,
        discount: disc,
        code: appliedCode,
        method: 'Bank transfer',
        status: 'Awaiting confirmation',
        at: new Date(),
        ref: `TFN-${enrol.id.slice(-5).toUpperCase()}`,
      });
    });
    logAct(
      student.name,
      `reported a bank transfer for ${progTitle(db, enrol.prog)}`,
      'banknote',
      'payment'
    );
    toast('Thanks. We will confirm your transfer shortly.');
  };

  const handlePayCash = () => {
    updateDb((draft) => {
      draft.payments.unshift({
        id: `PAY-${3910 + draft.payments.length}`,
        sid: ids.stu,
        prog: enrol.prog,
        amount: due,
        discount: disc,
        code: appliedCode,
        method: 'Cash',
        status: 'Awaiting confirmation',
        at: new Date(),
        ref: `TFN-${enrol.id.slice(-5).toUpperCase()}`,
      });
    });
    logAct(
      student.name,
      `chose to pay cash at the office for ${progTitle(db, enrol.prog)}`,
      'banknote',
      'payment'
    );
    toast('Noted. Pay at the TFN Hub front desk; your seat is held until then.');
  };

  const selectedCohortObj = prefCohort ? getCohort(db, prefCohort) : undefined;

  return (
    <>
      <PageHeader title="Your application" sub={`${prog.name} · almost there`} />

      <div className="stepsx">
        {steps.map(([label, cls], i) => (
          <div key={label} className={`sx ${cls}`}>
            <span>{cls === 'done' ? <Ic name="check" /> : i + 1}</span>
            <b>{label}</b>
          </div>
        ))}
      </div>

      <div className="cols c2">
        <Card title="Pay for your course">
          {claim ? (
            <div className="callout ok">
              <Ic name="clock" />
              <span>
                <b>We are confirming your transfer.</b> Reference {claim.ref}. This usually takes a
                few hours. You'll be notified here.
              </span>
            </div>
          ) : (
            <>
              <div className="costbox">
                <div>
                  <span className="muted">Programme</span>
                  <b>{prog.name}</b>
                </div>
                <div>
                  <span className="muted">Course fee</span>
                  <b>{ngn(COURSE_FEE)}</b>
                </div>
                {disc > 0 && (
                  <>
                    <div>
                      <span className="muted">Discount ({appliedCode})</span>
                      <b style={{ color: 'var(--ok)' }}>−{ngn(disc)}</b>
                    </div>
                    <div>
                      <span className="muted">Total due</span>
                      <b>{ngn(due)}</b>
                    </div>
                  </>
                )}
              </div>

              {!appliedCode && (
                <>
                  <div className="row" style={{ margin: '12px 0' }}>
                    <input
                      className="inp sm"
                      placeholder="Have a discount or scholarship code?"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      aria-label="Discount code"
                      style={{ flex: 1 }}
                    />
                    <button type="button" className="btn btn-line btn-sm" onClick={handleApplyCode}>
                      Apply
                    </button>
                  </div>
                  {codeErr && <span className="emsg">{codeErr}</span>}
                </>
              )}

              {left > 0 ? (
                <div className="callout">
                  <Ic name="timer" />
                  <span>
                    Your seat is held for <b>{left} more minutes</b>.
                  </span>
                </div>
              ) : (
                <div className="callout warn">
                  <Ic name="triangle-alert" />
                  <span>
                    Your seat hold expired.{' '}
                    <button type="button" className="linkbtn" onClick={handleRenewHold}>
                      Renew the hold
                    </button>
                  </span>
                </div>
              )}

              <div className="row" style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-brand" onClick={handlePayOnline}>
                  <Ic name="lock" />
                  Pay {ngn(due)} online
                </button>
                <button type="button" className="btn btn-line" onClick={handlePayTransfer}>
                  I paid by bank transfer
                </button>
                <button type="button" className="btn btn-line" onClick={handlePayCash}>
                  I will pay cash at the office
                </button>
              </div>

              <p className="muted small" style={{ marginTop: 12 }}>
                Bank transfer: {BANK.bank}, {BANK.name}, {BANK.no}. Use narration TFN-
                {enrol.id.slice(-5).toUpperCase()}.
              </p>
              <p className="muted small">Prototype: online payment is simulated.</p>
            </>
          )}
        </Card>

        <Card title="Choose your cohort">
          {cos.length ? (
            <>
              <p className="muted" style={{ marginBottom: 12 }}>
                Pick the cohort you prefer. Admissions confirms placement and you keep your seat.
              </p>
              <CustomDropdown
                value={prefCohort}
                options={cos.map((c) => ({
                  v: c.id,
                  l: c.name,
                  r: `${seatsLeft(db, c)} seats left`,
                }))}
                onChange={(v) => {
                  setPrefCohort(v);
                  updateDb((draft) => {
                    const target = draft.enrols.find((x) => x.id === enrol.id);
                    if (target) target.preferredCohort = v;
                  });
                }}
                placeholder="Choose a cohort"
              />
              {selectedCohortObj && (
                <div className="callout" style={{ marginTop: 12 }}>
                  <Ic name="calendar-days" />
                  <span>
                    {selectedCohortObj.mode} · starts {fD(selectedCohortObj.start)} ·{' '}
                    {selectedCohortObj.days.map((d) => DOW[d]).join(', ')} at{' '}
                    {String(selectedCohortObj.hour).padStart(2, '0')}:00
                  </span>
                </div>
              )}
            </>
          ) : (
            <p className="muted">
              No open cohort for this programme yet. Admissions will place you in the next one.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}

