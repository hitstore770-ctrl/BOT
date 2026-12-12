/**
 * בוני JSON-LD — מסונכרנים אוטומטית מתוך contentConfig.
 */
import { brand, contact, tracks, faq, seo, type Article } from '../config/contentConfig';
import { readingMinutes } from './utils';

const id = (site: string, frag: string) => `${site}/#${frag}`;

export function siteGraph(siteUrl: string, opts: { includeFaq?: boolean; includeCourses?: boolean } = {}) {
  const site = siteUrl.replace(/\/$/, '');
  const { shoshi, dini } = brand.people;

  const shoshiNode = {
    '@type': 'Person',
    '@id': id(site, 'shoshi'),
    name: shoshi.name,
    alternateName: shoshi.nameEn,
    jobTitle: shoshi.jobTitle,
    knowsAbout: shoshi.knowsAbout,
    knowsLanguage: 'he',
    worksFor: { '@id': id(site, 'org') },
    url: site,
  };

  const diniNode = {
    '@type': 'Person',
    '@id': id(site, 'dini'),
    name: dini.name,
    alternateName: dini.nameEn,
    jobTitle: dini.jobTitle,
    knowsAbout: dini.knowsAbout,
    knowsLanguage: 'he',
    worksFor: { '@id': id(site, 'org') },
    colleague: { '@id': id(site, 'shoshi') },
    url: site,
  };

  const orgNode = {
    '@type': 'EducationalOrganization',
    '@id': id(site, 'org'),
    name: brand.nameNatural,
    alternateName: brand.name,
    description: brand.footerLine,
    url: site,
    logo: `${site}/icons/icon-512.png`,
    image: `${site}${seo.ogImage}`,
    inLanguage: 'he',
    areaServed: { '@type': 'Country', name: 'Israel' },
    founder: [{ '@id': id(site, 'shoshi') }, { '@id': id(site, 'dini') }],
    member: [{ '@id': id(site, 'shoshi') }, { '@id': id(site, 'dini') }],
    knowsAbout: ['הדרכת כלות', 'הכנה לחתונה', 'הכנה לשידוכים', 'אימון אישי לרווקות 30+'],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: contact.email,
      telephone: `+${contact.whatsappNumber}`,
      availableLanguage: ['he'],
    },
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': id(site, 'website'),
    url: site,
    name: brand.nameNatural,
    inLanguage: 'he',
    publisher: { '@id': id(site, 'org') },
  };

  const graph: object[] = [orgNode, shoshiNode, diniNode, websiteNode];

  if (opts.includeCourses !== false) {
    tracks.forEach((t) => {
      graph.push({
        '@type': 'Course',
        '@id': `${site}${t.route}#course`,
        name: t.course.name,
        description: t.course.description,
        url: `${site}${t.route}`,
        inLanguage: 'he',
        provider: { '@id': id(site, 'org') },
        instructor: [{ '@id': id(site, 'shoshi') }, { '@id': id(site, 'dini') }],
        audience: { '@type': 'PeopleAudience', suggestedGender: 'female', audienceType: t.ageNote },
        educationalLevel: t.ageNote,
        teaches: t.description,
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: ['online', 'synchronous'],
          location: { '@type': 'VirtualLocation', name: 'Zoom' },
          courseWorkload: 'מפגשי זום שבועיים, הקלטות זמינות באזור האישי',
          instructor: [{ '@id': id(site, 'shoshi') }, { '@id': id(site, 'dini') }],
        },
        offers: { '@type': 'Offer', category: 'Paid', availability: 'https://schema.org/InStock', url: `${site}${t.route}` },
      });
    });
  }

  if (opts.includeFaq) {
    graph.push(faqNode(site));
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

export function faqNode(site: string, items = faq) {
  return {
    '@type': 'FAQPage',
    '@id': `${site}/#faq`,
    inLanguage: 'he',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function articleNode(siteUrl: string, a: Article) {
  const site = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.excerpt,
    inLanguage: 'he',
    dateModified: a.updated,
    datePublished: a.updated,
    timeRequired: `PT${readingMinutes(a)}M`,
    author: [
      { '@type': 'Person', '@id': id(site, 'shoshi'), name: brand.people.shoshi.name },
      { '@type': 'Person', '@id': id(site, 'dini'), name: brand.people.dini.name },
    ],
    publisher: { '@type': 'Organization', '@id': id(site, 'org'), name: brand.nameNatural },
    mainEntityOfPage: `${site}/articles/${a.slug}`,
    image: `${site}${seo.ogImage}`,
  };
}

export function breadcrumbNode(siteUrl: string, items: { name: string; path: string }[]) {
  const site = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: `${site}${it.path}` })),
  };
}
