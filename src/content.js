import { WEB_DISTRICT, WEB_REVIEW } from './content-web.js';
// 教材データ。古代機械都市「コーディア」第1区（TypeScript）
// facility: そのステージで修復する施設。学ぶ内容のたとえになっている
// trace: 古代端末の「実行再生」。line=光らせる行（0始まり）、set=箱の中身、lock=const の箱、out=表示、note=ひと言
// diagram: 概念の動く図（archive.js）
// check: コードについての主張。tests/check-snippets.mjs が実際の TypeScript で確かめる
//   { compile: true|false }            … エラーにならない／なる（tsc --strict）
//   { compile: true, output: '...' }   … 動かしたときの表示（console.log の出力）

/** @typedef {{id:string, skill:string, type:'choice'|'bug'|'order', prompt:string, code?:string, choices?:string[], answer?:number, pieces?:string[], explain:string, check?:{compile:boolean, output?:string}}} Question */

const variables = {
  id: 'variables',
  title: '変数',
  facility: { name: '記憶の貯蔵庫', story: '値をしまっておく箱が並ぶ施設。箱に名前をつけ直せば、街はまた記憶を取り戻す。' },
  skill: { id: 'let-const', name: 'let と const' },
  slides: [
    {
      title: '変数は「名前つきの箱」',
      body: 'プログラムで使う値（数字や文字）を入れておく箱が「変数」。箱に名前をつけておくと、あとで名前を書くだけで中身を使える。',
      code: 'let count = 0;\nconsole.log(count);',
      check: { compile: true, output: '0' },
      trace: [{ line: 0, set: { count: '0' }, note: 'count という名前の箱を作り、0 を入れる' }, { line: 1, out: '0', note: '箱の中身を取り出して表示する' }],
    },
    {
      title: 'let：あとで中身を入れ替えられる箱',
      body: 'let（英語のふだんの意味は「〜させる」）で作った箱は、あとから別の値を入れ直せる。入れ直すことを「再代入」という。',
      code: 'let count = 0;\ncount = 1;\nconsole.log(count);',
      check: { compile: true, output: '1' },
      trace: [{ line: 0, set: { count: '0' }, note: '箱を作って 0 を入れる' }, { line: 1, set: { count: '1' }, note: '中身を 1 に入れ替える（再代入）' }, { line: 2, out: '1', note: '今の中身 1 を表示する' }],
    },
    {
      title: 'const：中身を変えない箱',
      body: 'const（constant＝「変わらないもの」の略）で作った箱は、最初に入れた値から変えられない。',
      code: 'const siteName = "Pentaro Works";\nconsole.log(siteName);',
      check: { compile: true, output: 'Pentaro Works' },
      trace: [{ line: 0, set: { siteName: '"Pentaro Works"' }, lock: ['siteName'], note: 'const の箱。入れたとたんに、ふたに鍵がかかる' }, { line: 1, out: 'Pentaro Works', note: '中身を表示する（読むのは自由）' }],
    },
    {
      title: '迷ったら const',
      diagram: 'let-const',
      body: 'まず const で書き、どうしても入れ替える必要があるときだけ let にする。「この値は変わらない」と読む人に伝わり、うっかり書き換える事故も防げる。',
    },
    {
      title: '= は「等しい」ではない',
      body: 'プログラムの = は「右の値を左の箱に入れる」という意味（代入）。算数の「等しい」とは違う。',
      code: 'let total = 100;\ntotal = total + 50;\nconsole.log(total);',
      check: { compile: true, output: '150' },
      trace: [{ line: 0, set: { total: '100' }, note: 'total に 100 を入れる' }, { line: 1, set: { total: '150' }, note: '右側を先に計算（100 + 50 = 150）してから、左の total に入れる' }, { line: 2, out: '150', note: '150 を表示する' }],
    },
  ],
  failures: [
    {
      wrong: 'const price = 1000;\nprice = 1200;',
      result: 'エラー：const で作った箱に、あとから値を入れようとした',
      why: 'const は「変えない」と約束した箱。値を変える予定があるなら let で作る。',
      check: { compile: false },
    },
    {
      wrong: 'console.log(message);\nconst message = "こんにちは";',
      result: 'エラー：箱を作る前に、中身を使おうとした',
      why: 'プログラムは上から順に動く。使う前に、先に箱を作っておく。',
      check: { compile: false },
    },
  ],
  scene: {
    title: '実際の場面：お知らせの件数',
    body: 'サイトの「お知らせ」の件数のように、読むたびに変わる値は let。サイト名や連絡先のメールアドレスのように変わらない値は const にする。const にしておけば、別の場所でうっかり書き換えてもエラーで気づける。',
    code: 'const shopName = "Pentaro Cafe";\nlet unread = 3;\nunread = unread - 1;\nconsole.log(shopName, unread);',
    check: { compile: true, output: 'Pentaro Cafe 2' },
  },
  quiz: [
    {
      id: 'v1', skill: 'let-const', type: 'choice',
      prompt: 'このコードはエラーになる？',
      code: 'const total = 500;\ntotal = 800;',
      choices: ['エラーになる', 'エラーにならない'],
      answer: 0,
      explain: 'const で作った箱には、あとから値を入れ直せない。変えたいなら let を使う。',
      check: { compile: false },
    },
    {
      id: 'v2', skill: 'let-const', type: 'choice',
      prompt: '何が表示される？',
      code: 'let point = 10;\npoint = point + 5;\nconsole.log(point);',
      choices: ['10', '15', '5', 'エラーになる'],
      answer: 1,
      explain: '右の point + 5（10 + 5 = 15）を計算してから、左の point に入れる。',
      check: { compile: true, output: '15' },
    },
    {
      id: 'v3', skill: 'let-const', type: 'choice',
      prompt: '実際の場面：サイトの「会社名」を入れる箱。どちらで作る？',
      choices: ['const', 'let'],
      answer: 0,
      explain: '会社名はページを見ている間に変わらない。変わらない値は const にする。',
    },
  ],
};

