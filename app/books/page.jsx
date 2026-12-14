import Link from 'next/link';
import Banner from '../../components/Banner';
import FilterableGrid from '../../components/FilterableGrid';
import TagChips from '../../components/TagChips';
import { genres, site } from '../../config/site.mjs';
import { WebSiteJsonLd, ItemListJsonLd } from '../../components/JsonLd';
import { allBooks, booksByGenre, lite, allTags, bannerBooks } from '../../lib/books';

export const metadata = {
  title: '売れ筋ランキング',
  description: `${site.description} 毎日更新。ハッシュタグ別のランキングから探せます。`,
  alternates: { canonical: './' },
};

export default function Books() {
  return (
    <>
      <WebSiteJsonLd />
      <ItemListJsonLd name="売れ筋の作品" books={allBooks} path="/books/" />

      {/* 最初に作品を見せる。説明文より先に中身が目に入るようにする */}
      <Banner items={bannerBooks()} />

      <section className="hero compact">
        <h1>{site.name}</h1>
        <p>{site.description}</p>
      </section>

      <FilterableGrid books={lite(allBooks)} limit={0} placeholder="タイトル・作者・レーベルで探す" searchOnly />

      {genres.map((g) => {
        const list = booksByGenre(g.id);
        if (!list.length) return null;
        return (
          <section key={g.id} id={g.id}>
            <h2>{g.label} 売れ筋</h2>
            <FilterableGrid books={lite(list)} limit={12} ranked placeholder={`${g.label}の中から探す`} />
          </section>
        );
      })}

      <section>
        <h2>安くて評価が高い本</h2>
        <p className="muted">
          価格が安い方に入っていて、レビューの評価も高いものだけを集めました。単行本と単話は値段の前提が違うので分けています。
        </p>
        <p className="muted" style={{ marginTop: 8 }}>
          <Link href="/books/value/">安くて評価が高い本を見る →</Link>
        </p>
      </section>

      {allTags().length > 0 && (
        <section>
          <h2>人気のハッシュタグ</h2>
          <TagChips tags={allTags().slice(0, 30)} />
          <p className="muted" style={{ marginTop: 12 }}>
            <Link href="/books/tag/">タグ別ランキングの一覧（全{allTags().length}タグ）→</Link>
          </p>
        </section>
      )}
    </>
  );
}
