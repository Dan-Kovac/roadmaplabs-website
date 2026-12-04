// What the canvas pages need from the rest of the site: contact details, the menu and the information pages.
import { CONTACT } from '../data/site-content';
import type { InfoPage } from '../lib/site-content';
import { getPosts } from '../lib/blog';

export async function siteProps(pages: InfoPage[]) {
  const posts = await getPosts();
  const date = (slug: string) => {
    const p = posts.find((x) => x.slug === slug);
    return p ? p.published_at.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Melbourne' }) : '';
  };
  const all = pages.map((p) => ({ t: p.nav, href: p.path }));
  // The phone home menu already links "How we work" to What you get.
  const info = all.filter((p) => p.href !== '/what-you-get');
  return {
    email: CONTACT.email,
    phone: CONTACT.phone,
    info,
    nav: [{ t: 'Home', href: '/' }, ...all, { t: 'Guides and insights', href: '/blog' }, { t: 'Ask a question', href: '/chat' }],
    // Canvas guide cards that are written, by their title on the canvas.
    posts: {
      'Do you have an AI problem or a process problem?': { href: '/blog/business-process-automation-ai-or-process', date: date('business-process-automation-ai-or-process') },
      'Before you hire an AI automation agency, check their maths': { href: '/blog/ai-automation-agency-savings', date: date('ai-automation-agency-savings') },
    },
  };
}
