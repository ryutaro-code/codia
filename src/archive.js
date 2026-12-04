// 古代端末（アーカイブ）の演出：文字の打ち出し・コードの実行再生・概念の動く図。
// 文章は textContent で入れる。図の SVG は中身が固定の文字列だけ（利用者の入力は入らない）。

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}

/* ───── 文字の打ち出し ───── */
/** animate が false なら最初から全部出す。タップで一気に出す */
export function typewriter(text, animate) {
  const shown = el('span', { 'aria-hidden': 'true' });
  const box = el('p', { class: 'body-text tw' }, el('span', { class: 'sr-only' }, text), shown);
  if (!animate || reduced()) { shown.textContent = text; return box; }
  let i = 0;
  box.classList.add('typing');
  const finish = () => { i = text.length; shown.textContent = text; box.classList.remove('typing'); clearInterval(t); };
  const t = setInterval(() => {
    if (!box.isConnected && i > 0) { clearInterval(t); return; }
    i = Math.min(text.length, i + 2);
    shown.textContent = text.slice(0, i);
    if (i >= text.length) finish();
  }, 28);
  box.addEventListener('click', finish);
  return box;
}

/* ───── コードの実行再生 ───── */
const typeOf = (v) => (/^".*"$/.test(v) ? 'string' : v === 'true' || v === 'false' ? 'boolean' : /^-?\d/.test(v) ? 'number' : '');

/** slide: { code, trace }。autoplay なら少し待ってから自動で再生する */
export function traceView(slide, autoplay) {
  const lines = slide.code.split('\n');
  const steps = slide.trace;
  let k = -1; // 今の手順（-1 は実行前）
  let timer = null;

  const lineEls = lines.map((ln, i) => el('div', { class: 'tl' }, el('span', { class: 'ln' }, String(i + 1)), el('code', {}, ln || ' ')));
  const vars = el('div', { class: 'vars', 'aria-label': '箱の中身' });
  const out = el('div', { class: 'out', 'aria-label': '表示' });
  const note = el('p', { class: 'trace-note', 'aria-live': 'polite' }, '▶ を押すと、1行ずつ動きを再生します');
  const playBtn = el('button', { class: 'tbtn' }, '▶ 再生');
  const stepBtn = el('button', { class: 'tbtn' }, '1行すすむ');

  function draw(changed = []) {
    const state = {};
    const locks = new Set();
    const outs = [];
    for (let j = 0; j <= k; j++) {
      Object.assign(state, steps[j].set ?? {});
      (steps[j].lock ?? []).forEach((n) => locks.add(n));
      if (steps[j].out !== undefined) outs.push(steps[j].out);
    }
    lineEls.forEach((l, i) => l.classList.toggle('cur', k >= 0 && steps[k].line === i));
    vars.replaceChildren(...(Object.keys(state).length
      ? Object.entries(state).map(([name, v]) => el('div', { class: `vbox${changed.includes(name) ? ' changed' : ''}${locks.has(name) ? ' locked' : ''}` },
          el('span', { class: 'vname' }, name, locks.has(name) && el('span', { class: 'vlock' }, '鍵')),
          el('span', { class: 'vval' }, v),
          typeOf(v) && el('span', { class: 'vtype' }, typeOf(v))))
      : [el('span', { class: 'empty' }, '（箱はまだない）')]));
    out.replaceChildren(el('span', { class: 'out-label' }, '表示'), ...outs.map((o, i) =>
      el('div', { class: `out-line${i === outs.length - 1 && steps[k]?.out !== undefined ? ' new' : ''}` }, o)));
    note.textContent = k < 0 ? '▶ を押すと、1行ずつ動きを再生します' : steps[k].note;
    stepBtn.disabled = k >= steps.length - 1;
    playBtn.textContent = timer ? '一時停止' : k >= steps.length - 1 ? '↺ もう一度' : '▶ 再生';
  }
  function step() {
    if (k >= steps.length - 1) return false;
    k += 1;
    draw(Object.keys(steps[k].set ?? {}));
    return true;
  }
  function stop() { clearInterval(timer); timer = null; draw(); }
  function play() {
    if (k >= steps.length - 1) { k = -1; draw(); }
    timer = setInterval(() => {
      if (!wrap.isConnected) { clearInterval(timer); return; }
      if (!step()) stop();
    }, 1300);
    step();
    draw(k >= 0 ? Object.keys(steps[k].set ?? {}) : []);
  }
  playBtn.addEventListener('click', () => (timer ? stop() : play()));
  stepBtn.addEventListener('click', () => { if (timer) stop(); step(); });

  const wrap = el('div', { class: 'trace' },
    el('div', { class: 'trace-head' }, el('span', {}, '実行再生'), el('span', { class: 'dots', 'aria-hidden': 'true' }, '● ● ●')),
    el('div', { class: 'tcode' }, lineEls),
    vars, out, note,
    el('div', { class: 'tctl' }, playBtn, stepBtn));
  draw();
  if (autoplay && !reduced()) setTimeout(() => { if (wrap.isConnected && k < 0 && !timer) play(); }, 900);
  return wrap;
}

