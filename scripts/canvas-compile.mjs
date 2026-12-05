// Turns the design canvas boards in design/canvas/*.dc.html into page code, so the live site uses the canvas's own
// markup, inline styles and logic instead of a copy made by eye.
//
//   node scripts/canvas-compile.mjs
//
// For each board it writes src/canvas/generated/<Board>.js with:
//   tree  the board's markup as data ({{holes}}, <sc-for>, <sc-if> kept, rendered by src/canvas/runtime.jsx)
//   css   the board's own <helmet> styles
//   makeLogic(DCLogic)  the board's own Component class (left out for the chat, which has a live version)
//
// Changes from the canvas are listed in PATCHES below, one line each, so the difference stays visible. Each patch must
// match exactly once or the script stops. Links between boards become real page addresses (LINKS) and canvas images
// become files in public/canvas (BLOBS).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parse } from 'parse5';

const SRC = 'design/canvas';
const OUT = 'src/canvas/generated';

const LINKS = {
  'Main.dc.html': '/', 'PhoneHome.dc.html': '/', 'Chat.dc.html': '/chat', 'PhoneChat.dc.html': '/chat',
  'Info.dc.html': '/what-you-get', 'InfoPricing.dc.html': '/pricing-and-security', 'InfoWho.dc.html': '/what-you-get',
  'InfoSecurity.dc.html': '/pricing-and-security', 'InfoClaude.dc.html': '/what-we-build', 'InfoTools.dc.html': '/what-you-get',
  'Blog.dc.html': '/blog', 'Article.dc.html': '/blog', 'Post.dc.html': '/blog/ai-automation-agency-savings',
  'PostBlinkers.dc.html': '/blog/put-the-blinkers-on',
};
const BLOBS = {
  '/_blob/2d11c8e0302c613af79078f7dcdd5d42': '/logo-mark.svg',
  '/_blob/78fbec0198092df11f0437a982f2d675': '/canvas/team-at-work-1.webp',
  '/_blob/00e6ee955beb90501cde9edead519e27': '/canvas/team-at-work-2.webp',
  '/_blob/d11461414369c49d30afaa3a062c55fb': '/canvas/team-at-work-3.webp',
};

// Shared bits of markup used by more than one patch.
const MENU_BTN = `<button type="button" style="background: #000710; color: #ffffff; border: 0; border-radius: 9999px; padding: 12px 22px; font: 500 16px 'Instrument Sans', sans-serif; cursor: pointer">Menu</button>`;
const MENU_BTN_LIVE = MENU_BTN.replace('<button type="button"', '<button type="button" onClick="{{openMenu}}" aria-haspopup="dialog" aria-expanded="{{menuOpen}}"');
// The desktop boards have a Menu button but no menu. This uses the chat board's desktop sheet and the phone home's links.
const DESK_MENU = `
<sc-if value="{{menuOpen}}">
  <div onClick="{{closeMenu}}" style="position: fixed; inset: 0; background: rgba(0,7,16,.32); z-index: 40"></div>
  <div role="dialog" aria-label="Menu" style="position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(560px, calc(100% - 48px)); z-index: 41; background: #ffffff; border-radius: 24px; padding: 18px 24px 24px; box-shadow: 0 24px 60px rgba(0,7,16,.2); animation: rlUp .25s ease">
    <sc-for list="{{navLinks}}" as="n">
      <a href="{{n.href}}" style="display: flex; align-items: center; justify-content: space-between; min-height: 56px; border-bottom: 1px solid #eef0f3; text-decoration: none; color: #000710; font-size: 19px; font-weight: 500; letter-spacing: -0.015em">{{n.t}}<span aria-hidden="true" style="color: #8b8d98">›</span></a>
    </sc-for>
    <a href="Chat.dc.html" data-ask="I'd like to book a 30-minute chat" style="display: flex; align-items: center; justify-content: center; min-height: 52px; margin-top: 18px; background: #0a4cff; color: #ffffff; border-radius: 9999px; font-size: 16px; font-weight: 500; text-decoration: none">Book a 30-minute chat</a>
  </div>
</sc-if>
`;
// Plain explanation under the four cards, in the board's own type sizes.
const MORE = `<sc-if value="{{hasMore}}">
<section style="padding: 40px 24px 120px">
  <h2 style="margin: 0 0 64px; text-align: center; font-family: 'Instrument Sans', sans-serif; font-weight: 500; font-size: 72px; line-height: 1; letter-spacing: -0.035em">{{moreTitle}}</h2>
  <div style="max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 48px 64px">
    <sc-for list="{{more}}" as="m"><div><div style="font-size: 26px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; margin-bottom: 10px">{{m.b}}</div><p style="margin: 0; font-size: 19px; line-height: 1.55; color: #60646c">{{m.t}}</p></div></sc-for>
  </div>
</section>
</sc-if>`;
const CLOSE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>';
const UP = `<style>@keyframes rlUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}</style>`;
const CONSENT = `<label style="display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: #60646c; line-height: 1.4"><input type="checkbox" required style="margin-top: 2px">{{consentText}}</label>`;

