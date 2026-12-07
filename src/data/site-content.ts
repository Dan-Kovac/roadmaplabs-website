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
  /** Show the "a workflow, written down" panel, with this heading. */
  workflow?: boolean;
  workflowTitle?: string;
  /** Plain explanation under the cards: a heading and short [bold line, text] pairs. */
  moreTitle?: string;
  more?: [string, string][];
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
  { slug: 'folders-and-files', kind: 'fact', title: 'What the folders and files look like', status: 'published', sort: 95,
    body_md: "Step one is seeing how your business runs: the workflows and systems behind each job. Folders and files are how we write that down for AI, in ordinary text files inside your own Claude. Anyone on your team can open and read them. The exact folders come from your interviews, so this is the shape, not a fixed list. The start-here file says what the business is, who you serve and how you sound, plus your mission, brand and customer profile, written up from your interview. Workflows: one folder for each job your business does, for example quoting or onboarding a client. Inside each workflow: the steps in the order they get done; skills, which are one written recipe for each step so your team and Claude do it the same way every time; and real examples of good work your team has signed off, to measure against. Your tools are connected too: Xero, Pipedrive and Google Drive are examples, and it works with whatever CRM and accounting software you use, so your team can just ask Claude. It's all plain files, so you can zip them up and move them to ChatGPT or another tool if you ever want to." },
  { slug: 'tools', kind: 'fact', title: 'Tools we connect', status: 'published', sort: 70,
    body_md: "MCP is a standard plug that lets Claude work inside the software a business already uses, like Xero or a CRM. It means the team can ask Claude a question and get the answer from their own systems, without copying and pasting between tabs. As long as there's an MCP connection, we can connect it. If there isn't one, we can build it. Examples: financial tools like Xero and MYOB; CRMs like Pipedrive, Attio and Salesforce; Notion, Google Drive and the rest of the Google suite. These are just examples. Whatever CRM and accounting software you use, the same applies. Custom software only when it makes sense: it means hosting, security and fixing things when they break. Some companies pay three or four thousand dollars a month for a CRM and use ten percent of it, and that's when a bespoke tool can pay off. That's a separate engagement." },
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
    body_md: "Use as a call-to-action moment, lightly witty: \"Your accountant is the right person for that. Happy to help with how AI fits your business.\"" },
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
  // Three pages, in the order a buyer asks (Dan, 4 Dec 2026): what we build and why, what you get, then cost and
  // security. They replace the six pages of Copy V1; the old addresses redirect (vercel.json).
  { slug: 'page-what-we-build', kind: 'page', title: 'What we build', status: 'published', sort: 400, body_md: '',
    data: {
      path: '/what-we-build', nav: 'What we build',
      headline: 'Your business, written down for Claude.',
      intro: "We write down how your business runs, in plain folders and files inside your own Claude, and connect it to the tools you already use. Then everyone on your team, and every chat, works from the same picture of the business.",
      section: 'Folders and files, in plain English',
      cards: [['A start-here file.', 'What the business is, who you serve and how you sound, from your interview.'], ['A folder for each workflow.', 'One job your business does, in the order it gets done.'], ['Works beyond Claude.', 'The same files work in ChatGPT. You can zip them up and move them.'], ['Real examples of good work.', 'Signed off by your team, so there is something to measure against.']],
      workflow: true, workflowTitle: 'A workflow, up close',
      moreTitle: 'How we think about it',
      more: [
        ['No return, no build.', "We're not going to build anything we can't show you an ROI on. If the numbers don't stack up, we'll give you the strategy and you can run it yourself. We see that as a win."],
        ['One AI tool, set up properly.', "Switching tools costs your team focus. We set you up properly on Claude Team rather than chasing every new tool, and we build fewer agents, so there's less AI output for you to check and fix."],
        ['Skills are recipes.', 'A skill is the written instructions for doing one step in a workflow really well. Your team and Claude follow the same recipe every time.'],
        ['Keep your tools.', "Your team might moan about the tools you've got. Once they're connected properly, they can ask Claude to look things up and update them, instead of clicking through each tool."],
      ],
      closing: 'Start with a 30-minute chat.', ask: 'What would our folders look like?',
    } satisfies PageData },
  { slug: 'page-what-you-get', kind: 'page', title: 'What you get', status: 'published', sort: 410, body_md: '',
    data: {
      path: '/what-you-get', nav: 'What you get',
      headline: 'Claude set up for your team in two to three weeks.',
      intro: "From a 30-minute chat to Claude set up, tested and handed to your team, in two to three weeks. Your time: about four hours of focused thinking about how the business runs and what you'd love it to do, plus some admin to sort out access.",
      section: 'What happens, step by step',
      cards: [['A free 30-minute chat.', 'How you use AI now, and a few quick wins.'], ['Your report in 48 hours.', "What we'd build, what it costs, what it's worth over 12 months."], ['Week one: interviews.', 'We interview you and your team about the work you do, look at your tools and sort out access.'], ['Week two: build and test.', 'Workflows, skills and connections, all tested before handover.']],
      moreTitle: 'The detail',
      more: [
        ['Your report.', "What we'd actually build for you: the tools we'd connect, what each automation costs, the hours it saves and what it's worth over 12 months. The plan is yours. You can just take it and go."],
        ['Your tools, connected.', "Your team asks Claude, and the answer comes from your own systems. That works through MCP, a standard plug that lets Claude work inside the software you already use. If a tool has one, we connect it. If it doesn't, we can build one. Xero, MYOB, Pipedrive, Attio, Salesforce, Notion and Google Workspace, for example. Whatever CRM and accounting software you use, the same applies."],
        ['After handover.', 'Teams generally pick this up pretty quickly. Your team gets Loom videos on the workflows we built and a direct line to us. Then we step off your tools and systems.'],
        ["Who it's for.", 'Established Australian businesses of five or more people, usually 10 to 15, with systems and processes that have stood the test of time. Not new startups still finding product market fit: our guides are a better place to start.'],
      ],
      closing: 'Start with a 30-minute chat.', ask: 'What would week one look like for us?',
    } satisfies PageData },
  { slug: 'page-pricing-security', kind: 'page', title: 'Pricing and security', status: 'published', sort: 420, body_md: '',
    data: {
      path: '/pricing-and-security', nav: 'Pricing and security',
      headline: 'What it costs. How we keep it safe.',
      intro: "A free conversation first. Then interviews, a written plan of exactly what we'll build, and the return worked out for each automation, before we talk about cost. As a guide, most installs cost $8,000 to $15,000, and we aim to show a return of five to ten times that over 12 months.",
      section: 'What you pay',
      cards: [['From about $8,000.', 'Most installs land between $8,000 and $15,000.'], ['Value shown before you spend.', "Your report sets each automation's cost against its value."], ['Your subscriptions, in your name.', 'You pay Claude and your tools directly.'], ['Quarterly review, if you want it.', 'From about $2,500.']],
      moreTitle: 'How we keep it safe',
      more: [
        ["We don't need your passwords.", 'We ask for the lowest level of access each tool needs to connect to Claude.'],
        ['Every tool checked.', "We check each of your tools and how well it's set up for Claude, and how your team could compromise business or customer data. It goes in your report."],
        ['Risks fixed first.', 'If we see significant security risks, we suggest how to fix them before we implement anything.'],
        ["We step off when we're done.", "We remove our access to your tools and systems. We don't become another seat you pay for."],
      ],
      closing: "Find out what it's worth to you.", ask: 'What would it cost for a business our size?',
    } satisfies PageData },
];

export const PAGES = SITE_CONTENT.filter((r) => r.kind === 'page').map((r) => ({ slug: r.slug, title: r.title, ...(r.data as PageData) }));
