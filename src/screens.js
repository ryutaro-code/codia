// 画面の描画。文章はすべて textContent で入れる（HTML として差し込まない）
import { MAP, REVIEW, CITY, DISTRICTS, ALL_STAGES, districtOf } from './content.js';
import { play, cutin, audioSettings, setAudio } from './fx.js';
import { typewriter, traceView, diagram, terminal } from './archive.js';
import { isUnlockedIn, clearStage, recordCorrect, pickBattle, currentStreak, noteAnswer, addXp, levelInfo, rollDrop, addPart, canCraft, craft, MAX_LEVEL } from './logic.js';
import { BUDDY, homeLine, STAGE_LINES, battleLine, PROLOGUE, CHAPTERS, PARTS, partName, XP, BUILDS, MODS, SIDE_STORIES } from './story.js';

/** 小さな要素作成ヘルパー */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// 画面やステップが変わったときだけ、中身を少しずつずらして表示する（同じ画面の描き直しでは動かさない）
let entering = false;
export function markEnter() { entering = true; }

/** 画面を入れ替える。false や null は表示しない */
function show(root, ...kids) {
  const list = kids.flat().filter((k) => k != null && k !== false);
  if (entering) {
    list.forEach((k, i) => { k.classList?.add('enter'); k.style?.setProperty('--i', String(Math.min(i, 5))); });
    entering = false;
  }
  root.replaceChildren(...list);
}

/** 横に伸び縮みするバー。from から to へ動かす（幅ではなく transform で動かす） */
function bar(cls, from, to, attrs = {}) {
  const fill = h('i', { style: `transform:scaleX(${from})` });
  if (from !== to) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.transform = `scaleX(${to})`; }));
  return h('div', { class: cls, ...attrs }, fill);
}

/* ───── 相棒ネジ丸（工房での改造が見た目に出る） ───── */
let made = [];
const has = (id) => made.includes(id);
function buddySvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('aria-hidden', 'true');
  const antenna = has('m-antenna')
    ? '<path class="buddy-spring" d="M24 10 l-3 -1.5 l6 -1.5 l-6 -1.5 l6 -1.5 l-3 -1" stroke="var(--muted)" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    : '<path d="M24 3 V10" stroke="var(--muted)" stroke-width="2.5" stroke-linecap="round"/>';
  const lamp = has('m-lamp')
    ? '<rect class="buddy-lamp" x="21" y="0" width="6" height="5" rx="2.5" fill="var(--accent)" stroke="var(--glow)" stroke-width="1"/>'
    : '<circle class="buddy-lamp" cx="24" cy="4" r="3" fill="var(--glow)"/>';
  const armor = has('m-armor')
    ? '<circle cx="14" cy="32" r="3" fill="none" stroke="var(--code-bg)" stroke-width="1.5" stroke-dasharray="1.5 1.2"/><circle cx="34" cy="32" r="3" fill="none" stroke="var(--code-bg)" stroke-width="1.5" stroke-dasharray="1.5 1.2"/>'
    : '';
  const monocle = has('m-monocle')
    ? '<circle cx="29" cy="22" r="4.6" fill="none" stroke="var(--accent)" stroke-width="1.4"/><path d="M33.5 23 L37 30" stroke="var(--accent)" stroke-width="1"/>'
    : '';
  svg.innerHTML = `
    ${antenna}${lamp}
    <rect x="8" y="10" width="32" height="26" rx="11" fill="var(--accent)"/>
    <rect x="13" y="16" width="22" height="12" rx="6" fill="var(--code-bg)"/>
    <g class="buddy-eyes"><circle cx="19" cy="22" r="2.6" fill="var(--glow)"/><circle cx="29" cy="22" r="2.6" fill="var(--glow)"/></g>
    ${monocle}${armor}
    <circle cx="8" cy="23" r="3" fill="var(--muted)"/><circle cx="40" cy="23" r="3" fill="var(--muted)"/>
    <rect x="16" y="37" width="16" height="7" rx="3" fill="var(--muted)"/>`;
  return svg;
}
const buddy = (text) => h('div', { class: 'buddy' },
  h('div', { class: 'buddy-face' }, buddySvg()),
  h('p', { class: 'bubble' }, h('span', { class: 'sr-only' }, `${BUDDY.name}：`), text));

/** 修復士レベルの表示 */
function rankBox(xp) {
  const lv = levelInfo(xp ?? 0);
  return h('div', { class: 'rank' },
    h('span', { class: 'rank-lv' }, '修復士 ', h('b', {}, `Lv${lv.level}`)),
    bar('xpbar', lv.into / lv.need, lv.into / lv.need, { role: 'progressbar', 'aria-label': `次のレベルまで ${lv.need - lv.into}` }),
    h('span', { class: 'muted' }, `あと${lv.need - lv.into}`));
}

const ALL_QUESTIONS = [...ALL_STAGES.flatMap((s) => s.quiz), ...REVIEW];
const skillName = (id) => ALL_STAGES.find((s) => s.skill.id === id)?.skill.name ?? id;

const code = (text) => h('pre', { class: 'code' }, h('code', {}, text));
const pips = (level) => h('div', { class: 'pips', 'aria-label': `Lv${level}` },
  Array.from({ length: MAX_LEVEL }, (_, i) => h('i', { class: i < level ? 'on' : '' })));
