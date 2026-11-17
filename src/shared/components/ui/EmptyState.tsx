import { Ic } from '../Icon';

export function EmptyState({
  title,
  text,
  icon = 'inbox',
}: {
  title: string;
  text?: string;
  icon?: string;
}) {
  return (
    <div className="empty">
      <Ic name={icon} />
      <b>{title}</b>
      {text && <p>{text}</p>}
    </div>
  );
}

