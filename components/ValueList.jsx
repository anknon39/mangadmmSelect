import Link from 'next/link';

// 「安くて評価が高い本」の一覧。価格と評価を並べて出す。
export default function ValueList({ books, median }) {
  return (
    <ol className="vlist">
      {books.map((b, i) => {
        const off = median && b.price < median ? Math.round((1 - b.price / median) * 100) : 0;
        return (
          <li key={b.isbn}>
            <Link href={`/books/${b.isbn}/`} className="vrow">
              <span className="vnum">{i + 1}</span>
              <span className="vcover">
                {b.image ? <img src={b.image} alt="" loading="lazy" /> : <span className="noimg">NO IMAGE</span>}
              </span>
              <span className="vbody">
                <span className="vtitle">{b.title}</span>
                <span className="vauthor">{b.author}</span>
                <span className="vmeta">
                  <b className="vprice">{b.price.toLocaleString('ja-JP')}円</b>
                  {off >= 5 && <span className="voff" title={`中央値${median.toLocaleString('ja-JP')}円より安い`}>中央値比 -{off}%</span>}
                  <span className="vstar">★{b.reviewAverage.toFixed(2)}</span>
                  <span className="vcount">{b.reviewCount}件</span>
                  {b.ai && <span className="vai">AI生成</span>}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