const actions = (...btns) => h('div', { class: 'actions' }, btns);
const btn = (label, onclick, primary = false, disabled = false) =>
  h('button', { class: `btn${primary ? ' primary' : ''}`, onclick, disabled }, label);

/** 区ごとに独立した解放。どの区も1つ目は最初から挑戦できる */
const isOpen = (save, id) => isUnlockedIn(save, DISTRICTS, id);

/** その区で次に修復する施設（区を省くと全体の先頭から） */
function nextStage(save, district = null) {
  return (district ? district.stages : ALL_STAGES).find((s) => !save.cleared.includes(s.id) && isOpen(save, s.id));
}

// ホームで見ている区。進み具合ではなく画面の好みなので、この端末に覚えておく
const DISTRICT_KEY = 'learning-rpg-district';
function currentDistrict(save) {
  let id = null;
  try { id = window.localStorage.getItem(DISTRICT_KEY); } catch { /* 使えなければ覚えない */ }
  return DISTRICTS.find((d) => d.id === id)
    ?? DISTRICTS.find((d) => nextStage(save, d))
    ?? DISTRICTS[DISTRICTS.length - 1];
}
function chooseDistrict(id) {
  try { window.localStorage.setItem(DISTRICT_KEY, id); } catch { /* 保存できなくても今回は効く */ }
}

// 敵（暴走した古代機械）。色はテーマの値を使う
function foeSvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 72 72');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <path d="M36 4 V12" stroke="var(--muted)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="36" cy="4" r="3" fill="var(--danger)"/>
    <rect x="14" y="12" width="44" height="34" rx="6" fill="var(--danger)" opacity=".9"/>
    <rect x="20" y="20" width="32" height="14" rx="3" fill="var(--code-bg)"/>
    <circle cx="29" cy="27" r="4" fill="var(--accent)"/><circle cx="43" cy="27" r="4" fill="var(--accent)"/>
    <path d="M24 40 h24" stroke="var(--code-bg)" stroke-width="2.5" stroke-dasharray="3 3"/>
    <rect x="20" y="48" width="32" height="14" rx="3" fill="var(--muted)" opacity=".8"/>
    <circle cx="26" cy="64" r="5" fill="var(--ink)"/><circle cx="46" cy="64" r="5" fill="var(--ink)"/>
    <path d="M14 26 L6 34 M58 26 L66 34" stroke="var(--muted)" stroke-width="4" stroke-linecap="round"/>`;
  return svg;
}

// ホームの街並み。修復した施設に灯りがつく
function citySvg(save, district = MAP) {
  const lit = (id) => save.cleared.includes(id);
  const cls = (id) => `fac${lit(id) ? ' lit' : ''}`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 320 120');
  svg.setAttribute('role', 'img');
  const done = district.stages.filter((s) => save.cleared.includes(s.id)).length;
  svg.setAttribute('aria-label', `${district.name}の街並み。修復済み ${done} / ${district.stages.length} 施設`);
  const gearTeeth = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return `<rect x="-4" y="-34" width="8" height="10" rx="1" transform="rotate(${(a * 180) / Math.PI})"/>`;
  }).join('');
  const millBlades = [0, 90, 180, 270].map((a) => `<path d="M0 0 L4 -16 L-4 -16Z" transform="rotate(${a})" fill="var(--accent)"/>`).join('');
  const facilities = district.id === 'web' ? `
    <g class="${cls('web-overview')}"><path d="M16 104 V64 a20 14 0 0 1 40 0 V104Z"/><path class="win" d="M28 104 V76 h16 v28Z"/></g>
    <g class="${cls('computer')}"><path d="M62 104 V60 h34 v44Z M84 60 V30 h8 v30Z"/><circle class="win" cx="76" cy="84" r="8"/></g>
    <g class="${cls('network')}"><path d="M136 104 L140 26 h4 L148 104Z"/><circle class="win" cx="142" cy="24" r="5"/><path class="win" d="M128 40 a16 16 0 0 1 28 0" fill="none" stroke-width="3"/></g>
    <g class="${cls('web-app')}"><path d="M164 104 V58 h34 v46Z"/><rect class="win" x="171" y="66" width="20" height="12" rx="2"/><rect class="win" x="177" y="86" width="8" height="18"/></g>
    <g class="${cls('data-security')}"><path d="M228 104 V54 h34 v50Z"/><circle class="win" cx="245" cy="76" r="9"/><path d="M245 70 v12" stroke="var(--line)" stroke-width="2"/></g>
    <g class="${cls('dev-process')}"><path d="M266 104 V68 l16 -16 l16 16 V104Z"/><circle class="win" cx="282" cy="82" r="7"/></g>`
    : `
    <g class="${cls('variables')}">`;
  svg.innerHTML = `
    <g class="ruins">
      <path d="M0 104 V70 h14 v-12 h10 v46Z M118 104 V60 h8 v-8 h6 v52Z M300 104 V52 h10 v20 h10 v32Z"/>
    </g>
    ${facilities}${district.id === 'web' ? '' : `
      <rect x="22" y="40" width="74" height="64" rx="3"/>
      <g class="win">${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${30 + c * 22}" y="${48 + r * 18}" width="14" height="10" rx="1"/>`).join('')).join('')}</g>
    </g>
    <g class="${cls('types')}" transform="translate(172 62)">
      <g class="spin">${gearTeeth}<circle r="26"/><circle class="win" r="9"/></g>
    </g>
    <g class="${cls('conditions')}">
      <path d="M228 104 V46 h66 v58 h-14 V70 a19 19 0 0 0 -38 0 V104Z"/>
      <path class="water" d="M242 104 V78 h38 v26Z"/>
    </g>`}
    ${has('b-lamp') ? '<g class="build lamp"><path d="M108 104 V74 h6" stroke="var(--muted)" stroke-width="2" fill="none"/><circle class="glowdot" cx="116" cy="76" r="4"/></g>' : ''}
    ${has('b-mill') ? `<g class="build mill" transform="translate(212 34)"><path d="M-2.5 70 L0 0 L2.5 70Z" fill="var(--muted)"/><g class="spin">${millBlades}</g></g>` : ''}
    ${has('b-pipe') ? '<g class="build pipe"><path d="M2 104 V40 h8 v64" fill="var(--muted)"/><circle class="steam" cx="6" cy="34" r="4"/><circle class="steam s2" cx="9" cy="28" r="3"/></g>' : ''}
    ${has('b-tower') ? '<g class="build tower"><path d="M302 104 L306 30 h6 L316 104Z" fill="var(--muted)"/><circle class="glowdot" cx="309" cy="28" r="3.5"/></g>' : ''}
    <path d="M0 104.5 H320" class="ground"/>`;
  return svg;
}

