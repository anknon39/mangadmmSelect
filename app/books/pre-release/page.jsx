import Link from 'next/link';
import FilterableGrid from '../../../components/FilterableGrid';
import Breadcrumb from '../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../components/JsonLd';
import { preReleaseBooks, lite, PRE_RELEASE_DAYS } from '../../../lib/books';

export function generateMetadata() {
  const list = preReleaseBooks();
  const names = list.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: '先行配信の作品',
    description:
      `DMMブックスで先行配信されている${list.length}冊を売れ筋順にすべて掲載。` +
      `${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
    // 該当作がない間は検索結果に出さない
    robots: list.length === 0 ? { index: false, follow: true } : undefined,
  };
}

export default function PreReleasePage() {
  const list = preReleaseBooks();

  return (
    <section>
      <Breadcrumb items={[{ name: '先行配信の作品' }]} />
      <ItemListJsonLd name="先行配信の作品" books={list} path="/books/" />
      <h1>先行配信の作品</h1>
      <p className="muted">
        DMMブックスで先行配信されている{list.length}冊です。他の電子書店より先に読める作品で、
        売れ筋順にすべて並べています。
      </p>
      {list.length > 0 ? (
        <FilterableGrid books={lite(list)} ranked limit={0} placeholder="先行配信の中から探す" />
      ) : (
        <p className="muted">
          いまのところ先行配信の作品はありません。DMMブックスで先行配信が始まると、ここに並びます。
        </p>
      )}
      <p className="muted" style={{ marginTop: 20 }}>
        他店でも配信が始まると「先行」ではなくなるため、発売から{PRE_RELEASE_DAYS}日を過ぎた作品は
        このページから外しています。外れた作品もランキングやタグのページには残ります。
        {' '}<Link href="/books/new/">新着ランキング →</Link>{' '}
        <Link href="/books/tag/">タグ別ランキング →</Link>
      </p>
    </section>
  );
}
