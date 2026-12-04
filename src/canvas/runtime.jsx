// Renders a design canvas board (see scripts/canvas-compile.mjs) with Preact: the board's markup with {{holes}},
// <sc-for> and <sc-if>, driven by a Component class with renderVals() like on the canvas. Runs on the server for the
// first paint and in the browser after that.
import { h, Fragment } from 'preact';
import { useEffect, useReducer, useRef, useState } from 'preact/hooks';

export class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; }
  setState(patch) {
    this.state = { ...this.state, ...(typeof patch === 'function' ? patch(this.state) : patch) };
    if (this._update) this._update();
  }
}

const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
function lookup(path, scope) {
  if (path === 'true') return true;
  if (path === 'false') return false;
  let v = scope;
  for (const k of path.split('.')) { if (v == null) return undefined; v = v[k]; }
  return v;
}
function fill(s, scope) {
  const whole = s.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
  if (whole) return lookup(whole[1], scope);
  return s.replace(HOLE, (_, p) => { const v = lookup(p, scope); return v == null || v === false ? '' : String(v); });
}

const BOOL = new Set(['required', 'checked', 'disabled', 'hidden', 'selected', 'readonly', 'multiple', 'autofocus', 'novalidate']);
const EVENTS = { onclick: 'onClick', onsubmit: 'onSubmit', onchange: 'onChange', oninput: 'onInput', onkeydown: 'onKeyDown', onfocus: 'onFocus' };

function node(n, scope, key) {
  if (typeof n === 'string') return fill(n, scope);
  const [tag, attrs, kids] = n;
  if (tag === 'sc-for') {
    const list = lookup(attrs.list.replace(/[{}\s]/g, ''), scope) || [];
    const as = attrs.as;
    return h(Fragment, { key }, list.map((item, i) => h(Fragment, { key: i }, kids.map((k, j) => node(k, { ...scope, [as]: item }, j)))));
  }
  if (tag === 'sc-if') {
    const v = lookup(attrs.value.replace(/[{}\s]/g, ''), scope);
    return v ? h(Fragment, { key }, kids.map((k, j) => node(k, scope, j))) : null;
  }
  const props = { key };
  for (const [name, raw] of Object.entries(attrs)) {
    let v = fill(raw, scope);
    if (name in EVENTS) {
      if (typeof v !== 'function') continue;
      // A canvas onChange on a text box fires on every key, like React.
      const ev = name === 'onchange' && (tag === 'textarea' || (tag === 'input' && !/checkbox|radio/.test(attrs.type || ''))) ? 'onInput' : EVENTS[name];
      props[ev] = v;
      continue;
    }
    if (typeof v === 'function') continue;
    if (BOOL.has(name)) { v = v === '' || v === true || v === 'true' || v === name; if (!v) continue; }
    if (name === 'href' && attrs['data-ask'] !== undefined && v === '/chat') {
      const q = fill(attrs['data-ask'], scope);
      if (q) v = '/chat?q=' + encodeURIComponent(q);
    }
    props[name] = v;
  }
  return h(tag, props, kids.map((k, j) => node(k, scope, j)));
}

/** One board: its markup plus its logic. Timers and listeners only start when `active`. */
export function Board({ tree, Logic, props, active = true }) {
  const ref = useRef(null);
  if (!ref.current) ref.current = new Logic(props);
  const inst = ref.current;
  const [, force] = useReducer((x) => x + 1, 0);
  inst._update = force;
  useEffect(() => {
    if (!active) return undefined;
    if (inst.componentDidMount) inst.componentDidMount();
    return () => { if (inst.componentWillUnmount) inst.componentWillUnmount(); };
  }, [active]);
  return node(tree, inst.renderVals(), 0);
}

/** The desktop board above 760px and the phone board at 760px and below. Both render on the server, and CSS shows the
 *  right one; in the browser only the one in view is kept and run. */
export function Responsive({ desk, phone }) {
  const [mode, setMode] = useState(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const pick = () => setMode(mq.matches ? 'phone' : 'desk');
    pick();
    mq.addEventListener('change', pick);
    return () => mq.removeEventListener('change', pick);
  }, []);
  return h(Fragment, null, [
    mode !== 'phone' ? h('div', { class: 'cv-desk', key: 'd' }, desk(mode === 'desk')) : null,
    mode !== 'desk' ? h('div', { class: 'cv-phone', key: 'p' }, phone(mode === 'phone')) : null,
  ]);
}