const FOES = {
  'ts-forest': ['型ちがい機兵', '未定義の亡霊回路', 'うっかり代入の暴走歯車', '絡まり配線'],
  web: ['迷子の伝令機', '二重予約の影', '宛先ちがいの通信機', '鍵なし門番'],
};

/* ───────── ホーム ───────── */
export function renderHome(root, ctx) {
  made = ctx.save.made ?? [];
  const { save } = ctx;
  const here = currentDistrict(save);
  const next = nextStage(save, here);
  const other = DISTRICTS.find((d) => d !== here && nextStage(save, d));
  const skills = Object.entries(save.skills);
  const battleCount = pickBattle(save, ALL_QUESTIONS).length;

  show(root, 
    h('div', { class: 'top' },
      h('div', {}, h('p', { class: 'eyebrow' }, '古代機械都市'), h('h1', {}, CITY.name)),
      h('div', { class: 'row-tight' },
        h('button', { class: 'chip', onclick: () => ctx.go('settings') }, '設定'),
        h('span', { class: 'chip' }, '連続 ', h('b', {}, currentStreak(save, ctx.today())), ' 日'))),
    buddy(homeLine({ cleared: save.cleared.length, total: ALL_STAGES.length, streak: currentStreak(save, ctx.today()), hasSkills: skills.length > 0 })),
    rankBox(save.xp),
    h('div', { class: 'tabs', role: 'tablist', 'aria-label': '区画を選ぶ' }, DISTRICTS.map((d) =>
      h('button', {
        class: `tab${d === here ? ' on' : ''}`, role: 'tab', 'aria-selected': String(d === here),
        onclick: () => { if (d !== here) { chooseDistrict(d.id); markEnter(); renderHome(root, ctx); } },
      }, d.name))),
    h('section', { class: 'city' },
      citySvg(save, here),
      h('div', { class: 'top' },
        h('p', { class: 'eyebrow' }, here.name),
        h('span', { class: 'chip' }, '再建度 ', h('b', {}, `${rebuildRate(save, here)}%`))),
      save.cleared.length === 0 && h('p', { class: 'muted' }, CITY.intro)),
    ctx.storeKind === 'none' && h('p', { class: 'notice' }, 'この画面では進み具合を保存できません。閉じると最初からになります。'),

    next
      ? h('section', { class: 'panel lead' },
          h('p', { class: 'eyebrow' }, save.cleared.length ? '続きから' : 'はじめる'),
          h('h2', {}, `修復：${next.facility.name}`),
          h('p', { class: 'muted' }, `学ぶこと：${next.title}　覚える技：${next.skill.name}　・　3〜5分`),
          btn('修復に向かう', () => ctx.go('stage', { stageId: next.id }), true))
      : h('section', { class: 'panel' },
          h('h2', {}, `${here.name} の施設がすべて動いた`),
          other
            ? [h('p', { class: 'muted' }, `${other.name} には、まだ止まっている施設があります。`),
               btn(`${other.name} へ`, () => { chooseDistrict(other.id); markEnter(); renderHome(root, ctx); })]
            : h('p', { class: 'muted' }, '次の区画は準備中です。バトルで技を育てて、再建度を上げよう。')),

    h('section', { class: `panel${next ? '' : ' lead'}` },
      h('p', { class: 'eyebrow' }, '今日のバトル'),
      skills.length
        ? [h('h3', {}, `覚えた技 ${skills.length}個から ${battleCount}問`),
           h('p', { class: 'muted' }, '暴走した機械を鎮めよう。日をあけて正解すると技のレベルが上がり、再建度も上がります。1〜2分。'),
           btn('バトルに挑む', () => ctx.go('battle'), !next)]
        : h('p', { class: 'muted' }, 'ステージをクリアして技を覚えると、挑戦できます。')),

    skills.length > 0 && h('section', { class: 'stack' },
      h('h3', {}, '技'),
      h('div', { class: 'skills' }, skills.map(([id, s]) =>
        h('div', { class: 'skill' },
          h('span', {}, skillName(id), ' ', h('span', { class: 'lv' }, `Lv${s.level}`)),
          pips(s.level))))),

    actions(h('div', { class: 'row' }, btn('街の地図と記録', () => ctx.go('map')), btn('工房', () => ctx.go('parts')))),
  );
}