/* ───── 概念の動く図 ───── */
const SVG = {
  'let-const': `
    <text x="80" y="18" class="dg-cap">let：入れ替えできる</text>
    <text x="240" y="18" class="dg-cap">const：鍵がかかる</text>
    <g class="dg-box"><rect x="35" y="70" width="90" height="56" rx="6"/><text x="80" y="144">score</text></g>
    <g class="dg-box lockbox"><rect x="195" y="70" width="90" height="56" rx="6"/><text x="240" y="144">name</text>
      <g class="dg-lock"><rect x="271" y="58" width="16" height="13" rx="2"/><path d="M274 58 v-4 a5 5 0 0 1 10 0 v4" fill="none"/></g></g>
    <g class="chip old"><rect x="60" y="86" width="40" height="26" rx="5"/><text x="80" y="104">10</text></g>
    <g class="chip new"><rect x="60" y="86" width="40" height="26" rx="5"/><text x="80" y="104">20</text></g>
    <g class="chip keep"><rect x="212" y="86" width="56" height="26" rx="5"/><text x="240" y="104">"ぺん"</text></g>
    <g class="chip deny"><rect x="212" y="86" width="56" height="26" rx="5"/><text x="240" y="104">"たろ"</text></g>`,
  sort: `
    <text x="160" y="16" class="dg-cap">値は種類（型）ごとに仕分けられる</text>
    <path d="M0 62 H320" class="dg-belt"/>
    ${[60, 160, 260].map((x, i) => `<g class="dg-bin"><path d="M${x - 40} 100 v36 h80 v-36"/><text x="${x}" y="150">${['number', 'string', 'boolean'][i]}</text></g>`).join('')}
    ${[['30', 60, 0], ['"abc"', 160, 1], ['true', 260, 2], ['"30"', 160, 3]].map(([t, x, i]) =>
      `<g class="chip sorter" style="--x:${x}px;--d:${i * 1.3}s"><rect x="-26" y="36" width="52" height="24" rx="5"/><text x="0" y="53">${t}</text></g>`).join('')}`,
  gate: `
    <text x="160" y="16" class="dg-cap">条件の答えで、水の行き先が変わる</text>
    <path d="M10 80 H140" class="dg-water main"/>
    <path d="M150 80 C190 80 190 40 230 40 H310" class="dg-water tpath"/>
    <path d="M150 80 C190 80 190 120 230 120 H310" class="dg-water fpath"/>
    <g class="dg-flap"><path d="M150 80 l26 -16" /></g>
    <text x="270" y="32" class="dg-lbl t">true → { } の中</text>
    <text x="270" y="140" class="dg-lbl f">false → else</text>
    <text x="70" y="104" class="dg-lbl cond t">stock === 0 → true</text>
    <text x="70" y="104" class="dg-lbl cond f">stock === 0 → false</text>`,
  'assign-compare': `
    <text x="80" y="16" class="dg-cap">=　入れる</text>
    <text x="240" y="16" class="dg-cap">===　比べる</text>
    <g class="dg-box"><rect x="40" y="80" width="80" height="50" rx="6"/><text x="80" y="146">stock</text></g>
    <g class="chip pour"><rect x="60" y="92" width="40" height="26" rx="5"/><text x="80" y="110">5</text></g>
    <path d="M240 40 v84 M210 124 h60" class="dg-stand"/>
    <g class="dg-beam"><path d="M190 52 H290"/>
      <g class="pan"><rect x="170" y="56" width="44" height="24" rx="5"/><text x="192" y="73">stock</text></g>
      <g class="pan"><rect x="268" y="56" width="44" height="24" rx="5"/><text x="290" y="73">5</text></g></g>
    <text x="240" y="150" class="dg-lbl result">true</text>`,
  roundtrip: `
    <text x="160" y="16" class="dg-cap">依頼が行って、返事が戻る</text>
    ${[['ブラウザー', 40], ['サーバー', 160], ['データベース', 280]].map(([t, x]) =>
      `<g class="dg-box"><rect x="${x - 36}" y="58" width="72" height="44" rx="6"/><text x="${x}" y="85">${t}</text></g>`).join('')}
    <path d="M76 80 H124 M196 80 H244" class="dg-stand"/>
    <g class="chip trip go"><rect x="-30" y="108" width="60" height="22" rx="5"/><text x="0" y="123">予約内容</text></g>
    <g class="chip trip back"><rect x="-30" y="108" width="60" height="22" rx="5"/><text x="0" y="123">保存できた</text></g>`,
  dns: `
    <text x="160" y="16" class="dg-cap">名前から、宛先の番号を調べる</text>
    <g class="chip name"><rect x="4" y="62" width="120" height="26" rx="5"/><text x="64" y="80">booking.example</text></g>
    <g class="dg-box dnsbox"><rect x="132" y="50" width="56" height="50" rx="6"/><text x="160" y="80" class="dg-cap">DNS</text></g>
    <g class="chip addr"><rect x="196" y="62" width="120" height="26" rx="5"/><text x="256" y="80">192.0.2.10</text></g>
    <text x="64" y="112" class="dg-lbl">人が使う名前</text>
    <text x="256" y="112" class="dg-lbl t">データの宛先</text>`,
  status: `
    <text x="160" y="16" class="dg-cap">返ってきた番号で、表示を切り替える</text>
    ${[['201', '予約が完了しました', 't'], ['400', '日時を入力してください', 'f'], ['409', '別の時間を選んでください', 'f']].map(([n, msg, k], i) =>
      `<g class="st st${i}"><rect x="20" y="${34 + i * 40}" width="280" height="32" rx="6"/><text x="52" y="${55 + i * 40}" class="dg-lbl ${k}">${n}</text><text x="180" y="${55 + i * 40}">${msg}</text></g>`).join('')}`,
  'auth-gates': `
    <text x="160" y="16" class="dg-cap">門は2つ。「誰か」と「見てよいか」</text>
    <g class="gate g1"><path d="M110 40 V130 M110 40 h8 V130"/><text x="114" y="148">認証</text></g>
    <g class="gate g2"><path d="M210 40 V130 M210 40 h8 V130"/><text x="214" y="148">認可</text></g>
    <g class="chip walker"><rect x="-24" y="70" width="48" height="24" rx="5"/><text x="0" y="86">利用者</text></g>
    <text x="270" y="60" class="dg-lbl t ok">自分の予約→表示</text>
    <text x="270" y="112" class="dg-lbl ng">他人の予約→断る</text>`,
  boundary: `
    <text x="160" y="16" class="dg-cap">境目の すぐ前・ちょうど・すぐ後 を試す</text>
    <path d="M20 90 H300" class="dg-stand"/>
    <path d="M160 90 H300" class="dg-over"/>
    ${[['14:59', 80, '○ 取り消せる', 't'], ['15:00', 160, '○ 取り消せる', 't'], ['15:01', 240, '× 締切を過ぎた', 'ng']].map(([tm, x, r, k], i) =>
      `<g class="tick k${i}"><path d="M${x} 82 V98"/><text x="${x}" y="116">${tm}</text><text x="${x}" y="138" class="dg-lbl ${k}">${r}</text></g>`).join('')}
    <text x="160" y="62" class="dg-lbl">締切：6月19日 15:00（ちょうどを含む）</text>
    <path class="marker" d="M0 70 l-6 -10 h12Z"/>`,
};