const once = (find, replace, note) => ({ find, replace, note });

// Home photos picked by Dan on 4 Dec 2026 (credits in src/data/photos.ts and on /photo-credits). Served from
// Unsplash's image CDN, which resizes and converts them. The canvas's own three team photos stay where they were.
const UNSPLASH = (id, w) => `https://images.unsplash.com/${id}?w=${w}&fm=webp&q=75`;
const PH = {
  clipboard: { id: 'photo-1666101043509-e9b60b6698d3', at: '50% 35%' },
  owner: { id: 'photo-1545184180-25d471fe75eb', at: '55% 40%' },
  three: { id: 'photo-1603195827187-459ab02554a0', at: '50% 40%' },
  aisle: { id: 'photo-1664382953403-fc1ac77073a0', at: '50% 55%' },
  wall: { id: 'photo-1531403009284-440f080d1e12', at: '40% 50%' },
  team: { id: 'photo-1572021335469-31706a17aaef', at: '50% 40%' },
  paper: { id: 'photo-1562564055-71e051d33c19', at: '50% 50%' },
  process: { id: 'photo-1532622785990-d2c36a76f5a6', at: '50% 45%' },
};
// Pictures of the real work (Dan, 5 Dec 2026: images should show what each section talks about). Drawn at 3x, large
// enough to read on a card, with the words of the intake page and the example report (docs/example-report, figures
// labelled illustrative). Files in public/home.
const WORK = (f) => `url(/home/${f}.webp) center / cover no-repeat, #e9ecf8`;
const REPORT_STEP = '<div style="flex: 0 0 340px; height: 340px; border-radius: 28px; overflow: hidden; background: #e9ecf8"><img src="/home/report-pages.webp" alt="Two pages of an example report: the cover, and a summary of five automations with what each is expected to return in year one" width="340" height="340" loading="lazy" style="display: block; width: 100%; height: 100%; object-fit: cover"></div>';
const bgImg = (k, w = 2000) => `url(${UNSPLASH(PH[k].id, w)}) ${PH[k].at}`;
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Hero slide k (by its question) gets photo `key`.
const slidePhoto = (q, key) => once(new RegExp(`(q: "${esc(q)}"[^\\n]*?url\\()/_blob/\\w+\\) center`), `$1${UNSPLASH(PH[key].id, 2000)}) ${PH[key].at}`, `Hero slide "${q}": ${key} photo.`);
// Each hero slide and the ask box: clicking a slide or the arrows loads its question into the box (see pages.jsx).
const SLIDE_PICK = (chat) => once(`<a href="${chat}" data-ask="{{s.q}}" aria-label="Ask: {{s.q}}"`, `<a href="${chat}" data-ask="{{s.q}}" onClick="{{s.pick}}" aria-label="Put this question in the ask box: {{s.q}}"`, 'Slide click loads its question into the box.');

