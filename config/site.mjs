// ブックピック（全年齢）の設定。サイト名やジャンルはここで変えられる。
export const site = {
  name: 'ブックピック',
  description: 'DMMブックスのコミック・文芸・ビジネス書の売れ筋と新刊を、タグ別のランキングでまとめたガイド。',
  // 公開URL（サイトマップ・検索結果の正規URLに使う）。独自ドメインにしたらここを変える
  url: 'https://mangadmmselect.pages.dev',
  // Google Search Console の「HTMLタグ」確認コード（content="..." の中身だけ）
  googleVerification: '5ncOoMcmi68ouDYgZSvUKoCdE23Bl0R23NENQqSCABQ',
  // Xアカウントは未開設。作ったらここに入れる。
  x: { handle: '', url: '' },
  // 記事を置くGitHubリポジトリ（下書き画面のリンクに使う）
  repo: 'anknon39/mangadmmSelect',
  // Cloudflare Web Analytics の計測トークン（公開されても問題ない値）
  analyticsToken: '',
  // 全年齢サイト。年齢確認は無し。
  adult: false,
  // 投稿文で使う語（電子書籍なので「配信」）
  releaseWord: '配信',
};

// 表示するジャンル。service / floor は `node scripts/fetch-dmm.mjs --floors --site FANZA` で確認・変更できる。
// 姉妹サイト（相互リンク）
// 姉妹サイト（相互リンク）。並び順どおりにフッターへ出る。
// このサイトからは他サイトへリンクしない。
// 成人向けサイトからの退出先になるため、ここから成人向けへ戻る導線は作らない。
// 書架チョイスとも結び付けない（成人向け → ここ → 書架チョイス という経路を作らないため）。
export const sisters = [];

export const dmm = {
  site: 'DMM.com',
  storeName: 'DMMブックス',
  hitsPerGenre: 100,
  // 広告リンク用のアフィリエイトID（登録サイトごとに発行される。末尾 -001 など）。
  // API検索用の -990 系はリンクには使えないので、必ずこちらを入れる。
  linkAffiliateId: '',
  // DMMブックス（全年齢）。floor_id は comic=19 / novel=21 / otherbooks=22。
  // FANZAブックス側にも同名のフロアがあるが、site: 'DMM.com' で全年齢側に解決される。
  // 写真集（photo=20）はグラビアが中心で、18歳未満の人の行き先になるこのサイトには入れない。
  genres: [
    { id: 'comic', label: 'コミック', service: 'ebook', floor: 'comic' },
    { id: 'novel', label: '文芸・ラノベ', service: 'ebook', floor: 'novel' },
    { id: 'business', label: 'ビジネス・実用', service: 'ebook', floor: 'otherbooks' },
  ],
};

export const genres = dmm.genres;

// 投稿生成スクリプトが使うURLの形
// 記事を置くGitHubリポジトリ（下書き画面からの公開に使う）
export const repo = 'anknon39/mangadmmSelect';

export const paths = { book: '/books/', tag: '/books/tag/', blog: '/books/blog/' };
