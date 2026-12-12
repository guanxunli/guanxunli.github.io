'use client';

import { useLocaleStore } from '@/lib/stores/localeStore';
import { useMessages } from '@/lib/i18n/useMessages';
import { cn } from '@/lib/utils';
import styles from './Layout.module.css';

interface FooterProps {
  lastUpdated?: string;
  lastUpdatedByLocale?: Record<string, string | undefined>;
  defaultLocale?: string;
}

export default function Footer({ lastUpdated, lastUpdatedByLocale, defaultLocale = 'en' }: FooterProps) {
  const locale = useLocaleStore((state) => state.locale);
  const messages = useMessages();

  const resolvedLastUpdated =
    lastUpdatedByLocale?.[locale] ||
    (defaultLocale ? lastUpdatedByLocale?.[defaultLocale] : undefined) ||
    lastUpdated ||
    new Date().toLocaleDateString(locale || 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <footer className={styles.footer}>
      <div className={cn('site-wrap', styles.footerInner)}>
        <p>{messages.footer.lastUpdated}: {resolvedLastUpdated}</p>
        <p>
          <a href="https://github.com/xyjoey/PRISM" target="_blank" rel="noopener noreferrer">
            {messages.footer.builtWithPrism}
          </a>
          <span className="ml-1">🚀</span>
        </p>
      </div>
    </footer>
  );
}
