import Link from "next/link";
import AuthCaptions, { type AuthSlide } from "./AuthCaptions";
import { AuthIcon } from "./AuthIcon";
import "./auth.css";

export { AuthIcon };

// Context shown after the page's own caption.
const MORE_SLIDES: AuthSlide[] = [
  {
    title: <>Every attempt,<br />fully accounted for.</>,
    sub: "Fullscreen, tab-switch and copy/paste checks on every test, plus camera, microphone and screen share on Pro. Each attempt comes with a timestamped integrity report.",
    card: { icon: "shield", label: "Integrity report · Pro test", value: "Low risk · 0 tab switches" },
  },
  {
    title: <>Practise until<br />it shows.</>,
    sub: "Unlimited MCQ practice with a fresh paper every attempt, a score for every subject and a full answer review, so candidates walk in prepared.",
    card: { icon: "file", label: "Java + SQL practice", value: "Java 17/20 · SQL 7/10" },
  },
];

const FACTS: [string, string][] = [
  ["5", "coding languages"],
  ["Hidden", "test cases"],
  ["Pro", "proctoring"],
  ["20", "resume roles"],
];

// Fixed, no-scroll split card: a landscape with Revogen context on the left, the form on the right.
export default function AuthShell({ kicker, title, sub, topRight, children }: {
  kicker?: string;
  title: React.ReactNode;
  sub: string;
  topRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  const slides: AuthSlide[] = [
    { kicker, title, sub, card: { icon: "code", label: "Backend round · Coding test", value: "14 / 14 hidden tests passed" } },
    ...MORE_SLIDES,
  ];

  return (
    <div className="au">
      <div className="au-card">
        <aside className="au-art">
          <img className="au-scene" src="/scenes/dusk.svg" alt="" />
          <div className="au-shade" aria-hidden />
          <div className="au-art-top">
            <Link href="/" className="au-logo">
              <img src="/revogen-icon.svg" alt="" width={26} height={26} />
              Revogen
            </Link>
            <Link href="/" className="au-back">Back to website<AuthIcon name="arrow" size={14} /></Link>
          </div>
          <AuthCaptions slides={slides} facts={FACTS} />
        </aside>

        <main className="au-main">
          <div className="au-main-top">
            <Link href="/" className="au-logo">
              <img src="/revogen-icon.svg" alt="" width={24} height={24} />
              Revogen
            </Link>
            {topRight && <span className="au-top-right">{topRight}</span>}
          </div>
          <div className="form-wrap">{children}</div>
        </main>
      </div>
    </div>
  );
}
