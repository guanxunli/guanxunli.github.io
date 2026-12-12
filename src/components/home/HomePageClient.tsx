'use client';

import Profile from '@/components/home/Profile';
import About from '@/components/home/About';
import SelectedPublications from '@/components/home/SelectedPublications';
import PublicationsList from '@/components/publications/PublicationsList';
import TextPage from '@/components/pages/TextPage';
import CardPage, { CardDetails, CardTitle } from '@/components/pages/CardPage';
import ResearchInterests from './ResearchInterests';
import styles from './Home.module.css';
import type { SiteConfig } from '@/lib/config';
import { Publication } from '@/types/publication';
import { CardItem, CardPageConfig, PublicationPageConfig, TextPageConfig } from '@/types/page';
import { useLocaleStore } from '@/lib/stores/localeStore';

interface SectionConfig {
  id: string;
  type: 'markdown' | 'publications' | 'cards';
  title?: string;
  source?: string;
  filter?: string;
  limit?: number;
  content?: string;
  publications?: Publication[];
  items?: CardItem[];
}

type PageData =
  | { type: 'about'; id: string; sections: SectionConfig[] }
  | { type: 'publication'; id: string; config: PublicationPageConfig; publications: Publication[] }
  | { type: 'text'; id: string; config: TextPageConfig; content: string }
  | { type: 'card'; id: string; config: CardPageConfig };

export interface HomePageLocaleData {
  author: SiteConfig['author'];
  social: SiteConfig['social'];
  features: SiteConfig['features'];
  enableOnePageMode?: boolean;
  researchInterests?: string[];
  pagesToShow: PageData[];
}

interface HomePageClientProps {
  dataByLocale: Record<string, HomePageLocaleData>;
  defaultLocale: string;
}

function Timeline({ section }: { section: SectionConfig }) {
  return (
    <section className={styles.timeline} id={section.id}>
      <h2 className={styles.heading}>{section.title}</h2>
      {section.items?.map((item, index) => (
        <article
          key={index}
          className={styles.entry}
          data-current={section.id === 'experience' && /\bpresent\b/i.test(item.date ?? '')}
        >
          <div>
            <CardTitle item={item} />
            <div className={styles.organization}>
              {(item.role || item.subtitle) && <span>{item.role || item.subtitle}</span>}
              {item.institution && <span>{item.institution}</span>}
            </div>
          </div>
          {item.date && <span className={styles.date}>{item.date}</span>}
          <CardDetails item={item} timeline />
        </article>
      ))}
    </section>
  );
}

function AboutSections({ sections, interests, onePage }: {
  sections: SectionConfig[];
  interests?: string[];
  onePage?: boolean;
}) {
  const bio = sections.find((section) => section.type === 'markdown');

  return (
    <div className={styles.sections}>
      {!bio && interests?.length ? <ResearchInterests items={interests} /> : null}
      {sections.map((section) => {
        switch (section.type) {
          case 'markdown':
            return (
              <div key={section.id} className={styles.intro}>
                <About content={section.content || ''} title={section.title} />
                {section === bio && interests?.length ? <ResearchInterests items={interests} /> : null}
              </div>
            );
          case 'cards':
            return <Timeline key={section.id} section={section} />;
          case 'publications':
            return (
              <div key={section.id} className="col-span-full">
                <SelectedPublications
                  publications={section.publications || []}
                  title={section.title}
                  enableOnePageMode={onePage}
                />
              </div>
            );
        }
      })}
    </div>
  );
}

export default function HomePageClient({ dataByLocale, defaultLocale }: HomePageClientProps) {
  const locale = useLocaleStore((state) => state.locale);
  const fallback = dataByLocale[defaultLocale] || Object.values(dataByLocale)[0];
  const data = dataByLocale[locale] || fallback;

  if (!data) {
    return null;
  }

  return (
    <div className={styles.home}>
      <Profile author={data.author} social={data.social} features={data.features} />
      <div className="site-wrap">
        {data.pagesToShow.map((page) => (
          <section key={page.id} id={page.id} className={page.type === 'about' ? undefined : 'py-10'}>
            {page.type === 'about' && (
              <AboutSections
                sections={page.sections}
                interests={data.researchInterests}
                onePage={data.enableOnePageMode}
              />
            )}
            {page.type === 'publication' && (
              <PublicationsList config={page.config} publications={page.publications} embedded />
            )}
            {page.type === 'text' && <TextPage config={page.config} content={page.content} embedded />}
            {page.type === 'card' && <CardPage config={page.config} embedded />}
          </section>
        ))}
      </div>
    </div>
  );
}
