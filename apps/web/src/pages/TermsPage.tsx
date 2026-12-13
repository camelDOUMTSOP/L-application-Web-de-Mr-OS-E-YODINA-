import { LegalDocumentPage } from '../components/sections/LegalDocument';
import { useDict } from '../i18n';

export function TermsPage() {
  return <LegalDocumentPage doc={useDict().legal.terms} />;
}
