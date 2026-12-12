import { useMessages } from '@/lib/i18n/useMessages';
import styles from './Home.module.css';

// Match topics rather than list positions so icons follow edits and reordering.
function symbolFor(topic: string) {
  if (/testing/i.test(topic)) {
    return <path d="M2 19q4 0 5-8t5 0 5 0 5-8M2 14h2m4 0h2m4 0h2m4 0h2" />;
  }
  if (/watermark/i.test(topic)) {
    return <path d="M4 15c0-5 1-11 8-11s8 6 8 10M7 19c2-3-1-12 5-12s4 6 6 11M10 21c3-3 1-11 2-11 2 0 0 6 3 10" />;
  }
  if (/markov|mcmc/i.test(topic)) {
    return (
      <>
        <path d="m5 16 3-9 7 10 4-10" />
        <g fill="var(--background)">
          <circle cx="5" cy="16" r="2.4" />
          <circle cx="8" cy="7" r="2.4" />
          <circle cx="15" cy="17" r="2.4" />
          <circle cx="19" cy="7" r="2.4" />
        </g>
      </>
    );
  }
  if (/rna|dna/i.test(topic)) {
    return <path d="M7 3c0 11 10 7 10 18M17 3c0 11-10 7-10 18M8 6h8M8 18h8M10 10h4m-4 4h4" />;
  }
  if (/microbiom/i.test(topic)) {
    return (
      <>
        <circle cx="12" cy="12" r="9.2" />
        <circle cx="9.5" cy="9.5" r="2.3" />
        <circle cx="16.2" cy="13.6" r="1.45" />
        <path d="M11 16l-2 1m6-10v1" />
      </>
    );
  }
  return <path d="M4 19V9m5 10V4m5 15v-6m5 6V6M2 19h20" />;
}

export default function ResearchInterests({ items }: { items: string[] }) {
  const messages = useMessages();

  return (
    <section className={styles.research}>
      <h2 className={styles.heading}>{messages.profile.researchInterests}</h2>
      <ul>
        {items.map((item, index) => (
          <li key={index}>
            <svg
              aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"
              fill="none" stroke="currentColor" strokeWidth="1.45"
              strokeLinecap="round" strokeLinejoin="round"
            >
              {symbolFor(item)}
            </svg>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
