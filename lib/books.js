import data from '../data/books.json';
import { genres } from '../config/site.mjs';

export const updatedAt = data.updatedAt;
export const isSample = data.sample;

// サイトを公開（ビルド）した日時。ビルドのたびに新しくなるので、
// 記事を書いたりデータを更新したりすれば自動で進む。
export const builtAt = new Date().toISOString();

// 作品の内容と関係ないタグ。一覧にも作品ページにも出さない。
// 販売形式・配信形態・イベント名は、内容で探す手がかりにならないため。
const DROP_TAGS = new Set(['デモ・体験版あり', '専売', '独占配信', '男性向け', '成人向け', '独占販売', '先行販売']);
// コミケ109（2026冬）のようなイベント名は年ごとに増えるので、名前の並びで判定する
const EVENT_TAG = /^(コミケ|コミティア|例大祭|サンクリ|エアコミケ)/;
const dropTag = (t) => DROP_TAGS.has(t) || EVENT_TAG.test(t);
const stripTags = (b) => ({ ...b, tags: (b.tags || []).filter((t) => !dropTag(t)) });

// 「先行販売」はタグから落とすが、専用ページで使うので落とす前に拾っておく
const PRE_RELEASE_TAG = '先行販売';
const preReleaseIsbn = new Set(
  data.books.filter((b) => (b.tags || []).includes(PRE_RELEASE_TAG)).map((b) => b.isbn)
);

// 取得したすべての作品。ランキング圏外に落ちたものも含む。
const rawBooks = data.books.map(stripTags);

// 一度載せた作品のページは、ランキングから外れても残す。消すと検索から
// 流入していたページが404になり、積み上げた評価を自分で捨てることになる。
// 一覧やランキングには出さず、ページだけを維持する。
export const archivedBooks = rawBooks.filter((b) => b.archived);
export const allBooks = rawBooks.filter((b) => !b.archived);
export const pageBooks = rawBooks;

export function getGenre(id) {
  return genres.find((g) => g.id === id);
}

export function booksByGenre(genreId) {
  return allBooks
    .filter((b) => b.genres.includes(genreId))
    .sort((a, b) => (a.rank?.[genreId] ?? 999) - (b.rank?.[genreId] ?? 999));
}

export function getBook(id) {
  return pageBooks.find((b) => b.isbn === id);
}

// 検索窓（ブラウザ側）に渡す軽量版
export function lite(list) {
  return list.map(({ isbn, title, author, publisher, price, image }) => ({ isbn, title, author, publisher, price, image }));
}

// ---- ハッシュタグ ----
// タグ名からURL用の短いIDを作る（日本語をURLに入れないため）
export function tagId(name) {
  let x = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    x ^= name.charCodeAt(i);
    x = Math.imul(x, 0x01000193) >>> 0;
  }
  return 't' + x.toString(36);
}

// 本の総合順位（どのジャンルでも一番良い順位）
const bestRank = (b) => Math.min(...Object.values(b.rank || {}), 9999);

