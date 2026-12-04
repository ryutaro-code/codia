// ゲームの決まり。画面には触れない純粋な関数だけを置く。
// 引数の save は変えず、いつも新しい save を返す。

export const MAX_LEVEL = 5;

/** @returns {{version:1, cleared:string[], skills:Record<string,{level:number,lastUpDate:string|null}>, streak:{count:number,lastDate:string|null}, missed:string[], xp:number, parts:Record<string,number>, made:string[]}} */
export function createSave() {
  return { version: 1, cleared: [], skills: {}, streak: { count: 0, lastDate: null }, missed: [], xp: 0, parts: {}, made: [] };
}

/** 答えた結果を覚える。間違えたら missed に入れ、正解したら外す（古い順、最大30件） */
export function noteAnswer(save, questionId, correct) {
  const rest = (save.missed ?? []).filter((id) => id !== questionId);
  const missed = correct ? rest : [...rest, questionId].slice(-30);
  return { ...save, missed };
}

const pad = (n) => String(n).padStart(2, '0');

/** 端末の現地時間で YYYY-MM-DD */
export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function previousDay(date) {
  const [y, m, d] = date.split('-').map(Number);
  return today(new Date(y, m - 1, d - 1));
}

export function isUnlocked(save, stageIds, stageId) {
  const i = stageIds.indexOf(stageId);
  if (i <= 0) return i === 0;
  return save.cleared.includes(stageIds[i - 1]);
}

export function touchStreak(save, date) {
  const { count, lastDate } = save.streak;
  if (lastDate === date) return save;
  const next = lastDate === previousDay(date) ? count + 1 : 1;
  return { ...save, streak: { count: next, lastDate: date } };
}

export function clearStage(save, stageId, skillId, date) {
  const cleared = save.cleared.includes(stageId) ? save.cleared : [...save.cleared, stageId];
  const skills = save.skills[skillId]
    ? save.skills
    : { ...save.skills, [skillId]: { level: 1, lastUpDate: date } };
  return touchStreak({ ...save, cleared, skills }, date);
}

export function recordCorrect(save, skillId, date) {
  let next = save;
  const skill = save.skills[skillId];
  if (skill && skill.lastUpDate !== date && skill.level < MAX_LEVEL) {
    next = { ...save, skills: { ...save.skills, [skillId]: { level: skill.level + 1, lastUpDate: date } } };
  }
  return touchStreak(next, date);
}

/** 表示用の連続日数。今日か昨日に遊んでいなければ途切れている（0） */
export function currentStreak(save, date) {
  const { count, lastDate } = save.streak;
  return lastDate === date || lastDate === previousDay(date) ? count : 0;
}

/**
 * 覚えた技の問題から n 問。
 * まず間違えた問題を最大 MISSED_PER_BATTLE 問。残りは、技をレベルの低い順に並べて
 * 1問ずつ順番に取る（低い技ほど多く出るが、どの技も出る）。最後に順番を混ぜる。
 */
export const MISSED_PER_BATTLE = 3;
export function pickBattle(save, pool, n = 5, rand = Math.random) {
  const shuffle = (arr) => arr.map((x) => ({ x, r: rand() })).sort((a, b) => a.r - b.r).map((p) => p.x);
  const learned = pool.filter((q) => save.skills[q.skill]);
  const missedIds = new Set(save.missed ?? []);
  const missed = shuffle(learned.filter((q) => missedIds.has(q.id)));
  const first = missed.slice(0, Math.min(MISSED_PER_BATTLE, n));
  const rest = pickRotation(save, learned.filter((q) => !missedIds.has(q.id)), n - first.length, shuffle);
  // 間違えた問題以外が足りなければ、残りの間違えた問題で埋める
  const extra = missed.slice(first.length, first.length + (n - first.length - rest.length));
  return shuffle([...first, ...rest, ...extra]);
}

function pickRotation(save, learned, n, shuffle) {
  const bySkill = new Map();
  for (const q of shuffle(learned)) {
    if (!bySkill.has(q.skill)) bySkill.set(q.skill, []);
    bySkill.get(q.skill).push(q);
  }
  const order = shuffle([...bySkill.keys()]).sort((a, b) => save.skills[a].level - save.skills[b].level);
  const picked = [];
  while (picked.length < n && order.some((k) => bySkill.get(k).length)) {
    for (const k of order) {
      if (picked.length >= n) break;
      const q = bySkill.get(k).shift();
      if (q) picked.push(q);
    }
  }
  return picked;
}

/* ───── 修復士の成長と落とし物 ───── */

/** 経験値から修復士レベルを出す。Lv n → n+1 に必要なのは 50 × n */
export function levelInfo(xp) {
  let level = 1;
  let rest = xp;
  while (rest >= 50 * level) { rest -= 50 * level; level += 1; }
  return { level, into: rest, need: 50 * level };
}

export function addXp(save, amount) {
  return { ...save, xp: (save.xp ?? 0) + amount };
}

/** 重みつきで1つ選ぶ。table: { id, weight }[] */
export function rollDrop(table, rand = Math.random) {
  const total = table.reduce((n, p) => n + p.weight, 0);
  let r = rand() * total;
  for (const p of table) {
    if (r < p.weight) return p.id;
    r -= p.weight;
  }
  return table[table.length - 1].id;
}

export function addPart(save, id) {
  const parts = { ...(save.parts ?? {}) };
  parts[id] = (parts[id] ?? 0) + 1;
  return { ...save, parts };
}

/* ───── 工房：部品を使って作る（設備・ネジ丸の改造・外伝） ───── */

/** cost: { 部品id: 個数 } が手持ちで足りるか */
export function canCraft(save, cost) {
  const parts = save.parts ?? {};
  return Object.entries(cost).every(([id, n]) => (parts[id] ?? 0) >= n);
}

/** 作る。部品を減らし、made に id を足す。足りない・作り済みなら save をそのまま返す */
export function craft(save, id, cost) {
  const made = save.made ?? [];
  if (made.includes(id) || !canCraft(save, cost)) return save;
  const parts = { ...(save.parts ?? {}) };
  for (const [p, n] of Object.entries(cost)) parts[p] -= n;
  return { ...save, parts, made: [...made, id] };
}

/** 区ごとに独立した解放。districts: { stages: { id }[] }[]。どの区も1つ目は最初から開く */
export function isUnlockedIn(save, districts, stageId) {
  const d = districts.find((x) => x.stages.some((s) => s.id === stageId));
  return d ? isUnlocked(save, d.stages.map((s) => s.id), stageId) : false;
}
