import Link from 'next/link';
import Banner from '../../../components/Banner';
import ValueList from '../../../components/ValueList';
import Breadcrumb from '../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../components/JsonLd';
import '../../../components/value.css';
import { valuePicks } from '../../../lib/books';

const yen = (n) => n.toLocaleString('ja-JP');

export function generateMetadata() {
  const { groups, minReviews } = valuePicks();
  const total = groups.reduce((s, g) => s + g.books.length, 0);
  const names = groups
    .flatMap((g) => g.books.slice(0, 2))
    .map((b) => b.title.replace(/【.*?】/g, ''))
    .slice(0, 3)
    .join('、');
  return {
    title: '安くて評価が高い本',
    description:
      `DMMブックスの本から、価格が安い方で評価も高い${total}冊を選びました。` +
      `AI生成の作品は評価の水準が違うので別に分けています。レビュー${minReviews}件以上に絞り、` +
      `レビュー数の少ない★5.00に偏らないよう調整した評価で並べています。` +
      (names ? `${names} など。` : ''),
    alternates: { canonical: './' },
  };
}

export default function ValuePage() {
  const { groups, ai, mean, humanMean, humanTotal, minReviews } = valuePicks();
  const all = groups.flatMap((g) => g.books).sort((a, b) => b.score - a.score);
  const banner = all.slice(0, 5).map((b) => ({
    book: {
      isbn: b.isbn, title: b.title, author: b.author, price: b.price, image: b.image,
      caption: (b.caption || '').slice(0, 90),
    },
    badge: `${yen(b.price)}円 / ★${b.reviewAverage.toFixed(2)}`,
    kind: 'rank',
  }));

  return (
    <>
      <Banner items={banner} />
      <section>
        <Breadcrumb items={[{ name: '安くて評価が高い本' }]} />
        <ItemListJsonLd name="安くて評価が高い本" books={all} path="/books/" />
        <h1>安くて評価が高い本</h1>
        <p className="muted">
          売れ筋上位{humanTotal + ai.total}冊の中から、価格が安い方に入っていて評価も高いものだけを集めました。該当は{all.length}冊です。
          <b>AI生成の作品は評価の水準がはっきり違う</b>ので、同じ並びには混ぜず<a href="#ai">ページ下部</a>に分けています。
        </p>

        <div className="vcriteria">
          <b>選び方</b>
          <ol>
            <li>価格が、<b>単行本・単話それぞれの中で安い方の1/4</b>に入っている（単話は1話分なので、同じ金額で比べない）</li>
            <li>レビューが<b>{minReviews}件以上</b>ある</li>
            <li>レビュー数で調整した評価が、<b>全体平均の★{mean.toFixed(2)}を上回る</b></li>
          </ol>
          並び順は3の調整後の評価です。レビュー1〜2件の★5.00が上に来ないよう、レビューが少ない本は全体平均に寄せて計算しています。表示している★は調整前の実際の数値です。
        </div>
      </section>

      {groups.map((g) => (
        <section key={g.id}>
          <h2>{g.label}（{yen(g.cheap)}円以下）</h2>
          <p className="muted">
            {g.note} {g.label}の価格中央値は{yen(g.median)}円で、ここに出ているのは{yen(g.cheap)}円以下のものです。該当{g.books.length}冊。
          </p>
          <ValueList books={g.books} median={g.median} />
        </section>
      ))}

      <section id="ai">
        <h2>AI生成</h2>
        <p className="muted">
          「AI生成」タグが付いている作品です。売れ筋上位{humanTotal + ai.total}冊のうち{ai.total}冊。
          価格とレビュー数の条件は上と同じにして、評価の下限だけ外して並べています。
        </p>
        {ai.books.length ? (
          <ValueList books={ai.books} />
        ) : (
          <p className="muted">価格とレビュー数の条件を満たすものが今回はありませんでした。</p>
        )}
        <div className="vnote">
          <b>分けている理由</b><br />
          AI生成の作品のレビュー平均は<b>★{ai.mean.toFixed(2)}</b>、それ以外は<b>★{humanMean.toFixed(2)}</b>で、
          {(humanMean - ai.mean).toFixed(2)}の差があります。
          {ai.passing === 0
            ? `上の節で使っている評価の条件（全体平均の★${mean.toFixed(2)}超え）を満たすAI生成の作品は、現時点で1冊もありません。`
            : `上の節の評価の条件を満たすのは${ai.passing}冊です。`}
          {' '}同じ列に並べると「安くて評価が高い」の意味が変わってしまうため、節を分けています。
          好みが分かれる部分なので、避けたい方も探している方も、ここで判断できるようにしています。
        </div>
      </section>

      <section>
        <p className="muted">
          価格は取得時点のもので、セール価格が含まれます。評価・レビュー数も同じ時点のものです。
          AI生成かどうかはDMM側のタグに従っています。タグが付いていない作品の中にAI生成が含まれる可能性は否定できません。
          タグで絞って探すなら <Link href="/books/tag/">タグ別ランキング</Link> から見られます。
        </p>
      </section>
    </>
  );
}