/* ───────── 設定（音） ───────── */
export function renderSettings(root, ctx) {
  const st = audioSettings();
  const rerender = () => renderSettings(root, ctx);
  const row = (label, key, volKey, note, onTest) => h('section', { class: 'panel setting' },
    h('div', { class: 'top' },
      h('h3', {}, label),
      h('button', {
        class: `switch${st[key] ? ' on' : ''}`, role: 'switch', 'aria-checked': String(st[key]), 'aria-label': `${label}を${st[key] ? 'オフ' : 'オン'}にする`,
        onclick: () => { setAudio({ [key]: !st[key] }); if (key === 'se' && !st[key]) play('select'); rerender(); },
      }, h('span', { class: 'knob' }), st[key] ? 'オン' : 'オフ')),
    h('label', { class: 'vol' }, h('span', {}, '音量'),
      h('input', {
        type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(st[volKey] * 100)), disabled: !st[key],
        'aria-label': `${label}の音量`,
        onchange: (e) => { setAudio({ [volKey]: Number(e.target.value) / 100 }); if (onTest) onTest(); },
      })),
    h('p', { class: 'muted' }, note));
  show(root,
    h('div', { class: 'top' }, h('div', {}, h('p', { class: 'eyebrow' }, CITY.name), h('h1', {}, '設定'))),
    buddy('音を出すときは、まわりに気をつけてね。電車の中ではイヤホンがいいよ'),
    row('BGM', 'bgm', 'bgmVol', '街では静かな曲、バトルでは速い曲が流れます。画面を閉じると止まります。'),
    row('効果音', 'se', 'seVol', '正解・不正解・鎮圧・再起動のときに鳴ります。', () => play('hit')),
    st.se && h('section', { class: 'stack' }, h('h3', {}, '効果音を試す'),
      h('div', { class: 'row' }, btn('正解', () => play('hit')), btn('施設の修復', () => play('clear')), btn('鎮圧', () => play('win')))),
    actions(btn('ホームへ戻る', () => ctx.go('home'))),
  );
}

/* ───────── 工房（部品庫） ───────── */
const rarityClass = (p) => (p.rarity === 'レア' ? 'rare' : p.rarity === 'めずらしい' ? 'uncommon' : 'common');
const costText = (cost, owned) => Object.entries(cost).map(([id, n]) => `${partName(id)} ${owned[id] ?? 0}/${n}`).join('　');

export function renderParts(root, ctx, params = {}) {
  made = ctx.save.made ?? [];
  const owned = ctx.save.parts ?? {};
  const seen = (id) => id in owned;
  const found = PARTS.filter((p) => seen(p.id)).length;
  const rerender = () => renderParts(root, ctx, params);

  const recipe = (item, kind) => {
    const done = has(item.id);
    const ok = canCraft(ctx.save, item.cost);
    return h('div', { class: `recipe${done ? ' done' : ''}` },
      h('div', { class: 'part-head' }, h('b', {}, item.name), done && h('span', { class: 'rarity' }, kind === 'story' ? '読める' : '完成')),
      kind !== 'story' && h('p', { class: 'muted' }, item.note),
      done
        ? (kind === 'story' && h('details', { class: 'chapter', open: params.opened === item.id }, h('summary', {}, '読む'), h('p', {}, item.body)))
        : [h('p', { class: 'cost' }, costText(item.cost, owned)),
           h('button', {
             class: 'btn small', disabled: !ok,
             onclick: () => {
               ctx.setSave(craft(ctx.save, item.id, item.cost));
               params.opened = item.id;
               play('levelup');
               cutin(kind === 'story' ? '記録を開いた' : '完成！', 'levelup', 1100, item.name);
               rerender();
             },
           }, kind === 'build' ? '建てる' : kind === 'mod' ? '改造する' : '開く')]);
  };

  show(root,
    h('div', { class: 'top' }, h('div', {}, h('p', { class: 'eyebrow' }, '部品を集めて作る'), h('h1', {}, '工房')),
      h('span', { class: 'chip' }, '部品 ', h('b', {}, found), ` / ${PARTS.length} 種`)),
    buddy(params.opened ? 'できたね！ 街もぼくも、少しずつ元に戻っていく' : found ? '部品がたまったら、街に設備を建てたり、ぼくを改造したりできるよ' : '暴走した機械を鎮めると、部品を落とすことがあるよ'),
    h('section', { class: 'stack' }, h('h3', {}, '持っている部品'),
      h('div', { class: 'parts' }, PARTS.map((p) => {
        const n = owned[p.id] ?? 0;
        return h('div', { class: `part${seen(p.id) ? '' : ' unknown'} r-${rarityClass(p)}` },
          h('div', { class: 'part-head' }, h('b', {}, seen(p.id) ? p.name : '？？？'), h('span', { class: 'rarity' }, p.rarity)),
          h('p', { class: 'muted' }, seen(p.id) ? p.note : 'まだ見つけていない'),
          seen(p.id) && h('span', { class: 'count' }, `×${n}`));
      }))),
    h('section', { class: 'stack' }, h('h3', {}, '街に建てる'), h('div', { class: 'recipes' }, BUILDS.map((b) => recipe(b, 'build')))),
    h('section', { class: 'stack' }, h('h3', {}, `${BUDDY.name}を改造する`), h('div', { class: 'recipes' }, MODS.map((m) => recipe(m, 'mod')))),
    h('section', { class: 'stack' }, h('h3', {}, '外伝'), h('div', { class: 'recipes' }, SIDE_STORIES.map((st) => recipe(st, 'story')))),
    actions(btn('ホームへ戻る', () => ctx.go('home'))),
  );
}

