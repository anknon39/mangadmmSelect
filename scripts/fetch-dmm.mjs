// DMM Webサービス API（商品情報API v3 / ItemList）から電子書籍の売れ筋を取得して JSON に保存する。
// DMM Webサービスから作品を取得する共通スクリプト。このサイトは全年齢（DMM.com）側。
//
//   node scripts/fetch-dmm.mjs --config config/site.mjs --out data/books.json
//   node scripts/fetch-dmm.mjs --config adult-site/config/site.mjs --out adult-site/data/books.json
//   node scripts/fetch-dmm.mjs --floors --site DMM.com … 使えるサービス／フロアの一覧を表示
//
// 必要な環境変数：
//   DMM_API_ID        … APIキー
//   DMM_AFFILIATE_ID  … API呼び出し用（末尾 -990〜-999）。検索専用で、広告リンクには使えない
//   DMM_LINK_ID       … 広告リンク用（登録サイトごとのID。末尾 -001 など）。
//                       省略時は config の linkAffiliateId、それも無ければAPI用IDを使う
import { writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = process.env.DMM_API_BASE || 'https://api.dmm.com/affiliate/v3';
const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

// .env を簡易読み込み（ローカル実行用）
try {
  const env = await readFile(new URL('../.env', import.meta.url), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const { DMM_API_ID, DMM_AFFILIATE_ID, DMM_LINK_ID } = process.env;
if (!DMM_API_ID || !DMM_AFFILIATE_ID) {
  console.error('DMM_API_ID と DMM_AFFILIATE_ID を設定してください（.env.example 参照）');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, params) {
  const qs = new URLSearchParams({ api_id: DMM_API_ID, affiliate_id: DMM_AFFILIATE_ID, output: 'json', ...params });
  const res = await fetch(`${BASE}/${path}?${qs}`);
  // URL には ID が含まれるので、エラー表示に URL は出さない
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (String(json.result?.status) !== '200') throw new Error(`API status ${json.result?.status}: ${json.result?.message || ''}`);
  return json.result;
}

// --floors：フロア一覧を表示して終了（config の service / floor を決めるとき用）
if (args.includes('--floors')) {
  const want = arg('--site');
  const r = await call('FloorList', {});
  for (const site of r.site || []) {
    if (want && site.name !== want && site.code !== want) continue;
    console.log(`== ${site.name}`);
    for (const s of site.service || []) {
      for (const f of s.floor || []) console.log(`service=${s.code}  floor=${f.code}  (${s.name} / ${f.name})`);
    }
  }
  process.exit(0);
}

const configPath = resolve(arg('--config') || 'config/site.mjs');
const outPath = resolve(arg('--out') || 'data/books.json');
const { dmm } = await import(pathToFileURL(configPath).href);

// APIが返すリンクには検索用IDが入っているので、広告リンク用IDに差し替える。
// 検索用IDのままだと「この広告リンクは無効になっており、現在使用できません」になる。
const LINK_ID = DMM_LINK_ID || dmm.linkAffiliateId || '';
function toLinkUrl(url) {
  if (!url || !LINK_ID) return url;
  return url.replace(/([?&]af_id=)[^&]*/, `$1${encodeURIComponent(LINK_ID)}`);
}

if (!dmm?.genres?.length) {
  console.error(`${configPath} に dmm 設定（site と genres）がありません`);
  process.exit(1);
}

const pick = (list) => (Array.isArray(list) ? list.map((x) => x.name).filter(Boolean).join('/') : '');
const books = new Map();

for (const g of dmm.genres) {
  // APIは1回に最大100件しか返さない。それ以上ほしいときは offset でページを送る。
  const target = dmm.hitsPerGenre || 60;
  try {
    let got = 0;
    for (let offset = 1; got < target; offset += 100) {
      const hits = Math.min(100, target - got);
      const r = await call('ItemList', {
        site: dmm.site,
        service: g.service,
        floor: g.floor,
        sort: 'rank', // 売れ筋順
        hits: String(hits),
        offset: String(offset),
        ...(g.keyword ? { keyword: g.keyword } : {}),
      });
      const items = r.items || [];
      if (!items.length) break;
      items.forEach((it, i) => {
      const id = it.content_id;
      if (!id) return;
      const existing = books.get(id);
      if (existing) {
        if (!existing.genres.includes(g.id)) existing.genres.push(g.id);
        existing.rank[g.id] = offset + i;
        return;
      }
      const price = Number(String(it.prices?.price ?? '').replace(/[^\d]/g, '')) || null;
      books.set(id, {
        isbn: id, // ページのURLに使うID（DMMでは content_id）
        title: it.title,
        author: pick(it.iteminfo?.author),
        publisher: pick(it.iteminfo?.manufacture) || pick(it.iteminfo?.label) || '',
        price,
        salesDate: (it.date || '').slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y}年${+m}月${+d}日`),
        caption: '',
        image: it.imageURL?.large || it.imageURL?.list || '',
        storeUrl: toLinkUrl(it.affiliateURL || it.URL),
        store: dmm.storeName,
        reviewAverage: Number(it.review?.average) || 0,
        reviewCount: Number(it.review?.count) || 0,
        // 作品についているジャンルタグを #ハッシュタグ として保存
        tags: Array.isArray(it.iteminfo?.genre) ? it.iteminfo.genre.map((x) => x.name).filter(Boolean) : [],
        series: (it.iteminfo?.series || []).map((x) => ({ id: String(x.id), name: x.name })).find((x) => x.name) || null,
        genres: [g.id],
        rank: { [g.id]: offset + i },
      });
      });
      got += items.length;
      if (items.length < hits) break;
      await sleep(1000);
    }
    console.log(`${g.label}: ${got}件`);
  } catch (e) {
    console.error(`${g.label} 失敗: ${e.message}`);
  }
  await sleep(1000);
}

// 一度載せた作品は、ランキングから外れても消さずに残す。
// 消すとページが404になり、検索から流入していた実績ごと失う。
// 残したものは archived を立て、一覧やランキングには出さない。
let previous = [];
try {
  previous = JSON.parse(await readFile(outPath, 'utf8')).books || [];
} catch {
  previous = [];
}

// data/revive.txt に content_id を並べると、その作品を取り直して復活させる
try {
  const ids = (await readFile(new URL('../data/revive.txt', import.meta.url), 'utf8'))
    .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const have = new Set([...books.keys(), ...previous.map((b) => b.isbn)]);
  for (const cid of ids.filter((id) => !have.has(id))) {
    try {
      const r = await call('ItemList', { site: dmm.site, service: dmm.genres[0].service, floor: dmm.genres[0].floor, cid, hits: '1' });
      const it = (r.items || [])[0];
      if (!it) { console.log(`復活できず（DMMに無い）: ${cid}`); continue; }
      previous.push({
        isbn: it.content_id,
        title: it.title,
        author: pick(it.iteminfo?.author),
        publisher: pick(it.iteminfo?.manufacture) || pick(it.iteminfo?.label) || '',
        price: Number(String(it.prices?.price ?? '').replace(/[^\d]/g, '')) || null,
        salesDate: (it.date || '').slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y}年${+m}月${+d}日`),
        caption: '',
        image: it.imageURL?.large || it.imageURL?.list || '',
        storeUrl: toLinkUrl(it.affiliateURL || it.URL),
        store: dmm.storeName,
        reviewAverage: Number(it.review?.average) || 0,
        reviewCount: Number(it.review?.count) || 0,
        tags: Array.isArray(it.iteminfo?.genre) ? it.iteminfo.genre.map((x) => x.name).filter(Boolean) : [],
        series: (it.iteminfo?.series || []).map((x) => ({ id: String(x.id), name: x.name })).find((x) => x.name) || null,
        genres: [],
        rank: {},
      });
      console.log(`復活: ${cid} ${it.title}`);
    } catch (e) {
      console.error(`復活に失敗 ${cid}: ${e.message}`);
    }
    await sleep(1000);
  }
} catch {}

if (books.size === 0) {
  console.error('1件も取得できなかったので保存しません');
  process.exit(1);
}

const carried = previous
  .filter((b) => !books.has(b.isbn))
  .map((b) => ({ ...b, archived: true, rank: {} }));

const out = {
  updatedAt: new Date().toISOString(),
  sample: false,
  source: 'dmm',
  books: [...books.values(), ...carried],
};
await writeFile(outPath, JSON.stringify(out, null, 1));
console.log(`保存: ランキング内 ${books.size}冊 + 掲載継続 ${carried.length}冊 → ${outPath}`);
