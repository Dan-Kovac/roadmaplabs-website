// The live chat behind the canvas "Chat" and "Phone chat" boards. Same render values as the canvas preview logic, but
// answers stream from /api/ask (Claude) instead of sample answers, and the forms post to /api/ask-event.
// Props (from src/pages/chat.astro): cal, guides, offers, fitYes, fitNo, starters, consent, replyTime, email, phone,
// maxChars, sources, nav.

const BOOK_Q = "I'd like to book a 30-minute chat";
const store = {
  get(k) { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { window.sessionStorage.setItem(k, v); } catch { /* private window */ } },
  del(k) { try { window.sessionStorage.removeItem(k); } catch { /* private window */ } },
};
const uuid = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
const post = (body) => fetch('/api/ask-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Model text -> the canvas answer shape: a title line, a lead, up to a few points, and an optional closing line. */
export function shape(raw) {
  const text = raw.replace(/\[\[[^\]]*\]\]/g, '').replace(/\[\[[^\]]*$/, '').replace(/\r/g, '').trim();
  const lines = text.split('\n');
  const strip = (s) => s.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
  const points = [];
  const before = [];
  const after = [];
  let steps = false;
  for (const line of lines) {
    const l = line.trim();
    const m = l.match(/^(?:[-•*]|(\d+)[.)])\s+(.*)$/);
    if (m) {
      if (m[1]) steps = true;
      const bold = m[2].match(/^\*\*(.+?)\*\*\s*(.*)$/);
      points.push(bold ? { b: bold[1].trim(), d: bold[2].trim() } : { b: '', d: strip(m[2]) });
    } else (points.length ? after : before).push(strip(l));
  }
  const paras = (arr) => arr.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  let title = '';
  const first = before.findIndex((l) => l);
  // A short first line followed by more is the title, like the canvas answers.
  if (first >= 0 && before[first].length <= 90 && (before.slice(first + 1).some((l) => l) || points.length)) title = before.splice(first, 1)[0].replace(/[:.]$/, '');
  return { title, lead: paras(before), points, steps, after: paras(after) };
}

