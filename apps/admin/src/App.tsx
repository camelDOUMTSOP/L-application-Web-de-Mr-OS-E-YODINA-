import { Route, Routes } from 'react-router';
import { useSession } from './session';
import Layout from './components/Layout';
import { DeniedScreen } from './components/Denied';
import { Loading } from './components/ui';
import DashboardPage from './pages/DashboardPage';
import MembersPage from './pages/MembersPage';
import MemberDetailPage from './pages/MemberDetailPage';
import MessagesPage from './pages/MessagesPage';
import TestimonialsPage from './pages/TestimonialsPage';
import FinancePage from './pages/FinancePage';
import ContentsPage from './pages/ContentsPage';
import CommunityPage from './pages/CommunityPage';
import RepresentativesPage from './pages/RepresentativesPage';
import AuditPage from './pages/AuditPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const { phase, retry } = useSession();
  if (phase === 'loading')
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loading />
      </div>
    );
  if (phase === 'denied') return <DeniedScreen variant="denied" />;
  if (phase === 'unavailable') return <DeniedScreen variant="unavailable" onRetry={retry} />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="members" element={<MembersPage />} />
        <Route path="members/:id" element={<MemberDetailPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="testimonials" element={<TestimonialsPage />} />
        <Route path="contents" element={<ContentsPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="representatives" element={<RepresentativesPage />} />
        <Route path="finance" element={<FinancePage />} />
        <Route path="audit" element={<AuditPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