/** 再建度（区画ごと）：その区画の技のレベルの合計 ÷ 最大（施設の数 × Lv5） */
function rebuildRate(save, district) {
  const total = district.stages.reduce((n, s) => n + (save.skills[s.skill.id]?.level ?? 0), 0);
  return Math.round((total / (district.stages.length * MAX_LEVEL)) * 100);
}

/* ───────── マップ ───────── */
export function renderMap(root, ctx) {
  made = ctx.save.made ?? [];
  const { save } = ctx;
  const next = nextStage(save);
  const trail = (district) => {
    const nodes = [];
    district.stages.forEach((s, i) => {
      const done = save.cleared.includes(s.id);
      const open = isOpen(save, s.id);
      const cls = done ? 'done' : next?.id === s.id ? 'next' : open ? '' : 'locked';
      if (i > 0) nodes.push(h('div', { class: 'path' }));
      nodes.push(h('button', {
        class: `node ${cls}`, disabled: !open,
        onclick: () => ctx.go('stage', { stageId: s.id }),
        'aria-label': `${s.facility.name}（${s.title}）${done ? ' 再起動ずみ' : open ? '' : ' まだ入れません'}`,
      },
        h('span', { class: 'dot' }, done ? '✓' : open ? String(i + 1) : '・'),
        h('span', {}, h('span', { style: 'display:block' }, `${s.facility.name}（${s.title}）`),
          h('span', { class: 'muted' }, done ? `再起動ずみ　技：${s.skill.name}` : open ? `技：${s.skill.name}` : '前の施設を修復すると入れます'))));
    });
    return h('section', { class: 'stack' }, h('h2', {}, district.name), h('div', { class: 'trail' }, nodes));
  };
  show(root, 
    h('div', { class: 'top' }, h('div', {}, h('p', { class: 'eyebrow' }, `${CITY.name} の地図`), h('h1', {}, '街の地図と記録'))),
    DISTRICTS.map(trail),
    h('p', { class: 'muted' }, 'この先の区画（第3区 Web制作の仕事）は、遊んでみてから足します。'),
    h('section', { class: 'stack' },
      h('h3', {}, '記録の断片'),
      [PROLOGUE, ...ALL_STAGES.filter((s) => save.cleared.includes(s.id)).map((s) => CHAPTERS[s.id])].map((c) =>
        h('details', { class: 'chapter' }, h('summary', {}, c.title), h('p', {}, c.body))),
      save.cleared.length < ALL_STAGES.length && h('p', { class: 'muted' }, '施設を修復すると、続きが見つかります。')),
    actions(btn('ホームへ戻る', () => ctx.go('home'))),
  );
}

/* ───────── 問題（ステージとバトルで共通） ───────── */
function shuffled(arr, rand = Math.random) {
  const a = arr.map((x, i) => ({ x, i, r: rand() })).sort((p, q) => p.r - q.r);
  // 並べる問題で、最初から正しい順に並ばないようにする
  if (a.length > 1 && a.every((p, k) => p.i === k)) a.push(a.shift());
  return a.map((p) => p.x);
}

