import { PageShell } from '../components/layout/PageShell';
import { RegistrationForm } from '../features/registration/RegistrationForm';
import { useDict } from '../i18n';

export function JoinPage() {
  const d = useDict().form;
  return (
    <PageShell>
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
          <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">{d.page.title}</h1>
          <p className="mt-3 max-w-2xl text-base text-white/90 sm:text-lg">{d.page.intro}</p>
        </div>
      </section>
      <section className="bg-mist pb-14 pt-6 sm:pt-8">
        <div className="mx-auto max-w-3xl px-4">
          <RegistrationForm />
        </div>
      </section>
    </PageShell>
  );
}
