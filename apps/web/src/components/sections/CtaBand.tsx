import type { ReactNode } from 'react';
import { Container } from '../ui/Container';
import { TypeText } from '../ui/TypeText';

/** Appel à l'action final (bandeau marine). */
export function CtaBand({
  title,
  text,
  note,
  children,
  id,
}: {
  title: string;
  text?: string;
  note?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className="hero-bg text-white">
      <Container className="py-16 text-center sm:py-20">
        <div data-reveal>
          <h2
            id={id}
            className="mx-auto max-w-3xl text-3xl font-semibold leading-tight text-white sm:text-4xl"
          >
            <TypeText text={title} />
          </h2>
          <span className="gold-rule mx-auto mt-5" aria-hidden="true" />
          {text ? <p className="mx-auto mt-6 max-w-2xl text-lg text-white/85">{text}</p> : null}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">{children}</div>
          {note ? <p className="mx-auto mt-8 max-w-xl text-sm text-white/70">{note}</p> : null}
        </div>
      </Container>
    </section>
  );
}
