// 状態を持って、画面を切り替えるだけ
import { createSave, today } from './logic.js';
import { createStore } from './storage.js';
import { renderHome, renderMap, renderStage, renderBattle, renderParts, renderSettings, markEnter } from './screens.js';
import { setScene } from './fx.js';

const root = document.getElementById('app');
const SCREENS = { home: renderHome, map: renderMap, stage: renderStage, battle: renderBattle, parts: renderParts, settings: renderSettings };

let safeLocal = null;
try { safeLocal = window.localStorage; safeLocal.getItem('x'); } catch { safeLocal = null; }

const ctx = {
  save: createSave(),
  storeKind: 'local',
  store: null,
  today: () => today(),
  screen: { name: 'home', params: {} },
  setSave(next) {
    ctx.save = next;
    ctx.store?.save(next);
  },
  go(name, params = {}) {
    ctx.screen = { name, params };
    setScene(name);
    markEnter();
    render();
    window.scrollTo(0, 0);
  },
};

function render() {
  SCREENS[ctx.screen.name](root, ctx, ctx.screen.params);
}

// 読み込みが終わるまでは index.html の「読み込み中…」のまま（古い状態で遊ばせない）
(async () => {
  const store = await createStore({ claude: window.claude ?? null, local: safeLocal });
  ctx.store = store;
  ctx.save = await store.load();
  ctx.storeKind = store.kind;
  markEnter();
  render();
})();