// すべてのタグ（付いている本が多い順）
export function allTags() {
  const map = new Map();
  for (const b of allBooks) {
    for (const name of b.tags || []) {
      const t = map.get(name) || { id: tagId(name), name, count: 0 };
      t.count++;
      map.set(name, t);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
}

export function getTag(id) {
  return allTags().find((t) => t.id === id);
}

// そのタグが付いた本を、売れ筋順（総合順位 → レビュー数）で
export function booksByTag(name) {
  return allBooks
    .filter((b) => (b.tags || []).includes(name))
    .sort((a, b) => bestRank(a) - bestRank(b) || (b.reviewCount || 0) - (a.reviewCount || 0));
}

// 配信日の新しい順
function parseDate(d) {
  const t = Date.parse(String(d || '').replace(/[年月]/g, '-').replace('日', ''));
  return Number.isNaN(t) ? 0 : t;
}
export function newReleases(limit = 12) {
  return [...allBooks].sort((a, b) => parseDate(b.salesDate) - parseDate(a.salesDate)).slice(0, limit);
}
// トップのバナーに出す作品。各ジャンルの1位と新着を交互に並べる。
export function bannerBooks({ perGenre = 1, newCount = 4, max = 8 } = {}) {
  const ranked = [];
  for (const g of genres) {
    booksByGenre(g.id)
      .slice(0, perGenre)
      .forEach((b, i) => ranked.push({ book: b, badge: `${g.label} 売れ筋${i + 1}位`, kind: 'rank' }));
  }
  const fresh = newReleases(newCount).map((b) => ({ book: b, badge: `新着 ${b.salesDate}`, kind: 'new' }));
  const out = [];
  const seen = new Set();
  for (let i = 0; out.length < max && (i < ranked.length || i < fresh.length); i++) {
    for (const item of [ranked[i], fresh[i]]) {
      if (item && !seen.has(item.book.isbn) && out.length < max) {
        seen.add(item.book.isbn);
        out.push({
          ...item,
          book: {
            isbn: item.book.isbn, title: item.book.title, author: item.book.author,
            price: item.book.price, image: item.book.image,
            caption: (item.book.caption || '').slice(0, 90),
          },
        });
      }
    }
  }
  return out;
}

// 同じシリーズの作品。タグが重ならなくても関連作品の先頭に出す。
// 続きものは、タグの一致より「同じ話の続き」であることの方が読者には重要。
export function seriesMates(book) {
  const id = book?.series?.id;
  if (!id) return [];
  return allBooks
    .filter((b) => b.isbn !== book.isbn && b.series?.id === id)
    .sort((a, b) => bestRank(a) - bestRank(b));
}

// 同じタグが付いた作品 を集める。共通タグが多い順 → 売れ筋順で候補を返す。
// （実際に出す順番はページ側でランダムに並べ替える）
export function relatedBooks(book, limit = 30) {
  const tags = new Set(book.tags || []);
  if (!tags.size) return [];
  // シリーズの作品は別枠で先頭に出すので、ここでは重複して出さない
  const mates = new Set(seriesMates(book).map((b) => b.isbn));
  return allBooks
    .filter((b) => b.isbn !== book.isbn && !mates.has(b.isbn))
    .map((b) => {
      const shared = (b.tags || []).filter((t) => tags.has(t)).length;
      // 同じジャンルの作品 を少し優先する
      const sameGenre = (b.genres || []).some((g) => (book.genres || []).includes(g)) ? 1 : 0;
      return { book: b, shared, sameGenre };
    })
    .filter((x) => x.shared > 0)
    .sort(
      (a, b) =>
        b.shared - a.shared ||
        b.sameGenre - a.sameGenre ||
        bestRank(a.book) - bestRank(b.book)
    )
    .slice(0, limit)
    .map((x) => x.book);
}

// ---- 安くて評価が高い本 ----
// 「安い」の基準は形態（単行本／単話）ごとに分けて決める。
// 単話は1話分なので単行本より安いのが当たり前で、同じ金額で並べると意味がない。
// AI生成の作品は評価の水準が明らかに違うので、同じ列には混ぜず別の節に出す。
const VALUE_MIN_REVIEWS = 5; // これ未満のレビュー数は参考にしない
const VALUE_PRIOR = 10; // 評価を全体平均に引き寄せる重み（レビューが少ないほど強く効く）
export const AI_TAG = 'AI生成';

export function isAiGenerated(b) {
  return (b.tags || []).includes(AI_TAG);
}

// 単話（1話売り）かどうか
function isSingleEpisode(b) {
  return /単話/.test(b.title || '') || (b.tags || []).includes('単話');
}

function quantile(nums, f) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) * f)];
}

function meanRating(list) {
  const r = list.filter((b) => b.reviewCount > 0);
  return r.length ? r.reduce((s, b) => s + b.reviewAverage, 0) / r.length : 0;
}

// レビュー1〜2件の★5.00と、100件の★4.8を同じ扱いにしないための調整。
// レビューが少ない本は全体平均に寄せる（ベイズ平均）。
function adjusted(b, mean) {
  return (VALUE_PRIOR * mean + b.reviewAverage * b.reviewCount) / (VALUE_PRIOR + b.reviewCount);
}

export function valuePicks() {
  const mean = meanRating(allBooks);
  const formats = [
    {
      id: 'volume',
      label: '単行本',
      note: '1冊まるごと入っているもの。ページ単価では単話よりずっと安い。',
      list: allBooks.filter((b) => !isSingleEpisode(b)),
    },
    {
      id: 'single',
      label: '単話',
      note: '1話分のみ。1冊の値段は安いが、量は単行本よりかなり少ない。',
      list: allBooks.filter(isSingleEpisode),
    },
  ].map(({ list, ...g }) => {
    const prices = list.map((b) => b.price).filter(Boolean);
    // 安い方から1/4に入る価格。その形態の中での「安い」の線
    return { ...g, list, cheap: quantile(prices, 0.25), median: quantile(prices, 0.5) };
  });

  const cheapEnough = (b) => {
    const f = formats.find((g) => g.list.includes(b));
    return f && b.price && b.price <= f.cheap;
  };
  const enoughReviews = (b) => (b.reviewCount || 0) >= VALUE_MIN_REVIEWS;
  const withScore = (list) =>
    list
      .map((b) => ({ ...b, score: adjusted(b, mean), ai: isAiGenerated(b) }))
      .sort((a, b) => b.score - a.score || a.price - b.price);

  // 人の手による作品：形態ごとに、安くて評価も平均超え
  const groups = formats
    .map(({ list, ...g }) => ({
      ...g,
      total: list.filter((b) => !isAiGenerated(b)).length,
      books: withScore(
        list.filter((b) => !isAiGenerated(b) && cheapEnough(b) && enoughReviews(b) && adjusted(b, mean) > mean)
      ),
    }))
    .filter((g) => g.books.length);

  // AI生成：価格とレビュー数の条件は同じ。評価の下限は外して、何があるかは見せる
  const aiAll = allBooks.filter(isAiGenerated);
  const ai = {
    id: 'ai',
    label: 'AI生成',
    total: aiAll.length,
    mean: meanRating(aiAll),
    books: withScore(aiAll.filter((b) => cheapEnough(b) && enoughReviews(b))),
    // 評価の条件まで満たしたものがあるか
    passing: aiAll.filter((b) => cheapEnough(b) && enoughReviews(b) && adjusted(b, mean) > mean).length,
  };

  return {
    mean,
    minReviews: VALUE_MIN_REVIEWS,
    groups,
    ai,
    humanMean: meanRating(allBooks.filter((b) => !isAiGenerated(b))),
    humanTotal: allBooks.filter((b) => !isAiGenerated(b)).length,
  };
}