export function makeChatLogic(DCLogic) {
  return class ChatLogic extends DCLogic {
    constructor(p) {
      super(p);
      this.state = { turns: [], text: '', sheet: '', src: 0, blocked: '' };
    }

    componentDidMount() {
      this.session = store.get('rl-session') || uuid();
      store.set('rl-session', this.session);
      let saved = [];
      try { saved = JSON.parse(store.get('rl-history') || '[]'); } catch { saved = []; }
      if (saved.length) this.setState({ turns: saved.map((s) => ({ ...this.blank(s.q), phase: 'done', raw: s.a, restored: true })) });
      this.onMessage = (e) => {
        if (e.origin !== 'https://cal.com' && e.origin !== 'https://app.cal.com') return;
        const d = e.data || {};
        if (/bookingSuccessful/i.test(JSON.stringify(d).slice(0, 2000))) {
          post({ type: 'booked', session: this.session }).catch(() => {});
          const k = this.state.turns.findIndex((t) => t.book === 'pick');
          if (k >= 0) this.patch(k, { book: 'done', doneText: 'Booked. A calendar invite is on its way.' });
        }
      };
      window.addEventListener('message', this.onMessage);
      this.onKey = (e) => { if (e.key === 'Escape' && this.state.sheet) this.setState({ sheet: '' }); };
      document.addEventListener('keydown', this.onKey);
      const params = new URLSearchParams(window.location.search);
      let q = params.get('q') || '';
      try { q = q || window.localStorage.getItem('rl-ask') || ''; window.localStorage.removeItem('rl-ask'); } catch { /* storage off */ }
      if (params.has('q') || params.has('book')) { try { window.history.replaceState(null, '', '/chat'); } catch { /* old browser */ } }
      if (params.get('book') || q.trim() === BOOK_Q) this.book();
      else if (q) this.ask(q);
      if (saved.length) this.follow(true);
    }
    componentWillUnmount() {
      this.halt();
      clearTimeout(this.followT); clearTimeout(this.copyT); clearTimeout(this.statusT);
      window.removeEventListener('message', this.onMessage);
      document.removeEventListener('keydown', this.onKey);
    }

    blank(q) {
      return { q, phase: 'thinking', status: 'Reading your question', raw: '', card: null, follow: [], topic: 'other', vote: 0, reason: '', copied: false, book: 'idle', send: 'idle', err: '', doneText: '' };
    }
    halt() { if (this.ctrl) { this.ctrl.abort(); this.ctrl = null; } clearTimeout(this.statusT); }
    patch(k, obj) { this.setState({ turns: this.state.turns.map((x, j) => (j === k ? { ...x, ...obj } : x)) }); this.follow(); }
    follow(toEnd) {
      clearTimeout(this.followT);
      this.followT = setTimeout(() => {
        document.querySelectorAll('[data-rl-main]').forEach((m) => {
          const all = m.querySelectorAll('[data-rl-turn]');
          const last = all[all.length - 1];
          if (!last) return;
          const top = last.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 16;
          const target = toEnd ? m.scrollHeight - m.clientHeight : Math.min(m.scrollHeight - m.clientHeight, top);
          if (target > m.scrollTop + 2) m.scrollTo({ top: target, behavior: 'smooth' });
        });
      }, 40);
    }
    save() {
      const done = this.state.turns.filter((t) => t.phase === 'done' && t.raw && !t.local).map((t) => ({ q: t.q, a: t.raw }));
      store.set('rl-history', JSON.stringify(done.slice(-20)));
    }
    busy() { const last = this.state.turns[this.state.turns.length - 1]; return !!last && (last.phase === 'thinking' || last.phase === 'streaming'); }

    book() {
      if (this.busy()) return;
      const t = { ...this.blank(BOOK_Q), phase: 'done', local: true, card: 'book',
        raw: 'A 30-minute chat with Dan\nFree. We talk about how you use AI now, and your report follows within 48 hours.' };
      this.setState({ turns: this.state.turns.concat([t]), text: '', sheet: '' });
      this.follow();
    }

    async ask(q) {
      q = (q || '').trim().slice(0, this.props.maxChars || 1000);
      if (!q || this.busy() || this.state.blocked) return;
      if (q === BOOK_Q) { this.book(); return; }
      const history = this.state.turns.filter((t) => t.phase === 'done' && t.raw && !t.local).slice(-10).map((t) => ({ q: t.q, a: shapeText(t.raw) }));
      const turns = this.state.turns.concat([this.blank(q)]);
      const k = turns.length - 1;
      this.setState({ turns, text: '', sheet: '' });
      this.follow();
      this.statusT = setTimeout(() => { if (this.state.turns[k] && this.state.turns[k].phase === 'thinking') this.patch(k, { status: 'Checking Roadmap Labs pages' }); }, 900);
      const ctrl = new AbortController();
      this.ctrl = ctrl;
      let raw = '';
      let end = null;
      let failed = false;
      try {
        const res = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session: this.session, question: q, history }), signal: ctrl.signal });
        if (!res.ok || !res.body) throw new Error('http');
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const r = await reader.read();
          if (r.done) break;
          buf += dec.decode(r.value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop();
          for (const ln of lines) {
            if (!ln) continue;
            let m;
            try { m = JSON.parse(ln); } catch { continue; }
            if (m.t === 'd' || m.t === 'replace') { raw = m.t === 'd' ? raw + m.v : m.v; this.patch(k, { phase: 'streaming', raw }); }
            else if (m.t === 'end') end = m;
            else if (m.t === 'blocked') { end = { blocked: true }; this.setState({ blocked: m.text, turns: this.state.turns.filter((_, j) => j !== k) }); }
            else if (m.t === 'err') failed = true;
          }
        }
      } catch (e) {
        if (ctrl.signal.aborted) return;
        failed = true;
      } finally {
        clearTimeout(this.statusT);
        if (this.ctrl === ctrl) this.ctrl = null;
      }
      if (end && end.blocked) return;
      if (failed || !end) { this.patch(k, { phase: 'error' }); this.setState({ text: q }); return; }
      this.patch(k, { phase: 'done', raw, card: end.card || null, follow: end.follow || [], topic: end.topic || 'other' });
      this.save();
    }

    renderVals() {
      const S = this.state;
      const P = this.props;
      const last = S.turns[S.turns.length - 1];
      const busy = this.busy();
      const asked = S.turns.map((x) => x.q);
      const follow = last && last.phase === 'done' ? (last.follow || []).filter((q) => !asked.includes(q)).slice(0, 2) : [];
      const max = P.maxChars || 1000;
      const live = !!S.text.trim();
      const srcTurn = S.turns[S.src] || last;
      const srcList = srcTurn ? (P.sources[srcTurn.topic] || []) : [];
      const book = () => this.book();
      return {
        empty: S.turns.length === 0,
        starters: P.starters.map((q) => ({ q, ask: () => this.ask(q) })),
        turns: S.turns.map((x, k) => {
          const a = shape(x.raw);
          const pts = a.points.map((p, i) => ({ ...p, n: a.steps ? i + 1 : '•', dotBg: a.steps ? '#eef2ff' : 'transparent' }));
          const done = x.phase === 'done';
          const card = done ? x.card || '' : '';
          const guideSlug = card.startsWith('guide:') ? card.slice(6) : '';
          const guide = guideSlug && P.guides[guideSlug];
          const cal = P.cal ? `https://cal.com/${P.cal}?embed=true&theme=light&layout=month_view&notes=${encodeURIComponent(('From the website chat: ' + asked.filter((q) => q !== BOOK_Q).slice(-5).join(' | ')).slice(0, 900))}` : '';
          const submitForm = (kind) => async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            const val = (sel) => { const el = f.querySelector(sel); return el ? el.value : ''; };
            const inputs = f.querySelectorAll('input:not([type=checkbox]):not([type=email])');
            const field = kind === 'booking' ? 'book' : 'send';
            this.patch(k, { [field]: 'sending', err: '' });
            try {
              const r = await post({ type: 'send', kind, session: this.session, email: val('input[type=email]'),
                name: inputs[0] ? inputs[0].value : '', business: inputs[1] ? inputs[1].value : '',
                question: kind === 'booking' ? 'Wants to book a 30-minute chat. ' + asked.filter((q) => q !== BOOK_Q).slice(-5).join(' | ') : x.q,
                consent: !!(f.querySelector('input[type=checkbox]') || {}).checked });
              const j = await r.json().catch(() => ({}));
              if (!r.ok) throw new Error(j.error || 'failed');
              this.patch(k, { [field]: 'done', doneText: `Thanks. Dan will email you some times ${P.replyTime}.` });
            } catch (err) {
              this.patch(k, { [field]: 'form', err: err.message && err.message !== 'failed' ? err.message : `That didn't send. Email Dan at ${P.email} instead.` });
            }
          };
          return {
            q: x.q,
            thinking: x.phase === 'thinking', status: x.status + '…',
            failed: x.phase === 'error',
            retry: () => { const q = x.q; this.setState({ turns: S.turns.filter((_, j) => j !== k), text: '' }); setTimeout(() => this.ask(q), 0); },
            shown: x.phase === 'streaming' || done, complete: done,
            title: a.title, lead: a.lead, after: a.after, hasAfter: !!a.after,
            points: pts, hasPoints: pts.length > 0,
            isBook: card === 'book', isOffer: card === 'price', isGuide: !!guide, isFit: card === 'fit', isSend: card === 'send', isCall: false,
            guide: guide || { href: '/blog', bg: '#f3f3f7', kind: '', t: '', d: '' },
            bookIdle: x.book === 'idle', bookPick: x.book === 'pick', bookForm: x.book === 'form' || x.book === 'sending', bookDone: x.book === 'done',
            slot: 'Dan will email you times that suit',
            calSrc: cal,
            bookBtn: x.book === 'sending' ? 'Sending…' : 'Send me some times',
            bookDoneText: x.doneText,
            openBook: () => { this.patch(k, { book: P.cal ? 'pick' : 'form' }); this.follow(true); },
            confirm: submitForm('booking'),
            sendIdle: x.send === 'idle', sendForm: x.send === 'form' || x.send === 'sending', sendDone: x.send === 'done',
            openSend: () => { this.patch(k, { send: 'form' }); this.follow(true); },
            sendIt: submitForm('question'),
            err: x.err,
            copyDone: x.copied ? 'Copied' : '',
            copy: () => {
              const txt = [a.title, a.lead].concat(pts.map((p) => (p.b ? p.b + ' ' : '') + p.d), a.after ? [a.after] : []).filter(Boolean).join('\n');
              try { if (navigator.clipboard) navigator.clipboard.writeText(txt); } catch { /* not allowed */ }
              this.patch(k, { copied: true }); clearTimeout(this.copyT); this.copyT = setTimeout(() => this.patch(k, { copied: false }), 1500);
            },
            up: () => this.patch(k, { vote: x.vote === 1 ? 0 : 1, reason: '' }),
            down: () => this.patch(k, { vote: x.vote === -1 ? 0 : -1, reason: '' }),
            isUp: x.vote === 1 ? 'true' : 'false', isDown: x.vote === -1 ? 'true' : 'false',
            upInk: x.vote === 1 ? '#0a4cff' : '#60646c', downInk: x.vote === -1 ? '#0a4cff' : '#60646c',
            askReason: x.vote === -1 && !x.reason,
            thanked: x.vote === -1 && !!x.reason,
            reasons: ['Wrong', 'Unclear', "Didn't answer"].map((t) => ({ t, pick: () => {
              this.patch(k, { reason: t });
              post({ type: 'feedback', session: this.session, question: x.q, reason: t }).catch(() => {});
            } })),
            hasSrc: !x.local && (P.sources[x.topic] || []).length > 0,
            openSources: () => this.setState({ sheet: 'sources', src: k }),
          };
        }),
        offers: P.offers.map((o) => ({ ...o, act: 'Book a chat', go: book })),
        fitYes: P.fitYes, fitNo: P.fitNo,
        callNumber: P.phone, callHours: '',
        consentText: P.consent,
        replyTime: P.replyTime,
        showFollow: follow.length > 0 && !S.blocked && !busy,
        follow: follow.map((q) => ({ q, ask: () => this.ask(q) })),
        blocked: !!S.blocked,
        blockedText: S.blocked,
        open: !S.blocked,
        text: S.text,
        maxChars: max,
        showCount: S.text.length > max - 100,
        count: S.text.length + ' / ' + max,
        type: (e) => this.setState({ text: e.target.value.slice(0, max) }),
        submit: (e) => { e.preventDefault(); if (!busy) this.ask(S.text); },
        busy,
        canSend: !busy && live,
        showVoice: false,
        stop: () => {
          this.halt();
          const k = S.turns.length - 1;
          if (!last) return;
          if (last.raw) { this.patch(k, { phase: 'done' }); this.save(); } else this.setState({ turns: S.turns.slice(0, -1), text: last.q });
        },
        newChat: () => {
          this.halt();
          store.del('rl-history');
          this.session = uuid(); store.set('rl-session', this.session);
          this.setState({ turns: [], text: '', sheet: '' });
        },
        bookNow: book,
        // Close: back to the page they came from on this site, otherwise the home page.
        leave: (e) => {
          let back = false;
          try { const r = new URL(document.referrer); back = r.origin === window.location.origin && !r.pathname.startsWith('/chat'); } catch { /* no referrer */ }
          if (back && window.history.length > 1) { e.preventDefault(); window.history.back(); }
        },
        openMenu: () => this.setState({ sheet: 'menu' }),
        menuOpen: S.sheet === 'menu', statesOpen: false,
        bookFromMenu: () => { this.setState({ sheet: '' }); book(); },
        navLinks: P.nav,
        sourcesOpen: S.sheet === 'sources', scrim: !!S.sheet,
        closeSheets: () => this.setState({ sheet: '' }),
        sources: srcList,
      };
    }
  };
}

/** Plain text of an answer, for the history sent with the next question. */
function shapeText(raw) {
  const a = shape(raw);
  return [a.title, a.lead].concat(a.points.map((p) => '- ' + (p.b ? p.b + ' ' : '') + p.d), a.after ? [a.after] : []).filter(Boolean).join('\n');
}
