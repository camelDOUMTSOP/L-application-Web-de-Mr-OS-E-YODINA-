import { PageShell } from '../components/layout/PageShell';
import { PAGE_PHOTOS } from '../config/photos';
import { ContactList } from '../components/layout/ContactList';
import { Container } from '../components/ui/Container';
import { PageHero } from '../components/ui/PageHero';
import { ContactForm } from '../features/contact/ContactForm';
import { useDict } from '../i18n';

export function ContactPage() {
  const c = useDict().contact;
  return (
    <PageShell>
      <PageHero photos={PAGE_PHOTOS.contact} eyebrow={c.hero.eyebrow} title={c.hero.title} lead={c.hero.lead} />
      <div className="bg-mist py-14 sm:py-20">
        <Container className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <section
            aria-labelledby="contact-details"
            className="self-start rounded-[var(--radius-card)] bg-navy p-5 text-white shadow-card sm:p-8"
          >
            <h2 id="contact-details" className="text-2xl font-semibold text-white">
              {c.details.title}
            </h2>
            <span className="gold-rule mt-4" aria-hidden="true" />
            <p className="mt-4 text-white/80">{c.details.lead}</p>
            <ContactList tone="dark" className="mt-5" />
          </section>
          <section
            aria-labelledby="contact-form-title"
            className="rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-card sm:p-8"
          >
            <h2 id="contact-form-title" className="text-2xl font-semibold">
              {c.form.title}
            </h2>
            <span className="gold-rule mt-4" aria-hidden="true" />
            <p className="mb-6 mt-4 text-ink-soft">{c.form.lead}</p>
            <ContactForm />
          </section>
        </Container>
      </div>
    </PageShell>
  );
}
