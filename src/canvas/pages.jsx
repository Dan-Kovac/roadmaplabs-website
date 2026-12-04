// The site's canvas pages: home (Main + PhoneHome boards), information pages (Info board) and the chat (Chat +
// PhoneChat boards). Each adds only what the canvas left open: the menu, real links, real contact details and the
// live chat. The boards themselves are in design/canvas/ and compile to ./generated/.
import { h } from 'preact';
import { Board, DCLogic, Responsive } from './runtime.jsx';
import * as Main from './generated/Main.js';
import * as PhoneHome from './generated/PhoneHome.js';
import * as Info from './generated/Info.js';
import * as Chat from './generated/Chat.js';
import * as PhoneChat from './generated/PhoneChat.js';
import { makeChatLogic } from './chat-logic.js';

// Menu, contact details and real links, added to a canvas board's own logic.
function withSite(Base) {
  return class extends Base {
    constructor(p) { super(p); this.state = { ...this.state, menu: false, pillText: this.state.pillText || '' }; }
    componentDidMount() {
      if (super.componentDidMount) super.componentDidMount();
      this.esc = (e) => { if (e.key === 'Escape' && this.state.menu) this.setState({ menu: false }); };
      document.addEventListener('keydown', this.esc);
    }
    componentWillUnmount() {
      if (super.componentWillUnmount) super.componentWillUnmount();
      document.removeEventListener('keydown', this.esc);
    }
    renderVals() {
      const v = super.renderVals();
      const P = this.props;
      const posts = P.posts || {};
      return {
        ...v,
        email: P.email, phone: P.phone, navLinks: P.nav, infoLinks: P.info,
        menuOpen: this.state.menu,
        openMenu: () => this.setState({ menu: true }),
        closeMenu: () => this.setState({ menu: false }),
        // Guide cards: the written ones link to their post with its date; the rest are still being written.
        cards: (v.cards || []).map((c) => (posts[c.t] ? { ...c, href: posts[c.t].href, meta: posts[c.t].date || c.meta } : c)),
      };
    }
  };
}

// Home hero: the ask box shows the question on the slide in view, so people get ideas of what to ask. Arrows, the
// timer and a click on a slide all change it. Once someone types their own question, the box is theirs until they
// clear it or ask. Clicking the slide already in the box asks it.
function withPrompts(Base, inputId) {
  return class extends Base {
    ask(q) { super.ask(q); this.setState({ own: false }); }
    renderVals() {
      const v = super.renderVals();
      const S = this.state;
      const own = !!S.own;
      const slides = v.slides || [];
      const cur = slides[S.i]?.q || '';
      return {
        ...v,
        text: own ? S.text : cur,
        type: (e) => { const t = e.target.value; this.setState({ text: t, own: t !== '' }); },
        askFocus: (e) => {
          if (!own) { const el = e.target; setTimeout(() => el.select && el.select(), 0); }
          if (S.playing) this.setState({ playing: false });
        },
        slides: slides.map((s, k) => ({
          ...s,
          pe: k === S.i ? 'auto' : 'none',
          pick: (e) => {
            if (k === S.i && !own && !S.playing) return; // already in the box: follow the link and ask it
            e.preventDefault();
            this.setState({ i: k, own: false, text: '', playing: false });
            const box = document.getElementById(inputId);
            if (box && window.matchMedia('(hover: hover)').matches) box.focus({ preventScroll: true });
          },
        })),
      };
    }
  };
}

const MainLogic = withSite(withPrompts(Main.makeLogic(DCLogic), 'hero-ask'));
const PhoneHomeLogic = withSite(withPrompts(PhoneHome.makeLogic(DCLogic), 'p-ask'));

export function HomePage(props) {
  return h(Responsive, {
    desk: (active) => h(Board, { tree: Main.tree, Logic: MainLogic, props, active }),
    phone: (active) => h(Board, { tree: PhoneHome.tree, Logic: PhoneHomeLogic, props, active }),
  });
}

// Information pages: one board, filled with the page's words from the content store.
const InfoBase = withSite(Info.makeLogic(DCLogic));
class InfoLogic extends InfoBase {
  renderVals() {
    const v = super.renderVals();
    const p = this.props.page;
    const c = p.cards || [];
    const S = this.state;
    return {
      ...v,
      headline: p.headline, intro: p.intro, section: p.section, closing: p.closing, ask: p.ask,
      workflow: !!p.workflow, workflowTitle: p.workflowTitle || '',
      hasMore: !!(p.more && p.more.length), moreTitle: p.moreTitle || '', more: (p.more || []).map(([b, t]) => ({ b, t })),
      c1b: c[0]?.[0] || '', c1t: c[0]?.[1] || '', c2b: c[1]?.[0] || '', c2t: c[1]?.[1] || '',
      c3b: c[2]?.[0] || '', c3t: c[2]?.[1] || '', c4b: c[3]?.[0] || '', c4t: c[3]?.[1] || '',
      examples: [{ t: 'Proposal for a new client' }, { t: 'Invoice run' }, { t: 'Client update email' }],
      pillText: S.pillText,
      pillType: (e) => this.setState({ pillText: e.target.value }),
      pillGo: (e) => { e.preventDefault(); const q = (S.pillText || '').trim() || p.ask; window.location.href = '/chat?q=' + encodeURIComponent(q.slice(0, 1000)); },
    };
  }
}
export function InfoPage(props) {
  return h('div', { class: 'cv-info' }, h(Board, { tree: Info.tree, Logic: InfoLogic, props }));
}

const ChatLogic = makeChatLogic(DCLogic);
export function ChatPage(props) {
  return h(Responsive, {
    desk: (active) => h(Board, { tree: Chat.tree, Logic: ChatLogic, props, active }),
    phone: (active) => h(Board, { tree: PhoneChat.tree, Logic: ChatLogic, props, active }),
  });
}

export const css = { home: Main.css + '\n' + PhoneHome.css, info: Info.css, chat: Chat.css + '\n' + PhoneChat.css };
