import { LegalDocumentPage } from '../components/sections/LegalDocument';
import { useDict } from '../i18n';

export function PrivacyPage() {
  return <LegalDocumentPage doc={useDict().legal.privacy} />;
}
