// Site words for the chat site: the seed for Supabase public.site_content, and the fallback the site uses
// when Supabase isn't connected. Once the table is seeded, Supabase is the master copy: edit there (admin page)
// and this file only matters for a fresh database. Sources: Dan's website interview (3 Dec 2026), Chat site
// copy V1, and Dan's build answers (4 Dec 2026, project file chat-site/build-answers.md).
//
// Categories (kind):
//   fact            one plain fact the chat can quote (prices, times, contact)
//   agent_knowledge longer notes the chat answers from, and the set lines for awkward questions
//   page            an information page (structured fields in `data`)
//   guide           a guide card the chat can link to
// Blog posts live in public.posts, not here.

export type ContentKind = 'fact' | 'agent_knowledge' | 'page' | 'guide';
export type PageData = {
  path: string;
  nav: string;
  headline: string;
  intro: string;
  section: string;
  cards: [string, string][];
  closing: string;
  ask: string;
  extra_md?: string;
};
export type ContentRow = {
  slug: string;
  kind: ContentKind;
  title: string;
  body_md: string;
  data?: Record<string, unknown>;
  status: 'draft' | 'published';
  sort?: number;
};

export const CONTACT = {
  email: 'dan@roadmaplabs.com.au',
  phone: '0411 701 078',
  phoneHref: 'tel:+61411701078',
  replyTime: 'within four hours',
};