const types = {
  id: 'types',
  title: '型',
  facility: { name: '仕分けの歯車', story: '流れてくる値を、種類ごとに仕分ける歯車。種類を見分けられれば、ふたたび回りだす。' },
  skill: { id: 'type-annotation', name: '型注釈' },
  slides: [
    {
      title: '型は「値の種類」',
      diagram: 'sort',
      body: '型（type＝「種類」）は、値が数字なのか文字なのかといった種類のこと。TypeScript は型を見て、おかしな使い方をエラーで教えてくれる。',
    },
    {
      title: 'よく使う3つの型',
      body: 'number（数）…100 や 3.5\nstring（ひも→文字が並んだもの）…"こんにちは"\nboolean（真偽値。数学者ブールの名前から）…true か false の2つだけ',
      code: 'const age: number = 30;\nconst userName: string = "ぺんたろー";\nconst isMember: boolean = true;',
      check: { compile: true },
      trace: [{ line: 0, set: { age: '30' }, lock: ['age'], note: 'number（数）の箱に 30' }, { line: 1, set: { userName: '"ぺんたろー"' }, lock: ['userName'], note: 'string（文字）の箱に "ぺんたろー"' }, { line: 2, set: { isMember: 'true' }, lock: ['isMember'], note: 'boolean（真偽値）の箱に true' }],
    },
    {
      title: '型注釈：箱に種類を書いておく',
      body: '変数名のあとに「: 型」と書くと、その箱に入れてよい種類を決められる。これを型注釈（annotation＝「注釈、書き込み」）という。',
      code: 'let price: number = 1000;\nprice = 1200;\nconsole.log(price);',
      check: { compile: true, output: '1200' },
      trace: [{ line: 0, set: { price: '1000' }, note: 'number だけが入る箱を作り、1000 を入れる' }, { line: 1, set: { price: '1200' }, note: '1200 も number なので入れ替えられる' }, { line: 2, out: '1200', note: '1200 を表示する' }],
    },
    {
      title: '書かなくても型は決まる',
      body: '最初に入れた値から、TypeScript が型を決めてくれる（型推論。inference＝「推し量ること」）。let count = 0 なら count は number になる。',
      code: 'let count = 0;\ncount = 5;\nconsole.log(count);',
      check: { compile: true, output: '5' },
      trace: [{ line: 0, set: { count: '0' }, note: '0 を入れたので、count は number と決まる（型推論）' }, { line: 1, set: { count: '5' }, note: '5 も number なので入る' }, { line: 2, out: '5', note: '5 を表示する' }],
    },
    {
      title: '文字と数の「+」は意味が違う',
      body: '数どうしの + は足し算。文字が入ると + は「つなげる」になる。"3" は見た目が数字でも文字（string）。',
      code: 'console.log(3 + 2);\nconsole.log("3" + 2);',
      check: { compile: true, output: '5\n32' },
      trace: [{ line: 0, out: '5', note: '数どうしなので足し算：3 + 2 = 5' }, { line: 1, out: '32', note: '"3" は文字。文字が入ると + は「つなげる」になる' }],
    },
  ],
  failures: [
    {
      wrong: 'let price: number = 1000;\nprice = "1200円";',
      result: 'エラー：数の箱に文字を入れようとした',
      why: 'price は number と決めた箱。"1200円" は string なので入らない。単位の「円」は表示するときにつける。',
      check: { compile: false },
    },
    {
      wrong: 'const quantity = "3";\nconsole.log(quantity + 2);',
      result: 'エラーは出ないが、表示は 5 ではなく 32',
      why: '"3" は文字なので、+ は足し算ではなく「つなげる」になる。エラーにならない分、気づきにくい失敗。',
      check: { compile: true, output: '32' },
    },
  ],
  scene: {
    title: '実際の場面：フォームの入力は文字',
    body: '問い合わせフォームなどの入力欄の値（input.value）は、数字を入れても必ず文字（string）で届く。計算に使う前に Number() で数にする。下のコードの "2" が、入力欄から届いた値のつもり。',
    code: 'const inputValue = "2";\nconst quantity: number = Number(inputValue);\nconsole.log(quantity * 500);',
    check: { compile: true, output: '1000' },
  },
  quiz: [
    {
      id: 't1', skill: 'type-annotation', type: 'choice',
      prompt: 'このコードはエラーになる？',
      code: 'let isOpen: boolean = true;\nisOpen = "false";',
      choices: ['エラーになる', 'エラーにならない'],
      answer: 0,
      explain: '"false" は引用符で囲まれているので文字（string）。boolean の箱には true か false しか入らない。',
      check: { compile: false },
    },
    {
      id: 't2', skill: 'type-annotation', type: 'choice',
      prompt: '何が表示される？',
      code: 'const a = "10";\nconsole.log(a + 5);',
      choices: ['15', '105', 'エラーになる', '10'],
      answer: 1,
      explain: '"10" は文字なので、+ は「つなげる」になり 105 と表示される。',
      check: { compile: true, output: '105' },
    },
    {
      id: 't3', skill: 'type-annotation', type: 'choice',
      prompt: '実際の場面：入力欄の値 "4" を使って「4 × 300円」を計算したい。まずやることは？',
      choices: ['Number() で数にする', 'そのまま掛け算する', '"円" をつける', 'const を let に変える'],
      answer: 0,
      explain: '入力欄の値は文字で届く。Number("4") で数の 4 にしてから計算する。',
    },
  ],
};

