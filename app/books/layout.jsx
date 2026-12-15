import Link from 'next/link';
import { site, genres, sisters } from '../../config/site.mjs';
import { updatedAt, isSample, builtAt } from '../../lib/books';
import { preReleaseBooks, allSeries } from '../../lib/books';

// /books/ 以下は未確認のうちは年齢確認パネルで覆う（中身はHTMLに残す）
export default function BooksLayout({ children }) {
  return (
    <>
      <div className="pr-bar">
        当サイトはアフィリエイト広告（DMMアフィリエイト）を利用しています。作品の購入は DMMブックス で行われます。
      </div>
      <header className="header">
        <Link href="/books/" className="logo">{site.name}</Link>
        <nav className="nav">
          {genres.map((g) => (
            <Link key={g.id} href={`/books/#${g.id}`}>{g.label}</Link>
          ))}
          <Link href="/books/value/">安くて評価が高い本</Link>
          <Link href="/books/new/">新着</Link>
          {preReleaseBooks().length > 0 && (
            <Link href="/books/pre-release/">先行配信</Link>
          )}
          {allSeries().length > 0 && (
            <Link href="/books/series/">シリーズ別</Link>
          )}
          <Link href="/books/tag/">タグ別ランキング</Link>
          <Link href="/books/blog/">ブログ</Link>
        </nav>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">
        <p className="footer-links">
          <Link href="/books/about/">広告表記・運営者情報</Link>
          <Link href="/books/privacy/">プライバシーポリシー</Link>
          <a href="https://forms.gle/HK8FjqzrJSn55tkc9" target="_blank" rel="noopener">お問い合わせ</a>
          {site.x.url ? (
            <a href={site.x.url} target="_blank" rel="me noopener">X（{site.x.handle}）</a>
          ) : null}
          {sisters.map((s) => (
            <a key={s.url} href={s.url}>姉妹サイト：{s.name}（{s.description}）</a>
          ))}
        </p>
        <p>価格は取得時点の情報です。最新情報は DMMブックス でご確認ください。{!isSample && `（データ更新: ${new Date(updatedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}）`}
        </p>
        <p>最終更新: {new Date(builtAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}</p>
        <p>
          Powered by <a href="https://affiliate.dmm.com/api/" target="_blank" rel="noopener">DMM Webサービス</a>
        </p>
      </footer>
    </>
  );
}
