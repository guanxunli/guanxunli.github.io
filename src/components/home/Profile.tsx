'use client';

import { useState, useEffect, useLayoutEffect, useRef, useId, type ReactNode } from 'react';
import Image from 'next/image';
import { AcademicCapIcon, HeartIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { Github, Linkedin, Mail, MapPin, Pin } from 'lucide-react';
import type { SiteConfig } from '@/lib/config';
import { useMessages } from '@/lib/i18n/useMessages';
import { cn } from '@/lib/utils';
import ProbabilitySurface from './ProbabilitySurface';
import styles from './Profile.module.css';

// Custom ORCID icon component
const OrcidIcon = ({ className }: { className?: string }) => (
    <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
    >
        <path d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z" />
    </svg>
);

interface ProfileProps {
  author: SiteConfig['author'];
  social: SiteConfig['social'];
  features: SiteConfig['features'];
}

type Contact = 'email' | 'location';
type PopupState = { contact: Contact; pinned: boolean } | null;

interface PopoverProps {
  contact: Contact;
  label: string;
  title: string;
  popup: PopupState;
  setPopup: (state: PopupState) => void;
  children: ReactNode;
}

function ContactPopover({ contact, label, title, popup, setPopup, children }: PopoverProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const messages = useMessages();
  const open = popup?.contact === contact;
  const pinned = open && popup.pinned;
  const Icon = contact === 'email' ? Mail : MapPin;

  useLayoutEffect(() => {
    const button = trigger.current;
    const panel = tip.current;
    if (!open || !panel || !button) return;

    const align = () => {
      const rect = button.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const left = Math.max(14, Math.min(center - panel.offsetWidth / 2, document.documentElement.clientWidth - panel.offsetWidth - 14));
      panel.style.left = `${left - rect.left}px`;

      const above = rect.top - (document.querySelector('header')?.offsetHeight ?? 0) - 10;
      const below = window.innerHeight - rect.bottom - 10;
      const flip = below < panel.scrollHeight && above > below;
      panel.toggleAttribute('data-above', flip);
      panel.style.maxHeight = `${Math.max(0, flip ? above : below)}px`;
    };
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !button.parentElement?.contains(event.target)) setPopup(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (panel.contains(document.activeElement)) button.focus();
      setPopup(null);
    };

    align();
    window.addEventListener('resize', align);
    window.addEventListener('scroll', align, { passive: true });
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('resize', align);
      window.removeEventListener('scroll', align);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open, pinned, setPopup]);

  return (
    <div
      className={styles.popover}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && !popup?.pinned) setPopup({ contact, pinned: false });
      }}
      onPointerLeave={() => {
        if (open && !pinned && !tip.current?.contains(document.activeElement)) setPopup(null);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setPopup(pinned ? null : { contact, pinned: true })}
      >
        <Icon size={21} strokeWidth={1.65} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.tip} ref={tip} id={id}>
          <div className={styles.panel}>
            <strong>{title}</strong>
            {!pinned && <small><Pin size={12} aria-hidden="true" />{messages.profile.click}</small>}
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

function Contacts({ social }: Pick<ProfileProps, 'social'>) {
  const { profile } = useMessages();
  const [popup, setPopup] = useState<PopupState>(null);
  const links = [
    { name: 'Google Scholar', href: social.google_scholar, icon: <AcademicCapIcon width={23} height={23} /> },
    { name: 'ORCID', href: social.orcid, icon: <OrcidIcon className="size-[19px]" /> },
    { name: 'GitHub', href: social.github, icon: <Github size={21} strokeWidth={1.65} aria-hidden="true" /> },
    { name: 'LinkedIn', href: social.linkedin, icon: <Linkedin size={21} strokeWidth={1.65} aria-hidden="true" /> },
  ];

  return (
    <div className={styles.contacts}>
      {social.email && (
        <ContactPopover contact="email" label={profile.email} title={profile.email} popup={popup} setPopup={setPopup}>
          <p>{social.email.replace('@', ' (at) ')}</p>
          <a href={`mailto:${social.email}`}>
            <Mail size={16} aria-hidden="true" />
            <span className="sm:hidden">{profile.send}</span>
            <span className="hidden sm:inline">{profile.sendEmail}</span>
          </a>
        </ContactPopover>
      )}
      {(social.location || social.location_details) && (
        <ContactPopover contact="location" label={profile.location} title={profile.workAddress} popup={popup} setPopup={setPopup}>
          {social.location_details?.map((line, i) => <p key={i}>{line}</p>) ?? social.location}
          {social.location_url && (
            <a href={social.location_url} target="_blank" rel="noopener noreferrer">
              <MapPin size={16} aria-hidden="true" />
              {profile.googleMap}
            </a>
          )}
        </ContactPopover>
      )}
      {links.map(({ name, href, icon }) => href && (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name}>
          {icon}
        </a>
      ))}
    </div>
  );
}

const likeKey = 'jiale-website-user-liked';

function LikeButton() {
  const { profile } = useMessages();
  const [liked, setLiked] = useState(false);
  const [thanks, setThanks] = useState(false);

  useEffect(() => { setLiked(localStorage.getItem(likeKey) === 'true'); }, []);
  useEffect(() => {
    if (!thanks) return;
    const timer = setTimeout(() => setThanks(false), 2000);
    return () => clearTimeout(timer);
  }, [thanks]);

  const toggle = () => {
    if (liked) localStorage.removeItem(likeKey);
    else localStorage.setItem(likeKey, 'true');
    setLiked(!liked);
    setThanks(!liked);
  };

  const Icon = liked ? HeartSolidIcon : HeartIcon;
  return (
    <div className="mt-4 flex items-center gap-2 text-sm">
      <button onClick={toggle} aria-pressed={liked} className="inline-flex items-center gap-2 text-accent">
        <Icon className="size-4" />
        {liked ? profile.liked : profile.like}
      </button>
      {thanks && <span>{profile.thanks} 😊</span>}
    </div>
  );
}

export default function Profile({ author, social, features }: ProfileProps) {
  const hero = useRef<HTMLDivElement>(null);

  return (
    <div ref={hero} className={styles.hero}>
      <ProbabilitySurface container={hero} />
      <div className={cn('site-wrap', styles.lead)}>
        <div className={styles.portrait}>
          <Image src={author.avatar} alt={author.name} width={190} height={209} priority />
        </div>
        <div className={styles.identity}>
          <div className={styles.details}>
            <h1>{author.name}</h1>
            <p className={styles.job}>{author.title}</p>
            <p className={styles.affiliation}>{author.institution}</p>
          </div>
          <Contacts social={social} />
          {features.enable_likes && <LikeButton />}
        </div>
      </div>
    </div>
  );
}