export const SITE_CONTENT: ContentRow[] = [
  // ---- facts -------------------------------------------------------------
  { slug: 'free-chat', kind: 'fact', title: 'The free 30-minute chat', status: 'published', sort: 10,
    body_md: "A free 30-minute chat with Dan. We talk about how you're using AI at the moment, what's working for you and what's not. If you're further along your AI journey, we'll try to give you some quick wins you can set up yourself. Within 48 hours you get a custom report: what we'd build, what each automation costs, the hours it saves, and what it's worth over 12 months. The plan is yours. You can just take it and go." },
  { slug: 'install-length', kind: 'fact', title: 'How long an install takes', status: 'published', sort: 20,
    body_md: "The install takes two to three weeks. We're probably going to need at least four hours of your focused time, plus some admin to sort out access. Week one: an AI interviewer talks with you and your team about what good looks like, we look at your tool stack and sort out access. Week two: we build the workflows, skills and connections, then test them. Bigger installs often get another week of evaluation." },
  { slug: 'price', kind: 'fact', title: 'What it costs', status: 'published', sort: 30,
    body_md: "As a guide, implementations generally cost around $8,000 to $15,000, and we always aim to clearly demonstrate a five to ten x ROI over a twelve month period. It depends on how many people we're setting up and how many automations make sense. We're not going to build anything we can't show you an ROI on. If the investment doesn't make sense, we'll give you the strategy and you can run it yourself. We see that as a win. There's an optional quarterly review from around $2,500. You pay for Claude, your AI usage and your other tools directly, in your own name. New work after handover is a new engagement. Nothing can be bought on the site yet: it's enquire only." },
  { slug: 'fit', kind: 'fact', title: "Who it's for", status: 'published', sort: 40,
    body_md: "Established Australian businesses with at least five employees, ideally 10 to 15 (we work with teams of 5 to 20). You've been in business for years, with systems and processes that have stood the test of time, that we can build on. AI has helped in pockets, but core business tasks aren't automated properly.\n\nNot a good fit, in Dan's words: \"New startups who don't have product market fit. We focus on businesses who have established processes that have stood the test of time, with a smaller team of 5 to 20 employees, where we can make a good impact and calculate a good ROI, often five to ten times more than what we ask.\" And: \"Not that we don't believe in startups, or think there's any less value with AI for startups. It's just that our particular service of building automations works best for established businesses.\" Point startups to the guides and insights at /blog." },
  { slug: 'security', kind: 'fact', title: 'Access and security', status: 'published', sort: 50,
    body_md: "We're not going to need your passwords. We ask for the minimum level of access each tool needs to connect to Claude. We check each of your tools and how well it's set up for Claude. We look at how your team could compromise business or customer data, and it goes in the report. If we see significant security risks, we suggest how to fix them before we implement anything. When we're done, we step off your tools and systems." },
  { slug: 'why-claude', kind: 'fact', title: 'Why Claude', status: 'published', sort: 60,
    body_md: "We recommend Claude Team. We think it's best in market for businesses right now: its artifacts, like documents and spreadsheets, keep getting better, the way it connects to other tooling is fantastic, and the interface is about as simple as it gets. If your business already uses ChatGPT, the same file structure works there. You're not caught in Claude: we can zip up your file structure and reconnect it to another AI tool." },
  { slug: 'tools', kind: 'fact', title: 'Tools we connect', status: 'published', sort: 70,
    body_md: "As long as there's an MCP connection, we can connect it. If there isn't one, we can build it. Examples: financial tools like Xero and MYOB; CRMs like Pipedrive, Attio and Salesforce; Notion, Google Drive and the rest of the Google suite. Custom software only when it makes sense: it means hosting, security and fixing things when they break. Some companies pay three or four thousand dollars a month for a CRM and use ten percent of it, and that's when a bespoke tool can pay off. That's a separate engagement." },
  { slug: 'after-handover', kind: 'fact', title: 'After handover', status: 'published', sort: 80,
    body_md: "Teams generally pick this up pretty quickly. We give your team Loom videos on how this version of Claude works and the workflows we built. Once people start seeing wins on their own, that's what drives adoption. There's a direct line to us for questions, and if an area isn't landing, we'll record a video for it. We can run a bespoke workshop if there's an area you want to focus on." },
  { slug: 'operating-system', kind: 'fact', title: "What's in a Claude operating system", status: 'published', sort: 90,
    body_md: "You end up with Claude set up as the blueprint of your business. Connected to everything. It just works. In practice: folders connected to your tools, with skills for each step. Each workflow gets its own folder, built from interviews about what good looks like. Skills are essentially recipes for doing a step in a workflow really well. Real examples of good work sit alongside, so there's something to measure against." },
  { slug: 'contact', kind: 'fact', title: 'Contact', status: 'published', sort: 100,
    body_md: `Email: ${CONTACT.email}. Phone: ${CONTACT.phone} (shown for transparency; Dan has a full-time job, so the best way in is this chat or booking a free 30-minute chat). Questions sent to Dan through the chat get a reply ${CONTACT.replyTime}.` },

  // ---- agent knowledge: set lines in Dan's words ---------------------------
  { slug: 'line-not-covered', kind: 'agent_knowledge', title: 'Question we have not covered', status: 'published', sort: 200,
    body_md: "\"Hey, this is a topic that I think's best you discuss with Dan, so we can give you a perspective that's bespoke to your situation. A free thirty minute conversation is the best way to do it.\" Use best judgement within what Roadmap Labs offers before falling back to this line. A light, witty redirect is fine." },
  { slug: 'line-off-topic', kind: 'agent_knowledge', title: 'Unrelated question', status: 'published', sort: 210,
    body_md: "\"Hey, I can see you've asked something well out the scope of what I'm trying to do. This is a conversation best taken to your agent of choice.\"" },
  { slug: 'line-trick', kind: 'agent_knowledge', title: 'Attempts to trick the chat', status: 'published', sort: 220,
    body_md: "\"Nice try, but if I answered that, Dan would have words with me. Let's get back to AI for your business.\"" },
  { slug: 'line-advice', kind: 'agent_knowledge', title: 'Legal, tax or financial advice', status: 'published', sort: 230,
    body_md: "Use as a call-to-action moment, lightly witty: \"Obviously we don't want to provide any financial or legal advice, that can get us into trouble. But we have built systems that operate in this space before. We'd love to provide bespoke advice on your given solution and give you a clear understanding of what's realistic with AI.\"" },
  { slug: 'value-nuggets', kind: 'agent_knowledge', title: 'Free value nuggets', status: 'draft', sort: 240,
    body_md: "[To fill by Dan: small free tips the chat can give away, for example a simple prompt for Claude to build a good file structure.]" },

  // ---- guides ------------------------------------------------------------
  { slug: 'ai-automation-agency-savings', kind: 'guide', title: 'Before you hire an AI automation agency, check their maths', status: 'published', sort: 300,
    body_md: "Ask for the full cost, not just hours saved. Ask what each automation costs, how many hours it saves, and what it's worth over 12 months.",
    data: { href: '/blog/ai-automation-agency-savings', kind: 'Insight' } },
  { slug: 'business-process-automation-ai-or-process', kind: 'guide', title: 'Do you have an AI problem or a process problem?', status: 'published', sort: 310,
    body_md: "AI can't automate a process you can't draw. A quick test and a 4-stage map of your business.",
    data: { href: '/blog/business-process-automation-ai-or-process', kind: 'Insight' } },

  // ---- information pages ---------------------------------------------------
  { slug: 'page-how-we-work', kind: 'page', title: 'How we work', status: 'published', sort: 400, body_md: '',
    data: {
      path: '/how-we-work', nav: 'How we work',
      headline: 'Working in two to three weeks.',
      intro: "From a 30-minute chat to a working system in two to three weeks. Your time: about four hours of focused thinking about how the business runs and what you'd love it to do, plus some admin to sort out access.",
      section: 'What you get from our engagement',
      cards: [['A free 30-minute chat.', 'How you use AI now, and a few quick wins.'], ['Your report in 48 hours.', "What we'd build, what it costs, what it's worth over 12 months."], ['Week one: what good looks like.', 'We interview you and your team about the work you do.'], ['Week two: build and test.', 'Workflows, skills and connections, all tested before handover.']],
      closing: 'Start with a 30-minute chat.', ask: 'What would week one look like for us?',
      extra_md: "When it's complete, you have Claude set up as the blueprint of your business. Connected to everything. Each workflow has its own folder, built from interviews about what good looks like, with skills for each step and real examples of good work to measure against. You own the project, the files and the data.",
    } satisfies PageData },
  { slug: 'page-pricing', kind: 'page', title: 'Pricing', status: 'published', sort: 410, body_md: '',
    data: {
      path: '/pricing', nav: 'Pricing',
      headline: 'System cost.',
      intro: "A free conversation first. Then interview rounds, a blueprint of exactly what we'll build, and the ROI worked out for each system, before we talk about cost. As a guide, implementations generally cost around $8,000 to $15,000, and we always aim to clearly demonstrate a five to ten x ROI over a twelve month period.",
      section: 'What you pay',
      cards: [['From about $8,000.', 'Most installs land between $8,000 and $15,000.'], ['Shown before you spend.', "Your report sets each automation's cost against its value."], ['Your subscriptions, in your name.', 'You pay Claude and your tools directly.'], ['Quarterly review, if you want it.', 'From about $2,500.']],
      closing: "Find out what it's worth to you.", ask: 'What would it cost for a business our size?',
    } satisfies PageData },
  { slug: 'page-who-its-for', kind: 'page', title: "Who it's for", status: 'published', sort: 420, body_md: '',
    data: {
      path: '/who-its-for', nav: "Who it's for",
      // Dan's rough main line, 4 Dec 2026. Still to workshop with him.
      headline: 'For established Australian businesses.',
      intro: "We work with established Australian businesses of five or more people, usually 10 to 15. You've been going for years, and you have systems and processes that got you here. That's what we build on and automate.",
      section: 'Sound like you?',
      cards: [['Five or more people.', 'Usually 10 to 15.'], ['Systems that already work.', 'We build on what got you here.'], ['AI in pockets.', "Some wins, but the core work isn't automated yet."], ['Bills and risk creeping up.', 'Costs, security and connections getting confusing.']],
      closing: 'See if it fits your business.', ask: 'Would this work for a business like mine?',
      extra_md: "**Not a fit yet:** new startups without product market fit. Not that we don't believe in startups. Our service of building automations just works best for established businesses. If that's you, start with our [guides and insights](/blog).",
    } satisfies PageData },
  { slug: 'page-security', kind: 'page', title: 'Data and security', status: 'published', sort: 430, body_md: '',
    data: {
      path: '/security', nav: 'Data and security',
      headline: "We don't need your passwords.",
      intro: "To connect your tools to Claude, we ask for the lowest level of access that does the job. When we're finished, we hand it back. We don't hold on to your systems, and we don't become another seat you pay for.",
      section: 'How we keep it safe',
      cards: [['Minimum access.', 'Only what each connection needs.'], ['Handed back.', "We step off your systems when we're done."], ['Every tool checked.', 'How well each one is set up for Claude.'], ['Risks fixed first.', 'Anything serious is fixed before we build.']],
      closing: "Ask what access we'd need.", ask: 'What access would you need from us?',
    } satisfies PageData },
  { slug: 'page-why-claude', kind: 'page', title: 'Why Claude', status: 'published', sort: 440, body_md: '',
    data: {
      path: '/why-claude', nav: 'Why Claude',
      headline: 'We recommend Claude. Your setup works anywhere.',
      intro: "We set businesses up on Claude Team, because we think it's the best on the market for business right now. If your business already runs on ChatGPT, that's fine. The same setup works there.",
      section: 'Why Claude',
      cards: [['Claude Team.', 'The best for business right now, in our view.'], ['One platform, mastered.', 'Switching tools costs your team focus.'], ['Fewer agents.', 'Less work created for you to check and fix.'], ['Never stuck.', 'Files and folders move to another AI tool.']],
      closing: 'Ask which platform suits you.', ask: 'What happens if we want to switch to ChatGPT later?',
    } satisfies PageData },
  { slug: 'page-tools', kind: 'page', title: 'Tools and after handover', status: 'published', sort: 450, body_md: '',
    data: {
      path: '/tools', nav: 'Tools',
      headline: 'Keep your tools. Connect them properly.',
      intro: "Your team might moan about the tools you've got. Once they're connected properly, though, the team can just ask Claude, and the work gets done from there.",
      section: 'What we connect',
      cards: [['What we connect.', 'Xero, MYOB, Pipedrive, Attio, Salesforce, Notion, Google Workspace.'], ['No connection?', 'We build one.'], ['Custom software, sometimes.', 'Only when it clearly pays off.'], ['After handover.', 'Short videos and a direct line to us.']],
      closing: 'Ask about your tools.', ask: 'Can you connect to the tools we use?',
    } satisfies PageData },
];

export const PAGES = SITE_CONTENT.filter((r) => r.kind === 'page').map((r) => ({ slug: r.slug, title: r.title, ...(r.data as PageData) }));
