import { Link } from 'react-router-dom';
import { Ic } from '@/shared/components/Icon';
import { BareShell } from '@/shared/components/layout/BareShell';

export function NotFoundPage() {
  return (
    <BareShell>
      <div className="bare-c">
        <span className="mark big">TFN</span>
        <h1>Page not found</h1>
        <p className="muted" style={{ marginTop: 8, marginBottom: 20 }}>
          The page you are looking for does not exist or has been moved.
        </p>
        <Link className="btn btn-brand" to="/">
          <Ic name="arrow-left" />
          Back to portal sign-in
        </Link>
      </div>
    </BareShell>
  );
}