export function diagram(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 320 160');
  svg.setAttribute('class', `diagram dg-${name}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', {
    'let-const': 'let の箱は中身を入れ替えられ、const の箱は鍵がかかって新しい値を弾く図',
    sort: '値がベルトで流れ、number・string・boolean の箱に仕分けられる図。"30" は文字なので string に入る',
    gate: '条件が true なら上の水路（if の中）、false なら下の水路（else）に水が流れる図',
    'assign-compare': '= は値を箱に入れ、=== は2つの値をてんびんで比べて true か false を出す図',
    roundtrip: 'ブラウザーからサーバー、データベースへ予約内容が届き、保存できたという返事がブラウザーへ戻る図',
    dns: 'ホスト名 booking.example を DNS に聞くと、IP アドレス 192.0.2.10 が返る図',
    status: 'ステータスコード 201・400・409 と、それぞれの画面の表示を順に光らせる図',
    'auth-gates': '利用者が認証と認可の2つの門を通り、自分の予約は表示され、他人の予約は断られる図',
    boundary: '締切 15:00 の前後で、14:59 と 15:00 は取り消せ、15:01 は締切を過ぎる図',
  }[name]);
  svg.innerHTML = SVG[name];
  return svg;
}

/** 古代端末の枠 */
export function terminal(label, ...kids) {
  return el('section', { class: 'terminal' },
    el('div', { class: 'term-bar' }, el('span', {}, label), el('span', { class: 'term-id', 'aria-hidden': 'true' }, 'ARCHIVE // CODIA')),
    el('div', { class: 'term-body' }, kids));
}
