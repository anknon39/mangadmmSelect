import { preReleaseBooks, allSeries } from '../lib/books';
import { site } from '../config/site.mjs';
import { pageBooks, allTags, updatedAt } from '../lib/books';
import { allPosts } from '../lib/posts';

// /sitemap.xml を書き出す（Google にページ一覧を伝える）
export const dynamic = 'force-static';

export default function sitemap() {
  const u = (path) => new URL(path, site.url).toString();
  const lastModified = new Date(updatedAt);
  return [
    // 入口ページ(/)は noindex なので載せない
    { url: u('/books/'), lastModified, changeFrequency: 'daily', priority: 1 },
    { url: u('/books/value/'), lastModified, changeFrequency: 'daily', priority: 0.8 },
    { url: u('/books/new/'), lastModified, changeFrequency: 'daily', priority: 0.8 },
    ...(preReleaseBooks().length > 0
      ? [{ url: u('/books/pre-release/'), lastModified, changeFrequency: 'daily', priority: 0.7 }]
      : []),
    ...(allSeries().length > 0
      ? [{ url: u('/books/series/'), lastModified, changeFrequency: 'daily', priority: 0.7 },
         ...allSeries().map((x) => ({ url: u(`/books/series/${x.id}/`), lastModified, changeFrequency: 'weekly', priority: 0.6 }))]
      : []),
    { url: u('/books/tag/'), lastModified, changeFrequency: 'daily', priority: 0.8 },
    ...allTags().map((t) => ({ url: u(`/books/tag/${t.id}/`), lastModified, changeFrequency: 'daily', priority: 0.6 })),
    ...pageBooks.map((b) => ({ url: u(`/books/${b.isbn}/`), lastModified, changeFrequency: 'weekly', priority: 0.5 })),
    ...(allPosts().length ? [{ url: u('/books/blog/'), lastModified, changeFrequency: 'weekly', priority: 0.8 }] : []),
    ...allPosts().map((p) => ({ url: u(`/books/blog/${p.slug}/`), lastModified: p.date ? new Date(p.date) : lastModified, changeFrequency: 'monthly', priority: 0.7 })),
    { url: u('/books/about/'), changeFrequency: 'monthly', priority: 0.2 },
    { url: u('/books/privacy/'), changeFrequency: 'monthly', priority: 0.2 },
  ];
}
