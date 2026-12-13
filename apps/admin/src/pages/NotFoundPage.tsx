import { Link } from 'react-router';
import { useDict } from '../i18n';
import { EmptyState, linkButtonClass } from '../components/ui';

export default function NotFoundPage() {
  const d = useDict();
  return (
    <div className="space-y-4">
      <EmptyState message={d.common.pageNotFound} />
      <Link to="/" className={linkButtonClass}>
        {d.nav.dashboard}
      </Link>
    </div>
  );
}