// ---- 新着の作品 ----
// 発売からこの日数以内を「新着」として扱う。
// 7日だと数点しか集まらずジャンル・タグで分けられないため30日にしている。
export const NEW_DAYS = 30;

// 新着の作品を売れ筋順に返す
export function newBooks(days = NEW_DAYS) {
  const now = Date.now();
  return allBooks
    .filter((b) => {
      const d = parseDate(b.salesDate);
      if (!d || isNaN(d)) return false;
      const age = (now - d) / 86400000;
      return age >= 0 && age <= days;
    })
    .sort((a, b) => bestRank(a) - bestRank(b) || (b.reviewCount || 0) - (a.reviewCount || 0));
}

// 新着をタグ別にまとめる。作品が少ないタグは順位として意味がないので minCount で切る。
export function newBooksByTag({ days = NEW_DAYS, minCount = 3 } = {}) {
  const list = newBooks(days);
  const m = new Map();
  for (const b of list) {
    for (const name of b.tags || []) {
      if (!m.has(name)) m.set(name, { id: tagId(name), name, books: [] });
      m.get(name).books.push(b);
    }
  }
  return [...m.values()]
    .filter((t) => t.books.length >= minCount)
    .sort((a, b) => b.books.length - a.books.length || bestRank(a.books[0]) - bestRank(b.books[0]));
}


// 先行配信として載せる期間。FANZA側はこのタグを外さないことがあり、
// 実際に発売から171日たっても付いたままの作品があった。他店の販売状況は
// 取得できないので、発売からの経過日数で切る。
export const PRE_RELEASE_DAYS = 14;

export function preReleaseBooks(days = PRE_RELEASE_DAYS) {
  const limit = Date.now() - days * 86400000;
  return allBooks
    .filter((b) => preReleaseIsbn.has(b.isbn))
    .filter((b) => {
      const t = parseDate(b.salesDate);
      return t > 0 && t >= limit;
    })
    .sort((a, b) => bestRank(a) - bestRank(b) || (b.reviewCount || 0) - (a.reviewCount || 0));
}

// ---- シリーズ別ランキング ----
// DMMの series 情報を使う。1作しかないシリーズは、作品そのものと同じで
// 一覧にしても意味がないので、2作以上あるものだけを扱う。
// ランキングに出すのは上位50シリーズまで。
// 下位まで並べても中身が薄くなり、ページとして読む価値が落ちる。
export const SERIES_LIMIT = 50;

export function allSeries({ minWorks = 2, limit = SERIES_LIMIT } = {}) {
  const m = new Map();
  for (const b of allBooks) {
    const s = b.series;
    if (!s || !s.id || !s.name) continue;
    if (!m.has(s.id)) m.set(s.id, { name: s.name, books: [] });
    m.get(s.id).books.push(b);
  }
  return [...m.entries()]
    .filter(([, v]) => v.books.length >= minWorks)
    .map(([id, v]) => {
      const sorted = [...v.books].sort((a, b) => bestRank(a) - bestRank(b));
      const rated = v.books.filter((b) => b.reviewCount > 0);
      return {
        id,
        name: v.name,
        books: sorted,
        count: v.books.length,
        best: bestRank(sorted[0]),
        reviews: v.books.reduce((s, b) => s + (b.reviewCount || 0), 0),
        rating: rated.length ? rated.reduce((s, b) => s + b.reviewAverage, 0) / rated.length : 0,
      };
    })
    .sort((a, b) => a.best - b.best || b.count - a.count || b.reviews - a.reviews)
    .slice(0, limit);
}

export function getSeries(id) {
  return allSeries().find((s) => s.id === id);
}