/** ただ混ぜる（元の順になってもよい） */
function mix(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * 1問を描く。answered(correct) を答えたときに1回だけ呼ぶ。
 * view: { picked?, order?, tray?, done? } を問題ごとに持つ
 */
function questionView(q, view, rerender, answered) {
  const parts = q.prompt ? [h('h3', {}, q.prompt)] : [];
  if (q.code) parts.push(code(q.code));

  if (q.type === 'order') {
    view.tray ??= shuffled(q.pieces);
    view.order ??= [];
    const place = (p) => { if (view.done) return; view.order.push(p); view.tray = view.tray.filter((x) => x !== p); rerender(); };
    const back = (p) => { if (view.done) return; view.order = view.order.filter((x) => x !== p); view.tray.push(p); rerender(); };
    parts.push(
      h('p', { class: 'muted' }, '下のかけらをタップして、上の枠に順に置きます。置いたかけらをタップすると戻せます。'),
      h('div', { class: `slots${q.text ? ' text' : ''}`, 'aria-label': '並べたもの' },
        view.order.map((p, i) => h('button', { class: 'piece', onclick: () => back(p) }, q.text ? `${i + 1}. ${p}` : p))),
      h('div', { class: `tray${q.text ? ' text' : ''}`, 'aria-label': '残りのかけら' },
        view.tray.map((p) => h('button', { class: 'piece', onclick: () => place(p) }, p))),
    );
    if (!view.done) {
      parts.push(h('div', { class: 'row' },
        btn('リセット', () => { view.tray = shuffled(q.pieces); view.order = []; rerender(); }),
        btn('答える', () => {
          view.done = true;
          view.correct = view.order.every((p, i) => p === q.pieces[i]);
          answered(view.correct);
          rerender();
        }, true, view.tray.length > 0)));
    } else if (!view.correct) {
      parts.push(h('p', { class: 'label good' }, '正しい順'),
        q.text ? h('ol', { class: 'right-order' }, q.pieces.map((p) => h('li', {}, p))) : code(q.pieces.join('\n')));
    }
  } else {
    const isBug = q.type === 'bug';
    // 選択肢は毎回並びを混ぜる（位置で答えを覚えないように）。行を選ぶ問題は行の順番どおり
    view.perm ??= isBug ? q.choices.map((_, i) => i) : mix(q.choices.map((_, i) => i));
    parts.push(h('div', { class: 'choices' }, view.perm.map((i) => {
      const c = q.choices[i];
      let cls = `choice${isBug ? ' codeline' : ''}`;
      if (view.done && i === q.answer) cls += ' correct';
      else if (view.done && i === view.picked) cls += ' wrong';
      return h('button', {
        class: cls, disabled: view.done,
        onclick: () => { view.done = true; view.picked = i; view.correct = i === q.answer; answered(view.correct); rerender(); },
      }, isBug ? [h('span', { class: 'ln' }, String(i + 1)), c] : c);
    })));
  }

  if (view.done) {
    parts.push(h('div', { class: `feedback ${view.correct ? 'good' : 'bad'}` },
      h('p', { class: `label ${view.correct ? 'good' : 'bad'}` }, view.correct ? '正解' : 'ざんねん'),
      h('p', {}, q.explain)));
  }
  return h('section', { class: 'stack' }, parts);
}

/* ───────── ステージ ───────── */
function stageSteps(stage) {
  return [
    ...stage.slides.map((s) => ({ kind: 'slide', ...s })),
    ...stage.failures.map((f) => ({ kind: 'failure', ...f })),
    { kind: 'scene', ...stage.scene },
    ...stage.quiz.map((q) => ({ kind: 'quiz', q })),
  ];
}

export function renderStage(root, ctx, params) {
  made = ctx.save.made ?? [];
  const stage = ALL_STAGES.find((s) => s.id === params.stageId);
  chooseDistrict(districtOf(stage.id).id); // ホームに戻ったとき、この区を見せる
  const steps = stageSteps(stage);
  params.i ??= 0;
  params.views ??= {};
  const rerender = () => renderStage(root, ctx, params);
  const quit = h('button', { class: 'btn ghost', onclick: () => ctx.go('home') }, 'やめる');

  if (params.cleared) {
    const isFirst = params.firstClear;
    const inDistrict = districtOf(stage.id).stages;
    const nextS = inDistrict[inDistrict.indexOf(stage) + 1]; // 次の施設は同じ区の中だけ
    const ch = CHAPTERS[stage.id];
    show(root, 
      h('p', { class: 'eyebrow' }, `${stage.facility.name} 再起動`),
      h('section', { class: 'panel lead' },
        h('p', { class: 'label gold' }, isFirst ? '施設が動きだした！ 技を覚えた' : 'おさらい完了'),
        h('h2', {}, `${stage.skill.name}　Lv${ctx.save.skills[stage.skill.id].level}`),
        h('p', { class: 'muted' }, `経験値 +${XP.stageClear}　${isFirst ? 'バトルで日をあけて正解すると、技のレベルが上がります。' : '技のレベルはバトルで上がります。'}`)),
      params.rankUp && h('p', { class: 'label good' }, `修復士 Lv${params.rankUp[0]} → Lv${params.rankUp[1]}`),
      isFirst && h('section', { class: 'panel chapter-found' },
        h('p', { class: 'label gold' }, '記録の断片を見つけた'),
        h('h3', {}, ch.title), h('p', {}, ch.body)),
      actions(
        nextS ? btn(`次の施設「${nextS.facility.name}」へ`, () => ctx.go('stage', { stageId: nextS.id }), true) : null,
        btn('ホームへ', () => ctx.go('home'), !nextS)),
    );
    return;
  }

  const step = steps[params.i];
  const pct = Math.round((params.i / steps.length) * 100);
  let body;
  let canNext = true;

  if (step.kind === 'slide') {
    // 古代端末の記録を再生する演出。文字の打ち出しは、そのスライドを初めて開いたときだけ
    params.typed ??= {};
    const first = !params.typed[params.i];
    params.typed[params.i] = true;
    const slideNo = stage.slides.indexOf(stage.slides.find((x) => x.title === step.title)) + 1;
    body = terminal(`記録 ${slideNo} / ${stage.slides.length}`,
      h('h2', { class: 'term-title' }, step.title),
      typewriter(step.body, first),
      step.diagram && diagram(step.diagram),
      step.figure && h('pre', { class: 'code figure' }, step.figure),
      step.trace ? traceView(step, first) : step.code && code(step.code));
  } else if (step.kind === 'failure') {
    body = h('section', { class: 'stack' },
      h('p', { class: 'label bad' }, step.belief ? 'よくある思い込み' : 'よくある失敗'),
      step.belief ? h('p', { class: 'belief' }, `「${step.belief}」`) : code(step.wrong),
      h('div', { class: 'feedback bad' }, h('p', { class: 'label bad' }, 'どうなる？'), h('p', {}, step.result)),
      h('div', { class: 'feedback' }, h('p', { class: 'label' }, 'なぜ？'), h('p', {}, step.why)));
  } else if (step.kind === 'scene') {
    body = h('section', { class: 'stack' },
      h('p', { class: 'label good' }, '実際の場面'),
      h('h2', {}, step.title.replace(/^実際の場面：/, '')), h('p', { class: 'body-text' }, step.body), step.code && code(step.code));
  } else {
    const view = (params.views[params.i] ??= {});
    body = h('div', { class: 'stack' },
      h('p', { class: 'label gold' }, `確認問題 ${params.i - steps.findIndex((s) => s.kind === 'quiz') + 1} / ${stage.quiz.length}`),
      questionView(step.q, view, rerender, (correct) => {
        // 間違えた問題は覚えておき、バトルで優先して出す（解説を見た直後のやり直しでは外さない）
        if (!correct) ctx.setSave(noteAnswer(ctx.save, step.q.id, false));
      }));
    canNext = view.done && view.correct;
    if (view.done && !view.correct) {
      show(root, header(), body, actions(btn('もう一度', () => { params.views[params.i] = {}; rerender(); }, true)));
      return;
    }
  }

  function header() {
    return h('div', { class: 'stack' },
      h('div', { class: 'top' }, h('p', { class: 'eyebrow' }, `修復：${stage.facility.name}（${stage.title}）`), quit),
      bar('progress', params.prevPct ?? pct / 100, pct / 100, { role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }));
  }

  const isLast = params.i === steps.length - 1;
  const head = header();
  params.prevPct = pct / 100;
  show(root, 
    head,
    params.i === 0 && buddy(STAGE_LINES[stage.id]),
    params.i === 0 && h('p', { class: 'story' }, stage.facility.story),
    body,
    actions(
      btn(isLast ? 'クリア！' : '次へ', () => {
        if (isLast) {
          params.firstClear = !ctx.save.skills[stage.skill.id];
          const lvBefore = levelInfo(ctx.save.xp ?? 0).level;
          ctx.setSave(addXp(clearStage(ctx.save, stage.id, stage.skill.id, ctx.today()), XP.stageClear));
          const lvAfter = levelInfo(ctx.save.xp).level;
          if (lvAfter > lvBefore) params.rankUp = [lvBefore, lvAfter];
          params.cleared = true;
          if (params.firstClear) { play('clear'); cutin('再起動！', 'levelup', 1400, `${stage.facility.name}　技「${stage.skill.name}」を覚えた`); }
        } else {
          params.i += 1;
        }
        markEnter();
        rerender();
        window.scrollTo(0, 0);
      }, true, !canNext),
      params.i > 0 && step.kind !== 'quiz' ? btn('前へ', () => { params.i -= 1; markEnter(); rerender(); }) : null,
    ),
  );
}

/* ───────── バトル ───────── */
export function renderBattle(root, ctx, params) {
  made = ctx.save.made ?? [];
  const rerender = () => renderBattle(root, ctx, params);
  if (!params.qs) {
    params.qs = pickBattle(ctx.save, ALL_QUESTIONS);
    params.i = 0;
    params.hits = 0;
    params.views = {};
    params.before = Object.fromEntries(Object.entries(ctx.save.skills).map(([k, v]) => [k, v.level]));
    const foeList = FOES[districtOf(ALL_STAGES.find((s) => s.skill.id === params.qs[0]?.skill)?.id)?.id ?? 'ts-forest'];
    params.foe = foeList[Math.floor(Math.random() * foeList.length)];
    params.revenge = new Set(ctx.save.missed ?? []);
    params.combo = 0;
    params.maxCombo = 0;
    params.xpBefore = ctx.save.xp ?? 0;
    params.line = battleLine('start');
  }
  const { qs } = params;
  if (qs.length === 0) { ctx.go('home'); return; }

  const hpLeft = qs.length - params.hits;
  const foe = h('section', { class: `foe${params.justHit ? ' hit' : ''}${hpLeft === 0 ? ' down' : ''}` },
    h('div', { class: 'foe-art' }, foeSvg(), params.justHit && h('span', { class: 'dmg', 'aria-hidden': 'true' }, '-1')),
    h('div', { class: 'stack', style: 'gap:6px' },
      h('div', { class: 'top' }, h('h3', {}, params.foe), h('span', { class: 'chip' }, 'HP ', h('b', {}, hpLeft), ` / ${qs.length}`)),
      bar('hp', (hpLeft + (params.justHit ? 1 : 0)) / qs.length, hpLeft / qs.length)));
  params.justHit = false;

  if (params.finished) {
    const ups = Object.entries(ctx.save.skills).filter(([k, v]) => v.level > (params.before[k] ?? 0));
    if (!params.fxDone) {
      params.fxDone = true;
      const perfect = params.hits === qs.length;
      // 落とし物：鎮めたら1つ、全問正解ならもう1つ
      params.drops = [];
      if (hpLeft === 0) {
        for (let k = 0; k < (perfect ? 2 : 1); k++) {
          const id = rollDrop(PARTS);
          params.drops.push({ id, isNew: !(ctx.save.parts?.[id]) });
          ctx.setSave(addPart(ctx.save, id));
        }
      }
      const lvA = levelInfo(params.xpBefore).level;
      const lvB = levelInfo(ctx.save.xp ?? 0).level;
      if (lvB > lvA) params.rankUp = [lvA, lvB];
      if (hpLeft === 0) {
        play('win');
        cutin(perfect ? '完全鎮圧！' : '鎮圧！', 'win', 1300,
          params.rankUp ? `修復士 Lv${params.rankUp[1]} になった` : ups.length ? `技のレベルが上がった（${ups.length}つ）` : '');
      } else if (ups.length) {
        play('levelup');
      }
    }
    show(root, 
      foe,
      h('section', { class: 'panel lead' },
        h('p', { class: 'label gold' }, hpLeft === 0 ? '暴走を鎮めた！' : '機械に逃げられた'),
        h('h2', {}, `${qs.length}問中 ${params.hits}問 正解`),
        params.maxCombo >= 2 && h('p', { class: 'muted' }, `最大 ${params.maxCombo}連続正解`),
        ups.length
          ? h('div', { class: 'skills' }, ups.map(([k, v]) =>
              h('div', { class: 'skill' }, h('span', {}, skillName(k), ' ', h('span', { class: 'lv' }, `Lv${params.before[k]} → Lv${v.level}`)), pips(v.level))))
          : h('p', { class: 'muted' }, '技は1日に1回まで育ちます。明日また正解すると、レベルが上がります。'),
        h('p', { class: 'muted' }, `経験値 +${(ctx.save.xp ?? 0) - params.xpBefore}`),
        params.rankUp && h('p', { class: 'label good' }, `修復士 Lv${params.rankUp[0]} → Lv${params.rankUp[1]}`)),
      params.drops.length
        ? h('section', { class: 'panel drops' },
            h('p', { class: 'label gold' }, '落とし物を拾った'),
            params.drops.map((d, i) => h('div', { class: 'drop', style: `--d:${i}` },
              h('b', {}, partName(d.id)), ' ', h('span', { class: 'rarity' }, PARTS.find((p) => p.id === d.id).rarity),
              d.isNew && h('span', { class: 'tag' }, 'はじめて'))))
        : buddy('逃げられちゃった。次は全部鎮めて、部品を拾おう'),
      actions(btn('ホームへ', () => ctx.go('home'), true), btn('もう一戦', () => ctx.go('battle'))),
    );
    return;
  }

  const q = qs[params.i];
  const view = (params.views[params.i] ??= {});
  const quit = h('button', { class: 'btn ghost', onclick: () => ctx.go('home') }, 'にげる');
  const head = h('div', { class: 'top' },
    h('p', { class: 'eyebrow' }, `${params.i + 1} / ${qs.length}問目　技：${skillName(q.skill)}`,
      params.revenge.has(q.id) && h('span', { class: 'tag' }, 'リベンジ')),
    quit);

  // 選択肢を見ないと答えを考えられない形（行を選ぶ・並べる）は、思い出す画面を飛ばす
  if (q.type !== 'choice') view.revealed = true;
  if (!view.revealed) {
    // まず頭の中で思い出す
    show(root, head, foe,
      params.i === 0 && buddy(params.line),
      h('section', { class: 'stack' }, h('h3', {}, q.prompt), q.code && code(q.code),
        h('p', { class: 'recall' }, '答えを頭の中で思い浮かべてから、選択肢を見よう')),
      actions(btn('選択肢を見る', () => { view.revealed = true; rerender(); }, true)));
    return;
  }

  const qv = questionView({ ...q, code: undefined, prompt: null }, view, rerender, (correct) => {
    ctx.setSave(noteAnswer(ctx.save, q.id, correct));
    params.combo = correct ? params.combo + 1 : 0;
    params.maxCombo = Math.max(params.maxCombo, params.combo);
    play(correct ? 'hit' : 'miss');
    params.line = battleLine(correct ? 'correct' : 'wrong');
    if (correct) {
      params.hits += 1;
      params.justHit = true;
      ctx.setSave(addXp(recordCorrect(ctx.save, q.skill, ctx.today()), XP.battleCorrect));
    }
  });
  const isLast = params.i === qs.length - 1;
  show(root, head, foe,
    view.done ? buddy(params.line) : params.i === 0 && q.type !== 'choice' && buddy(params.line),
    h('section', { class: 'stack' }, h('h3', {}, q.prompt), q.code && code(q.code)),
    qv,
    actions(view.done
      ? btn(isLast ? '結果を見る' : '次の問題', () => {
          if (isLast) params.finished = true; else params.i += 1;
          markEnter();
          rerender();
          window.scrollTo(0, 0);
        }, true)
      : null));
}
