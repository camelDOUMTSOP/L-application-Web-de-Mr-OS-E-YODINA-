import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router';
import { DEFAULT_LOCALE } from '@yodina/shared';
import { I18nProvider, isLocale } from '../i18n';
import { notFoundRoute, routes } from './routes';

function LocaleLayout() {
  const { lang } = useParams();
  if (!isLocale(lang)) return <Navigate to={`/${DEFAULT_LOCALE}`} replace />;
  return (
    <I18nProvider locale={lang}>
      <Routes>
        {routes.map((r) => (
          <Route key={r.path || 'home'} path={r.path || undefined} index={!r.path} element={<r.element />} />
        ))}
        <Route path="*" element={<notFoundRoute.element />} />
      </Routes>
    </I18nProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={`/${DEFAULT_LOCALE}`} replace />} />
        <Route path="/:lang/*" element={<LocaleLayout />} />
        <Route path="*" element={<Navigate to={`/${DEFAULT_LOCALE}`} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
