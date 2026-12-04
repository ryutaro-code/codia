// 進み具合の保存。
// claude.ai では db（本人だけが読める data/users/<id>/rpg）に保存する。
// db が使えないとき（サインアウト中など）はブラウザの localStorage に保存する。
import { createSave } from './logic.js';

export const LOCAL_KEY = 'learning-rpg-save';

const withTimeout = (p, ms) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });

function normalize(data) {
  if (!data || typeof data !== 'object' || data.version !== 1) return createSave();
  const base = createSave();
  return {
    version: 1,
    cleared: Array.isArray(data.cleared) ? data.cleared : base.cleared,
    skills: data.skills && typeof data.skills === 'object' ? data.skills : base.skills,
    streak: data.streak && typeof data.streak === 'object' ? data.streak : base.streak,
    missed: Array.isArray(data.missed) ? data.missed.filter((x) => typeof x === 'string') : base.missed,
    xp: Number.isFinite(data.xp) && data.xp >= 0 ? data.xp : base.xp,
    parts: data.parts && typeof data.parts === 'object' ? data.parts : base.parts,
    made: Array.isArray(data.made) ? data.made.filter((x) => typeof x === 'string') : base.made,
  };
}

// 保存するときは savedAt（保存した時刻）をつけ、読むときに新しいほうを選ぶ
const stamp = (save) => ({ ...save, savedAt: Date.now() });
const timeOf = (data) => (data && typeof data.savedAt === 'number' ? data.savedAt : 0);

function localBackend(local) {
  return {
    async readRaw() {
      try { return JSON.parse(local.getItem(LOCAL_KEY)); } catch { return null; }
    },
    async write(stamped) {
      try { local.setItem(LOCAL_KEY, JSON.stringify(stamped)); } catch { /* 容量不足などは諦める */ }
    },
  };
}

/**
 * @param {{claude?: {use(name:string): Promise<any>} | null, local?: Storage | null, timeoutMs?: number}} deps
 */
export async function createStore({ claude = null, local = null, timeoutMs = 10000 } = {}) {
  const localB = local ? localBackend(local) : null;
  let ref = null;

  if (claude) {
    try {
      const [db, user] = await withTimeout(Promise.all([claude.use('db'), claude.use('user')]), timeoutMs);
      const uid = db && user ? await withTimeout(user.id(), timeoutMs) : null;
      if (uid) ref = db.doc(`data/users/${uid}/rpg`);
    } catch { /* db が使えなければ手元だけ */ }
  }
  const kind = ref ? 'db' : localB ? 'local' : 'none';

  async function writeAll(save) {
    const stamped = stamp(save);
    // 先に手元へ。db が失敗しても止まっても、手元には残る
    if (localB) await localB.write(stamped);
    if (ref) {
      try { await withTimeout(ref.set(stamped), timeoutMs); } catch { /* 次の保存でまた試す */ }
    }
  }

  // 保存は1つずつ。保存中に次が来たら、最後の内容だけを次に書く
  let running = null;
  let pending = null;
  async function drain() {
    while (pending) {
      const next = pending;
      pending = null;
      await writeAll(next);
    }
    running = null;
  }

  return {
    kind,
    async load() {
      const fromLocal = localB ? await localB.readRaw() : null;
      let fromDb = null;
      if (ref) {
        try {
          const snap = await withTimeout(ref.get(), timeoutMs);
          fromDb = snap.exists ? snap.data() : null;
        } catch { /* 読めなければ手元を使う。保存は db にも続ける */ }
      }
      // 新しいほうを使う（db に無ければ手元、手元に無ければ db）
      const pick = timeOf(fromLocal) > timeOf(fromDb) || !fromDb ? fromLocal : fromDb;
      return normalize(pick);
    },
    save(save) {
      pending = save;
      running ??= drain();
      return running;
    },
  };
}
