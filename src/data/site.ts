export const SITE = {
  url: 'https://roadmaplabs.com.au',
  name: 'Roadmap Labs',
  email: 'dan@roadmaplabs.com.au',
  abn: '44 108 955 374',
  // Add the LinkedIn company URL here once it exists; it feeds the footer and JSON-LD sameAs.
  linkedin: '',
};

export const abs = (path: string) => (path === '/' ? `${SITE.url}/` : `${SITE.url}${path}`);

export type Faq = { q: string; a: string };

export const faqSchema = (faqs: Faq[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});