const conditions = {
  id: 'conditions',
  title: '条件分岐',
  facility: { name: '分岐の水門', story: '条件によって水の流れを切り替える水門。正しく比べられれば、街に水が戻る。' },
  skill: { id: 'if-else', name: 'if と ===' },
  slides: [
    {
      title: '条件で動きを変える',
      diagram: 'gate',
      body: '「もし〜なら、これをする」をプログラムで書くのが条件分岐。if（「もし」）のあとの ( ) に条件を書く。',
      code: 'const stock = 0;\nif (stock === 0) {\n  console.log("売り切れ");\n}',
      check: { compile: true, output: '売り切れ' },
      trace: [{ line: 0, set: { stock: '0' }, lock: ['stock'], note: 'stock に 0 を入れる' }, { line: 1, note: 'stock === 0 を調べる → true。{ } の中に入る' }, { line: 2, out: '売り切れ', note: '「売り切れ」と表示する' }, { line: 3, note: 'if の終わり' }],
    },
    {
      title: 'else：そうでなければ',
      body: 'else（「そうでなければ」）をつけると、条件に合わなかったときの動きも書ける。',
      code: 'const age = 15;\nif (age >= 18) {\n  console.log("購入できます");\n} else {\n  console.log("購入できません");\n}',
      check: { compile: true, output: '購入できません' },
      trace: [{ line: 0, set: { age: '15' }, lock: ['age'], note: 'age に 15 を入れる' }, { line: 1, note: '15 >= 18 を調べる → false。if の中は飛ばす' }, { line: 3, note: 'そうでなければ（else）の中に入る' }, { line: 4, out: '購入できません', note: '「購入できません」と表示する' }, { line: 5, note: 'おしまい' }],
    },
    {
      title: '比べる記号',
      body: '=== 等しい　!== 等しくない\n> 大きい　< 小さい\n>= 以上　<= 以下\n比べた結果は boolean（true か false）になる。',
      code: 'const stock: number = 5;\nconsole.log(stock > 3);\nconsole.log(stock === 3);',
      check: { compile: true, output: 'true\nfalse' },
      trace: [{ line: 0, set: { stock: '5' }, lock: ['stock'], note: 'stock に 5 を入れる' }, { line: 1, out: 'true', note: '5 > 3 は正しいので true' }, { line: 2, out: 'false', note: '5 === 3 はまちがいなので false' }],
    },
    {
      title: '= と === は別もの',
      diagram: 'assign-compare',
      body: '= は「箱に入れる」。=== は「等しいか比べる」。比べるときは = を3つ並べる。',
    },
    {
      title: 'else if：3つ以上に分ける',
      body: '条件を上から順に調べ、最初に合ったところだけが動く。',
      code: 'const score = 72;\nif (score >= 80) {\n  console.log("A");\n} else if (score >= 60) {\n  console.log("B");\n} else {\n  console.log("C");\n}',
      check: { compile: true, output: 'B' },
      trace: [{ line: 0, set: { score: '72' }, lock: ['score'], note: 'score に 72 を入れる' }, { line: 1, note: '72 >= 80 → false。次の条件へ' }, { line: 3, note: '72 >= 60 → true。ここに入る' }, { line: 4, out: 'B', note: '「B」と表示する' }, { line: 7, note: '最初に合ったところだけ動き、残りの else は飛ばす' }],
    },
  ],
  failures: [
    {
      wrong: 'let stock = 5;\nif (stock = 0) {\n  console.log("売り切れ");\n}\nconsole.log(stock);',
      result: 'エラーは出ない。でも在庫が 5 だったのに 0 と表示される',
      why: '= は「入れる」なので、比べるつもりが stock に 0 を入れてしまっている。TypeScript でもエラーにならない、気づきにくい失敗。比べるときは ===。',
      check: { compile: true, output: '0' },
    },
    {
      wrong: 'const inputValue = "5";\nif (inputValue === 5) {\n  console.log("5個");\n}',
      result: 'エラー：文字の "5" と数の 5 を比べている',
      why: '型が違うので、TypeScript は「この比較は必ず false になる」とエラーを出す（== と書いても同じエラーになる）。Number(inputValue) で数にしてから比べる。',
      check: { compile: false },
    },
  ],
  scene: {
    title: '実際の場面：表示を切り替える',
    body: 'ログインしているかどうかでボタンの文字を変える、在庫が0なら「売り切れ」と出すなど、Webサイトの表示の切り替えは条件分岐で書く。',
    code: 'const isLoggedIn = false;\nif (isLoggedIn) {\n  console.log("マイページ");\n} else {\n  console.log("ログイン");\n}',
    check: { compile: true, output: 'ログイン' },
  },
  quiz: [
    {
      id: 'c1', skill: 'if-else', type: 'choice',
      prompt: '何が表示される？',
      code: 'const price = 3000;\nif (price >= 5000) {\n  console.log("送料無料");\n} else {\n  console.log("送料あり");\n}',
      choices: ['送料無料', '送料あり', '両方', '何も出ない'],
      answer: 1,
      explain: '3000 >= 5000 は false なので、else のほうが動く。',
      check: { compile: true, output: '送料あり' },
    },
    {
      id: 'c2', skill: 'if-else', type: 'bug',
      prompt: '「count が 0 なら表示する」つもりのコード。おかしいのはどの行？',
      choices: ['let count = 3;', 'if (count = 0) {', '  console.log("なし");', '}'],
      answer: 1,
      explain: '比べるつもりなのに = が1つで、count に 0 を入れてしまう。エラーにならないので気づきにくい。比べるときは === と書く。',
      check: { compile: true },
    },
    {
      id: 'c3', skill: 'if-else', type: 'order',
      prompt: '「在庫が0なら売り切れと表示する」コードになるように並べよう',
      pieces: ['const stock = 0;', 'if (stock === 0) {', '  console.log("売り切れ");', '}'],
      explain: '箱を作る → if で比べる → 中で表示 → } で閉じる、の順。',
      check: { compile: true, output: '売り切れ' },
    },
  ],
};

