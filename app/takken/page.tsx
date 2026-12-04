import Link from "next/link";
import { formatEditionDate, TAKKEN_EDITION } from "../../src/content/takken/takken-edition.ts";
import { PageShell } from "../../src/presentation/components/layout/PageShell.tsx";

export default function TakkenHomePage() {
  return (
    <PageShell width="assessment" className="takken-hub assessment-reading-shell">
      <section className="takken-hub-hero">
        <h1>宅建試験の対策</h1>
        <p>問題を解いて弱い分野を見つけ、用語集とタイピングで覚え直す。その往復のための場所です。</p>
      </section>
      <nav className="takken-path-list" aria-label="宅建学習メニュー">
        <h2>問題を解く</h2>
        <ul>
          <li>
            <Link href="/takken/practice">10問演習</Link>
            <p>分野を選んで10問。1問ごとに解説を確認できます。</p>
          </li>
          <li>
            <Link href="/takken/mock">本番模試</Link>
            <p>50問120分、または登録講習修了者向けの45問110分。</p>
          </li>
        </ul>
        <h2>用語を覚える</h2>
        <ul>
          <li>
            <Link href="/takken/glossary">宅建用語集</Link>
            <p>{TAKKEN_EDITION.label}の446語を分野・重要度で検索できます。</p>
          </li>
          <li>
            <Link href="/?training=takken">用語タイピング</Link>
            <p>覚え直した用語を60秒のタイピングで繰り返します。</p>
          </li>
        </ul>
      </nav>
      <aside className="takken-exam-facts">
        <div>
          <span>試験日</span>
          <strong>{formatEditionDate(TAKKEN_EDITION.examDate, "dots")}</strong>
        </div>
        <div>
          <span>形式</span>
          <strong>50問・四肢択一</strong>
        </div>
        <div>
          <span>法令基準日</span>
          <strong>{formatEditionDate(TAKKEN_EDITION.legalBasisDate, "dots")}</strong>
        </div>
      </aside>
    </PageShell>
  );
}
