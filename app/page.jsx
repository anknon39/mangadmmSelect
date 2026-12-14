import { redirect } from 'next/navigation';

// 全年齢サイトなので年齢確認は無い。入口は /books/ に任せる。
export default function Home() {
  redirect('/books/');
}
