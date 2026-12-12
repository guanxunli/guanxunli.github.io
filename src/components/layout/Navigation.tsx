'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import type { SiteConfig } from '@/lib/config';
import { useLocaleStore } from '@/lib/stores/localeStore';
import { useMessages } from '@/lib/i18n/useMessages';
import type { I18nRuntimeConfig } from '@/types/i18n';
import styles from './Layout.module.css';

interface NavigationProps {
  items: SiteConfig['navigation'];
  siteTitle: string;
  enableOnePageMode?: boolean;
  i18n: I18nRuntimeConfig;
  itemsByLocale?: Record<string, SiteConfig['navigation']>;
  siteTitleByLocale?: Record<string, string>;
}

function ProbabilityMark() {
  return (
    <svg
      aria-hidden="true"
      className={styles.symbol}
      viewBox="0 0 38 32"
      width="38"
      height="32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
    >
      <path d="M1 28 C9 28 10 4 17 4 S24 28 37 28" />
      <path d="M1 27 C10 27 11.25 5.4 18 5.4 S24.8 27 37 27" />
      <path d="M1 26 C11 26 12.5 6.8 19 6.8 S25.6 26 37 26" />
      <path d="M1 25 C12 25 13.75 8.2 20 8.2 S26.4 25 37 25" />
      <path d="M1 24 C13 24 15 9.6 21 9.6 S27.2 24 37 24" />
      <path d="M1 23 C14 23 16.25 11 22 11 S28 23 37 23" />
      <path d="M1 22 C15 22 17.5 12.4 23 12.4 S28.8 22 37 22" />
    </svg>
  );
}

export default function Navigation({
  items,
  siteTitle,
  enableOnePageMode,
  i18n,
  itemsByLocale,
  siteTitleByLocale,
}: NavigationProps) {
  const pathname = usePathname();
  const locale = useLocaleStore((state) => state.locale);
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  const [activeHash, setActiveHash] = useState('');
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const resolvedLocale = i18n.enabled ? locale : i18n.defaultLocale;
  const effectiveItems = itemsByLocale?.[resolvedLocale] || itemsByLocale?.[i18n.defaultLocale] || items;
  const effectiveSiteTitle = siteTitleByLocale?.[resolvedLocale] || siteTitleByLocale?.[i18n.defaultLocale] || siteTitle;

  useEffect(() => {
    if (!open) return;

    const mobile = window.matchMedia('(max-width: 760px)');
    const close = () => setOpen(false);
    const dismissOutside = (event: Event) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        menuRef.current?.focus();
      }
    };

    if (menuRef.current?.matches(':focus-visible')) {
      navRef.current?.querySelector<HTMLAnchorElement>('#navigation a')?.focus();
    }
    mobile.addEventListener('change', close);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      mobile.removeEventListener('change', close);
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!enableOnePageMode) return;

    const handleHashChange = () => setActiveHash(window.location.hash);
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);

    const visibleSections = new Set<string>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleSections.add(entry.target.id);
        else visibleSections.delete(entry.target.id);
      }

      const firstVisible = effectiveItems.find(
        (item) => item.type === 'page' && visibleSections.has(item.target)
      );
      if (firstVisible) setActiveHash(`#${firstVisible.target}`);
    }, { rootMargin: '-20% 0px -60% 0px' });

    effectiveItems.forEach((item) => {
      if (item.type !== 'page') return;
      const element = document.getElementById(item.target);
      if (element) observer.observe(element);
    });

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      observer.disconnect();
    };
  }, [enableOnePageMode, effectiveItems, pathname]);

  const MenuIcon = open ? X : Menu;

  return (
    <header className={styles.header}>
      <nav ref={navRef} className={cn('site-wrap', styles.nav)}>
        <Link href="/" className={styles.brand} onClick={() => setOpen(false)}>
          <ProbabilityMark />
          {effectiveSiteTitle}
        </Link>
        <div id="navigation" className={cn(styles.links, open && styles.open)}>
          {effectiveItems.map((item) => {
            if (item.type === 'link') {
              return (
                <a
                  key={item.target}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                >
                  {item.title}
                  <ArrowUpRight size={15} strokeWidth={1.65} aria-hidden="true" />
                </a>
              );
            }

            const hashLink = enableOnePageMode && item.type === 'page';
            const active = hashLink
              ? activeHash === `#${item.target}` || (!activeHash && item.target === 'about')
              : item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

            return (
              <Link
                key={item.target}
                href={hashLink ? `/#${item.target}` : item.href}
                aria-current={active ? 'page' : undefined}
                prefetch
                onClick={() => {
                  setOpen(false);
                  if (hashLink) setActiveHash(`#${item.target}`);
                }}
              >
                {item.title}
              </Link>
            );
          })}
        </div>
        <ThemeToggle className={styles.mode} />
        <button
          ref={menuRef}
          type="button"
          className={styles.menu}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => setOpen(!open)}
        >
          <span className="sr-only">{messages.navigation.openMainMenu}</span>
          <MenuIcon size={22} strokeWidth={1.65} aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