export const CITY = {
  name: 'コーディア',
  intro: '古代の言葉（コード）で動いていた機械都市。文明が滅び、機械はすべて止まった。修復士として言葉を学び、街を再建しよう。',
};
// id は保存データとの互換のため ts-forest のまま
export const MAP = { id: 'ts-forest', name: '第1区 TypeScript', stages: [variables, types, conditions] };
/** 区画の一覧。ステージはこの順に解放される（前のステージをクリアすると次が開く） */
export const DISTRICTS = [MAP, WEB_DISTRICT];
export const ALL_STAGES = DISTRICTS.flatMap((d) => d.stages);
export const districtOf = (stageId) => DISTRICTS.find((d) => d.stages.some((s) => s.id === stageId));

/** @type {Question[]} バトル専用の問題（第1区） */
const TS_REVIEW = [
  {
    id: 'rv1', skill: 'let-const', type: 'bug',
    prompt: 'エラーになるのはどの行？',
    choices: ['const title = "ようこそ";', 'let views = 0;', 'views = views + 1;', 'title = "こんにちは";'],
    answer: 3,
    explain: 'title は const で作ったので入れ直せない。views は let なので入れ直せる。',
    check: { compile: false },
  },
  {
    id: 'rv2', skill: 'let-const', type: 'order',
    prompt: '「いいね数を1増やして表示する」コードになるように並べよう',
    pieces: ['let likes = 9;', 'likes = likes + 1;', 'console.log(likes);'],
    explain: '箱を作る → 入れ直す → 表示する。使う前に箱を作るのが先。',
    check: { compile: true, output: '10' },
  },
  {
    id: 'rv3', skill: 'type-annotation', type: 'choice',
    prompt: '"Hello" の型はどれ？',
    choices: ['string', 'number', 'boolean'],
    answer: 0,
    explain: '引用符で囲まれた値は文字（string）。',
  },
  {
    id: 'rv4', skill: 'type-annotation', type: 'bug',
    prompt: 'エラーになるのはどの行？',
    choices: ['let total: number = 0;', 'total = total + 300;', 'total = "300円";', 'console.log(total);'],
    answer: 2,
    explain: 'total は number の箱。"300円" は文字なので入らない。',
    check: { compile: false },
  },
  {
    id: 'rv5', skill: 'if-else', type: 'choice',
    prompt: '何が表示される？',
    code: 'const hour = 20;\nif (hour < 12) {\n  console.log("おはよう");\n} else if (hour < 18) {\n  console.log("こんにちは");\n} else {\n  console.log("こんばんは");\n}',
    choices: ['おはよう', 'こんにちは', 'こんばんは'],
    answer: 2,
    explain: '20 < 12 も 20 < 18 も false なので、最後の else が動く。',
    check: { compile: true, output: 'こんばんは' },
  },
  {
    id: 'rv6', skill: 'if-else', type: 'choice',
    prompt: '「等しいか比べる」記号はどれ？',
    choices: ['===', '=', '=>'],
    answer: 0,
    explain: '= は「入れる」。比べるときは ===。',
  },
  // ── 12/1 追加：技ごとに7問（合計で技1つに12問） ──
  {
    id: 'rv7', skill: 'let-const', type: 'choice',
    prompt: '何が表示される？',
    code: 'let lives = 3;\nlives = lives - 1;\nlives = lives - 1;\nconsole.log(lives);',
    choices: ['1', '2', '3', 'エラーになる'],
    answer: 0,
    explain: '3 から1を2回引くので 1。let の箱は何度でも入れ直せる。',
    check: { compile: true, output: '1' },
  },
  {
    id: 'rv8', skill: 'let-const', type: 'choice',
    prompt: 'このコードはエラーになる？',
    code: 'let cartCount = 0;\ncartCount = 2;\nconsole.log(cartCount);',
    choices: ['エラーになる', 'エラーにならない'],
    answer: 1,
    explain: 'let で作った箱なので、あとから 2 を入れ直せる。',
    check: { compile: true, output: '2' },
  },
  {
    id: 'rv9', skill: 'let-const', type: 'bug',
    prompt: 'エラーになるのはどの行？',
    choices: ['const taxRate = 0.1;', 'let subtotal = 1000;', 'subtotal = 2000;', 'taxRate = 0.08;'],
    answer: 3,
    explain: 'taxRate は const で作ったので入れ直せない。subtotal は let なので入れ直せる。',
    check: { compile: false },
  },
  {
    id: 'rv10', skill: 'let-const', type: 'choice',
    prompt: '実際の場面：画像を切り替えるスライドで「今、何枚目か」を入れる箱。どちらで作る？',
    choices: ['let', 'const'],
    answer: 0,
    explain: '「次へ」を押すたびに変わる値なので let。変わらない値なら const。',
  },
  {
    id: 'rv11', skill: 'let-const', type: 'order',
    prompt: '「Hello, Pentaro」と表示するコードになるように並べよう',
    pieces: ['const firstName = "Pentaro";', 'const greeting = "Hello, " + firstName;', 'console.log(greeting);'],
    explain: 'greeting は firstName を使うので、firstName の箱が先。使う前に作る。',
    check: { compile: true, output: 'Hello, Pentaro' },
  },
  {
    id: 'rv12', skill: 'let-const', type: 'choice',
    prompt: '何が表示される？',
    code: 'console.log(points);\nlet points = 5;',
    choices: ['5', 'undefined', 'エラーになる'],
    answer: 2,
    explain: '箱を作る前に使っているのでエラー。プログラムは上から順に動く。',
    check: { compile: false },
  },
  {
    id: 'rv13', skill: 'let-const', type: 'choice',
    prompt: 'うっかり値を入れ直したとき、エラーで止めてくれるのはどっち？',
    choices: ['const', 'let'],
    answer: 0,
    explain: 'const は「変えない」と約束した箱なので、入れ直すとエラーで教えてくれる。',
  },
  {
    id: 'rv14', skill: 'type-annotation', type: 'choice',
    prompt: 'true の型はどれ？',
    choices: ['boolean', 'string', 'number'],
    answer: 0,
    explain: 'true と false の2つだけを持つ型が boolean。引用符で囲んだ "true" なら string になる。',
  },
  {
    id: 'rv15', skill: 'type-annotation', type: 'choice',
    prompt: 'このコードはエラーになる？',
    code: 'let stock: number = 10;\nstock = stock - 3;\nconsole.log(stock);',
    choices: ['エラーになる', 'エラーにならない'],
    answer: 1,
    explain: '10 - 3 の答え 7 も number なので、number の箱に入る。',
    check: { compile: true, output: '7' },
  },
  {
    id: 'rv16', skill: 'type-annotation', type: 'choice',
    prompt: '何が表示される？',
    code: 'const size = "2";\nconsole.log(Number(size) + 3);',
    choices: ['5', '23', 'エラーになる'],
    answer: 0,
    explain: 'Number("2") で数の 2 になってから足すので 5。Number() が無ければ "23" になる。',
    check: { compile: true, output: '5' },
  },
  {
    id: 'rv17', skill: 'type-annotation', type: 'bug',
    prompt: 'エラーになるのはどの行？',
    choices: ['let userName: string = "ぺんたろー";', 'let isMember: boolean = false;', 'isMember = true;', 'userName = 25;'],
    answer: 3,
    explain: 'userName は string の箱。25 は number なので入らない。',
    check: { compile: false },
  },
  {
    id: 'rv18', skill: 'type-annotation', type: 'choice',
    prompt: '型注釈を書いていないけれど、このコードはエラーになる？',
    code: 'let message = "こんにちは";\nmessage = 100;',
    choices: ['エラーになる', 'エラーにならない'],
    answer: 0,
    explain: '最初に文字を入れたので、message は string と決まっている（型推論）。数の 100 は入らない。',
    check: { compile: false },
  },
  {
    id: 'rv19', skill: 'type-annotation', type: 'order',
    prompt: '入力欄の値 "3" を数にして、2倍して表示するコードになるように並べよう',
    pieces: ['const inputValue = "3";', 'const amount: number = Number(inputValue);', 'console.log(amount * 2);'],
    explain: '入力の値を作る → Number() で数にする → 計算して表示する、の順。',
    check: { compile: true, output: '6' },
  },
  {
    id: 'rv20', skill: 'type-annotation', type: 'choice',
    prompt: '何が表示される？',
    code: 'console.log("1" + "1");',
    choices: ['11', '2', 'エラーになる'],
    answer: 0,
    explain: '両方とも文字なので、+ は「つなげる」になり 11。',
    check: { compile: true, output: '11' },
  },
  {
    id: 'rv21', skill: 'if-else', type: 'choice',
    prompt: '何が表示される？',
    code: 'const isMember = true;\nif (isMember) {\n  console.log("会員価格");\n} else {\n  console.log("通常価格");\n}',
    choices: ['会員価格', '通常価格', '両方'],
    answer: 0,
    explain: 'isMember が true なので、if のほうだけが動く。',
    check: { compile: true, output: '会員価格' },
  },
  {
    id: 'rv22', skill: 'if-else', type: 'choice',
    prompt: '何が表示される？',
    code: 'const total = 5000;\nif (total >= 5000) {\n  console.log("送料無料");\n} else {\n  console.log("送料500円");\n}',
    choices: ['送料無料', '送料500円'],
    answer: 0,
    explain: '>= は「以上」なので、ちょうど 5000 も含む。',
    check: { compile: true, output: '送料無料' },
  },
  {
    id: 'rv23', skill: 'if-else', type: 'bug',
    prompt: '「点数が80以上なら合格」と表示したいコード。おかしいのはどの行？',
    choices: ['const score: number = 80;', 'if (score > 80) {', '  console.log("合格");', '}'],
    answer: 1,
    explain: '> は「より大きい」なので 80 ちょうどが入らない。「以上」は >=。エラーにならない失敗。',
    check: { compile: true },
  },
  {
    id: 'rv24', skill: 'if-else', type: 'order',
    prompt: '「ログイン中なら マイページ、そうでなければ ログイン」と表示するコードになるように並べよう',
    pieces: ['const isLoggedIn: boolean = false;', 'if (isLoggedIn) {', '  console.log("マイページ");', '} else {', '  console.log("ログイン");', '}'],
    explain: 'if の中が「ログイン中」のとき、else の中が「そうでないとき」の動き。',
    check: { compile: true, output: 'ログイン' },
  },
  {
    id: 'rv25', skill: 'if-else', type: 'choice',
    prompt: '何が表示される？',
    code: 'const stock: number = 0;\nif (stock > 0) {\n  console.log("在庫あり");\n} else if (stock === 0) {\n  console.log("売り切れ");\n} else {\n  console.log("在庫エラー");\n}',
    choices: ['在庫あり', '売り切れ', '在庫エラー'],
    answer: 1,
    explain: '0 > 0 は false、次の 0 === 0 が true なので「売り切れ」。',
    check: { compile: true, output: '売り切れ' },
  },
  {
    id: 'rv26', skill: 'if-else', type: 'choice',
    prompt: '!== の意味はどれ？',
    choices: ['等しくない', '等しい', '以上'],
    answer: 0,
    explain: '! は「〜ではない」の印。!== で「等しくない」。',
  },
  {
    id: 'rv27', skill: 'if-else', type: 'choice',
    prompt: '実際の場面：カートが0個なら「カートは空です」と出したい。if の ( ) に入れる条件はどれ？',
    choices: ['cartCount === 0', 'cartCount = 0', 'cartCount > 0'],
    answer: 0,
    explain: '比べるのは ===。= だと 0 を入れてしまい、> 0 だと「1個以上」になる。',
  },
];

/** バトル専用の問題（全区画） */
export const REVIEW = [...TS_REVIEW, ...WEB_REVIEW];