const PATCHES = {
  Main: [
    once(/<button type="button" onClick="\{\{mic\}\}"[\s\S]*?<\/button>\n\s*/, '', 'Voice is not in the first version: mic button removed.'),
    once(MENU_BTN, MENU_BTN_LIVE, 'Menu button opens the menu.'),
    once('</style>\n</helmet>', `</style>\n${UP}\n</helmet>`, 'Animation for the menu.'),
    once('<span>[Contact details: to fill]</span><span>[Where roadmaplabs.com.au is hosted: to fill]</span>', '<a href="mailto:{{email}}">{{email}}</a><span>{{phone}}</span><a href="/privacy">Privacy</a><a href="/photo-credits">Photo credits</a>', 'Footer: real contact details, the privacy policy and photo credits.'),
    once(/\n<\/div>\n<\/x-dc>/, `\n${DESK_MENU}</div>\n</x-dc>`, 'Menu sheet added.'),
    once('font-size: 150px; line-height: 0.95; letter-spacing: -0.045em">Start with a 30-minute chat.', 'font-size: 96px; line-height: 1; letter-spacing: -0.04em">Start with a 30-minute chat.', 'Closing call to action smaller (Dan, 4 Dec).'),
    // Each hero photo matches its question (Dan, 5 Dec 2026); the canvas's loft and café placeholders are gone.
    slidePhoto("What do you actually do?", 'team'),
    slidePhoto("Our tools don't talk to each other. Can you fix that?", 'paper'),
    slidePhoto("How do I get my whole team using AI, not just a few of us?", 'three'),
    slidePhoto("Is this a fit for a business like ours?", 'clipboard'),
    slidePhoto("Where should we start with AI?", 'wall'),
    slidePhoto("Which AI should we be using, and is our data safe?", 'owner'),
    once('url(/_blob/78fbec0198092df11f0437a982f2d675) center / cover no-repeat, #dfe3ef", t: "What good looks like"', `${WORK('interview')}", t: "What good looks like"`, 'Card: the real intake interview.'),
    once('url(/_blob/00e6ee955beb90501cde9edead519e27) center / cover no-repeat, #dfe3ef", t: "Which tasks are worth it"', `${WORK('report-ranked')}", t: "Which tasks are worth it"`, 'Card: the ranked page of the example report.'),
    once('url(/_blob/d11461414369c49d30afaa3a062c55fb) center / cover no-repeat, #dfe3ef", t: "What each one needs"', `${WORK('workflow-file')}", t: "What each one needs"`, 'Card: an example workflow file, from the intake page.'),
    once(/<div style="flex: 0 0 340px; height: 340px; border-radius: 28px; background: radial-gradient\(ellipse at 30% 30%[^"]*">\n\s*<div style="width: 100%; background: #ffffff;[^"]*">\n\s*<div[^\n]*What we'd build first[\s\S]*?<\/sc-for>\n\s*<\/div>\n\s*<\/div>/, REPORT_STEP, 'Step 2 shows the example report itself.'),
    once(/(t: "Do you have an AI problem or a process problem\?"[^\n]*?bg: ")[^"]*"/, `$1${bgImg('process', 1200)} / cover no-repeat, #dfe3ef"`, "Guide card: the post's own photo."),
    once('bg: "url(/_blob/78fbec0198092df11f0437a982f2d675) center', `bg: "${bgImg('aisle')}`, 'Built for teams row: warehouse aisle.'),
    SLIDE_PICK('Chat.dc.html'),
    once('opacity: {{s.op}};', 'opacity: {{s.op}}; pointer-events: {{s.pe}};', 'Only the slide in view takes clicks (the hidden ones sit on top of it).'),
    once('<input id="hero-ask" value="{{text}}" onChange="{{type}}"', '<input id="hero-ask" value="{{text}}" onChange="{{type}}" onFocus="{{askFocus}}"', 'Focusing the box pauses the carousel.'),
    once(`<a href="Info.dc.html">How we work</a><a href="Chat.dc.html" data-ask="What's in a Claude operating system?">The operating system</a><a href="Chat.dc.html" data-ask="Is this a fit for a business our size?">Who it's for</a><a href="Blog.dc.html">Guides</a>`, `<a href="/what-we-build">What we build</a><a href="/what-you-get">What you get</a><a href="/pricing-and-security">Pricing and security</a><a href="Blog.dc.html">Guides and insights</a>`, 'Footer links use the same page names as the menu (Dan, 5 Dec: every detail makes sense first time).'),
  ],
  PhoneHome: [
    once('<h2 style="margin: 0 0 24px; font-weight: 500; font-size: 44px; line-height: 1; letter-spacing: -0.04em">', '<h2 style="margin: 0 0 24px; font-weight: 500; font-size: 34px; line-height: 1.05; letter-spacing: -0.035em">', 'Closing call to action smaller (Dan, 4 Dec).'),
    once(/<a href="PhoneChat\.dc\.html" aria-label="Ask by voice"[\s\S]*?<\/a>\n\s*/, '', 'Voice is not in the first version: mic link removed.'),
    once('<span>[Contact details: to fill]</span><span>[Where roadmaplabs.com.au is hosted: to fill]</span>', '<a href="mailto:{{email}}" style="display: inline-flex; align-items: center; min-height: 44px">{{email}}</a><span>{{phone}}</span><a href="/privacy" style="display: inline-flex; align-items: center; min-height: 44px">Privacy</a><a href="/photo-credits" style="display: inline-flex; align-items: center; min-height: 44px">Photo credits</a>', 'Footer: real contact details, the privacy policy and photo credits.'),
    once(/<a href="PhoneChat\.dc\.html" style="display: flex; align-items: center; justify-content: space-between; min-height: 52px; font-size: 18px; text-decoration: none">Ask a question/, '<sc-for list="{{infoLinks}}" as="n"><a href="{{n.href}}" style="display: flex; align-items: center; justify-content: space-between; min-height: 52px; border-bottom: 1px solid #eef0f3; font-size: 18px; text-decoration: none">{{n.t}}<span aria-hidden="true" style="color: #8b8d98">›</span></a></sc-for>\n    <a href="PhoneChat.dc.html" style="display: flex; align-items: center; justify-content: space-between; min-height: 52px; font-size: 18px; text-decoration: none">Ask a question', 'Menu also lists the other information pages.'),
    once('const imgs = [A, B, C, A, B, C];', `const imgs = [${['team', 'paper', 'three', 'clipboard', 'wall', 'owner'].map((k) => `"${bgImg(k)} / cover no-repeat, #dfe3ef"`).join(', ')}];`, 'Hero photos as on desktop.'),
    once('{ img: A, t: "What good looks like"', `{ img: "${WORK('interview')}", t: "What good looks like"`, 'Card: the real intake interview.'),
    once('{ img: B, t: "Which tasks are worth it"', `{ img: "${WORK('report-ranked')}", t: "Which tasks are worth it"`, 'Card: the ranked page of the example report.'),
    once('{ img: C, t: "What each one needs"', `{ img: "${WORK('workflow-file')}", t: "What each one needs"`, 'Card: an example workflow file, from the intake page.'),
    once('t: "Do you have an AI problem or a process problem?", href: "Blog.dc.html", bg: B }', `t: "Do you have an AI problem or a process problem?", href: "Blog.dc.html", bg: "${bgImg('process', 1200)} / cover no-repeat, #dfe3ef" }`, "Guide card: the post's own photo."),
    once('t: "How to use Claude in a business", href: "Article.dc.html", bg: A }', 't: "How to use Claude in a business", href: "Article.dc.html", bg: "#000710" }', 'Unwritten guides get plain colour, not a stand-in photo (as on desktop).'),
    once('t: "The business file system", href: "Article.dc.html", bg: C }', 't: "The business file system", href: "Article.dc.html", bg: "linear-gradient(160deg, #1d3a8f 0%, #000710 100%)" }', 'Unwritten guides get plain colour, not a stand-in photo (as on desktop).'),
    SLIDE_PICK('PhoneChat.dc.html'),
    once('opacity: {{s.op}};', 'opacity: {{s.op}}; pointer-events: {{s.pe}};', 'Only the slide in view takes clicks (the hidden ones sit on top of it).'),
    once('<input id="p-ask" value="{{text}}" maxlength="500" onChange="{{type}}"', '<input id="p-ask" value="{{text}}" maxlength="500" onChange="{{type}}" onFocus="{{askFocus}}"', 'Focusing the box pauses the carousel.'),
    once(`<a href="Info.dc.html" style="display: inline-flex; align-items: center; min-height: 44px">How we work</a><a href="Blog.dc.html" style="display: inline-flex; align-items: center; min-height: 44px">Guides</a>`, `<a href="/what-we-build" style="display: inline-flex; align-items: center; min-height: 44px">What we build</a><a href="/what-you-get" style="display: inline-flex; align-items: center; min-height: 44px">What you get</a><a href="/pricing-and-security" style="display: inline-flex; align-items: center; min-height: 44px">Pricing and security</a><a href="Blog.dc.html" style="display: inline-flex; align-items: center; min-height: 44px">Guides and insights</a>`, 'Footer links use the same page names as the menu.'),
    once('font-size: 18px; text-decoration: none">How we work<span', 'font-size: 18px; text-decoration: none">What you get<span', 'Menu uses the page name, What you get.'),
  ],
  Info: [
    once('font-size: 96px; line-height: 1; letter-spacing: -0.04em">{{closing}}', 'font-size: 64px; line-height: 1.02; letter-spacing: -0.035em">{{closing}}', 'Closing call to action smaller (Dan, 4 Dec).'),
    once("letter-spacing: -0.035em\">What you get</h2>", "letter-spacing: -0.035em\">{{workflowTitle}}</h2>", 'Heading set per page.'),
    once('<sc-if value="{{workflow}}"', `${MORE}\n<sc-if value="{{workflow}}"`, 'A section of plain explanation under the cards (Dan, 4 Dec: explain a bit more of what we do).'),
    once(/<a href="Main\.dc\.html" style="width: 160px;[^>]*>\[Logo: ink\]<\/a>/, '<a href="Main.dc.html" aria-label="Roadmap Labs home" style="display: block; line-height: 0"><img src="/_blob/2d11c8e0302c613af79078f7dcdd5d42" alt="Roadmap Labs" style="height: 36px; width: auto; display: block"></a>', 'Logo placeholder replaced with the logo.'),
    once(MENU_BTN, MENU_BTN_LIVE, 'Menu button opens the menu.'),
    once('</style>\n</helmet>', `</style>\n${UP}\n</helmet>`, 'Animation for the menu.'),
    once('[Other tools]', 'Others', 'Placeholder chip.'),
    once('>to fill</span>', '>draft</span>', 'A "to fill" tag on a live page reads as unfinished.'),
    once('<div style="pointer-events: auto; width: min(100%, 720px);', '<form onSubmit="{{pillGo}}" style="margin: 0; pointer-events: auto; width: min(100%, 720px);', 'Ask bar works.'),
    once('<input id="pill" placeholder="{{ask}}"', '<input id="pill" value="{{pillText}}" onChange="{{pillType}}" maxlength="1000" autocomplete="off" placeholder="{{ask}}"', 'Ask bar works.'),
    once(/<button type="button" aria-label="Ask by voice"[\s\S]*?<\/button>\n\s*/, '', 'Voice is not in the first version.'),
    once(/<button type="button" aria-label="Ask" (style="[^"]*">↑<\/button>)\n  <\/div>/, '<button type="submit" aria-label="Ask" $1\n  </form>', 'Ask bar works.'),
    once(/\n<\/div>\n<\/x-dc>/, `\n${DESK_MENU}</div>\n</x-dc>`, 'Menu sheet added.'),
  ],
};
const CHAT_PATCHES = [
  once(/<button type="button" onClick="\{\{callUs\}\}"[\s\S]*?<\/button>\n\s*/, '', 'No call button (Dan, 4 Dec). The number is shown in the chat answers instead.'),
  once(/<sc-if value="\{\{showVoice\}\}"[\s\S]*?<\/sc-if>\n\s*/, '', 'Voice is not in the first version.'),
  once(/<sc-if value="\{\{voiceOpen\}\}"[\s\S]*?<\/sc-if>\n/, '', 'Voice is not in the first version.'),
  once(/<button type="button" onClick="\{\{openStates\}\}"[\s\S]*?<\/button>/, '', 'Design review switch removed.'),
  once(" [Privacy policy: to write]</span>", ' <a href="/privacy#chat" style="color: #6f737b">How we handle chats</a></span>', 'Privacy link.'),
  once('<div style="font-size: 16px; line-height: 1.55; color: #15191e">{{t.lead}}</div>', '<div style="font-size: 16px; line-height: 1.55; color: #15191e; white-space: pre-line">{{t.lead}}</div>', 'Answers can run to more than one paragraph.'),
  once(/(\{\{p\.d\}\}<\/span><\/span><\/div>\n\s*<\/sc-for>\n\s*<\/div>\n\s*<\/sc-if>)/, '$1\n          <sc-if value="{{t.hasAfter}}"><div style="font-size: 16px; line-height: 1.55; color: #15191e; white-space: pre-line">{{t.after}}</div></sc-if>', 'A closing line after the points, when the answer has one.'),
  once(/<sc-if value="\{\{t\.bookPick\}\}"[\s\S]*?\[sample availability\]<\/div>\n\s*<\/div>\n\s*<\/sc-if>/, '<sc-if value="{{t.bookPick}}"><div style="display: flex; flex-direction: column; gap: 8px"><iframe src="{{t.calSrc}}" title="Book a 30-minute chat with Dan" loading="lazy" style="width: 100%; height: 620px; border: 0; border-radius: 14px; background: #ffffff"></iframe><div style="font-size: 12px; color: #6f737b; line-height: 1.45">Melbourne time · booking runs on Cal.com. Your questions from this chat go into the booking notes, so Dan walks in knowing them.</div></div></sc-if>', 'Times come from Dan\'s real calendar (Cal.com) instead of sample times.'),
  once(/<span style="font-size: 14px; font-weight: 600">\{\{t\.slot\}\}<\/span><button type="button" onClick="\{\{t\.openBook\}\}"[^>]*>Change<\/button>/, '<span style="font-size: 14px; font-weight: 600">{{t.slot}}</span>', 'Until Cal.com is connected, the form asks Dan for times.'),
  once(/(<div style="font-size: 12px; color: #6f737b; line-height: 1\.45">Dan gets this conversation with your booking)/, `${CONSENT}\n                      $1`, 'Consent tick box (contact details only with consent).'),
  once('<span><b>Booked</b> {{t.slot}}. A calendar invite is on its way.</span>', '<span>{{t.bookDoneText}}</span>', 'Done message matches what actually happened.'),
  once(/<input type="email" autocomplete="email" style="min-height: 44px;([^"]*)"><\/label>\n(\s*)<label style="display: flex; align-items: flex-start;[^\n]*\[Consent wording: to confirm\]<\/label>/, `<input type="email" required autocomplete="email" style="min-height: 44px;$1"></label>\n$2${CONSENT}`, 'Dan\'s consent wording.'),
  once(' [Reply time: to fill]', ' {{replyTime}}.', 'Reply time.'),
  once('Prices come from our own price list, never from the chat. What you can buy outright here: [to fill]', 'Prices come from our own price list, never from the chat.', 'Buying in the chat is not in the first version.'),
  once(/(<button type="submit" style="min-height: 44px; padding: 0 18px; border: 0; border-radius: 9999px; background: #0a4cff; color: #ffffff; font-size: 15px; font-weight: 500; cursor: pointer">Confirm booking<\/button>)/, '<sc-if value="{{t.err}}"><div role="alert" style="font-size: 13px; color: #8a2a1c">{{t.err}}</div></sc-if>\n                      <button type="submit" style="min-height: 44px; padding: 0 18px; border: 0; border-radius: 9999px; background: #0a4cff; color: #ffffff; font-size: 15px; font-weight: 500; cursor: pointer">{{t.bookBtn}}</button>', 'Shows a send error; button says what it does.'),
  once(/(<button type="submit" style="min-height: 44px; padding: 0 18px; border: 0; border-radius: 9999px; background: #0a4cff; color: #ffffff; font-size: 15px; font-weight: 500; cursor: pointer">Send<\/button>)/, '<sc-if value="{{t.err}}"><div role="alert" style="font-size: 13px; color: #8a2a1c">{{t.err}}</div></sc-if>\n                      $1', 'Shows a send error.'),
];
// A clear way out of the chat (Dan, 4 Dec): a close button that goes back to the page they came from.
PATCHES.Chat = [...CHAT_PATCHES,
  once(/(<button type="button" onClick="\{\{bookNow\}\}" style="height: 40px;[^<]*<\/button>)/, `$1\n  <a href="/" onClick="{{leave}}" aria-label="Close chat and go back" title="Close chat" style="width: 44px; height: 44px; margin-left: 6px; border-radius: 9999px; background: #f3f3f7; color: #000710; display: flex; align-items: center; justify-content: center; text-decoration: none">${CLOSE_ICON}</a>`, 'Close button.'),
];
PATCHES.PhoneChat = [...CHAT_PATCHES,
  once('<header style="flex: 0 0 auto; display: flex; align-items: center; gap: 2px; padding: 8px 8px">', '<header style="flex: 0 0 auto; display: flex; align-items: center; gap: 2px; padding: 8px 8px; position: relative">', 'Logo stays centred with the close button.'),
  once('style="line-height: 0; margin: 0 auto"><img', 'style="line-height: 0; position: absolute; left: 50%; transform: translateX(-50%)"><img', 'Logo stays centred with the close button.'),
  once(/(<button type="button" onClick="\{\{newChat\}\}" aria-label="New chat"[\s\S]*?<\/button>)/, `<span style="flex: 1"></span>\n  $1\n  <a href="/" onClick="{{leave}}" aria-label="Close chat and go back" style="width: 44px; height: 44px; border-radius: 9999px; background: #f3f3f7; color: #000710; display: flex; align-items: center; justify-content: center; text-decoration: none">${CLOSE_ICON}</a>`, 'Close button.'),
  once('<div style="flex: 0 0 auto; background: #ffffff; padding: 6px 0 18px">', '<div style="flex: 0 0 auto; background: #ffffff; padding: 6px 0 calc(14px + env(safe-area-inset-bottom))">', 'Clear of the iPhone home bar.'),
];

const BOARDS = { Main: true, PhoneHome: true, Info: true, Chat: false, PhoneChat: false }; // value: keep the board's own logic

function applyPatches(name, src) {
  for (const p of PATCHES[name] || []) {
    const hits = typeof p.find === 'string' ? src.split(p.find).length - 1 : (src.match(new RegExp(p.find.source, 'g')) || []).length;
    if (hits !== 1) throw new Error(`${name}: patch "${p.note}" matched ${hits} times`);
    src = src.replace(p.find, p.replace);
  }
  return src;
}

function rewrite(s) {
  // Longest names first, so PhoneChat.dc.html is not caught by Chat.dc.html.
  for (const [k, v] of Object.entries(LINKS).sort((a, b) => b[0].length - a[0].length)) s = s.split(k).join(v);
  for (const [k, v] of Object.entries(BLOBS)) s = s.split(k).join(v);
  if (/\.dc\.html|\/_blob\//.test(s)) throw new Error('Unmapped board link or image: ' + s.match(/[\w/]*(\.dc\.html|_blob\/\w+)/)[0]);
  return s;
}

const find = (node, tag) => {
  if (node.nodeName === tag) return node;
  for (const c of node.childNodes || []) { const f = find(c, tag); if (f) return f; }
  return null;
};
// Element -> [tag, attrs, children]; text -> string. Drops comments and the canvas's editor hints.
function toTree(node) {
  if (node.nodeName === '#text') return node.value;
  if (node.nodeName.startsWith('#')) return null;
  const attrs = {};
  for (const a of node.attrs) if (!a.name.startsWith('hint-')) attrs[a.name] = a.value;
  const kids = (node.tagName === 'template' ? node.content : node).childNodes.map(toTree).filter((k) => k !== null && k !== '');
  return [node.tagName, attrs, kids];
}

mkdirSync(OUT, { recursive: true });
for (const [name, keepLogic] of Object.entries(BOARDS)) {
  const raw = rewrite(applyPatches(name, readFileSync(`${SRC}/${name}.dc.html`, 'utf8')));
  const doc = parse(raw);
  const xdc = find(doc, 'x-dc');
  const helmet = find(xdc, 'helmet');
  const css = helmet ? helmet.childNodes.filter((n) => n.nodeName === 'style').map((n) => n.childNodes.map((t) => t.value).join('')).join('\n') : '';
  const root = xdc.childNodes.find((n) => n.nodeName !== 'helmet' && !n.nodeName.startsWith('#'));
  const tree = toTree(root);
  let out = `// Generated by scripts/canvas-compile.mjs from design/canvas/${name}.dc.html. Don't edit: change the board or the patches.\n`;
  out += `export const tree = ${JSON.stringify(tree)};\nexport const css = ${JSON.stringify(css)};\n`;
  if (keepLogic) {
    const code = raw.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1].trim();
    out += `export function makeLogic(DCLogic) {\n${code}\nreturn Component;\n}\n`;
  }
  writeFileSync(`${OUT}/${name}.js`, out);
  console.log(`${name}: ${(out.length / 1024).toFixed(1)} KB`);
}
