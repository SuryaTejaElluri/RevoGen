"use client";

// Landing hero: a live coding arena. Code types itself, tests run one by one,
// proctoring stays live, the score counts up and a report is "sent" — then the
// next language starts. With reduced motion it shows the finished state.
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

type Lang = { id: string; label: string; file: string; code: string[] };

const LANGS: Lang[] = [
  {
    id: "py", label: "Python 3", file: "solution.py",
    code: [
      "def max_profit(prices):",
      "    best, low = 0, prices[0]",
      "    for p in prices[1:]:",
      "        best = max(best, p - low)",
      "        low = min(low, p)",
      "    return best",
    ],
  },
  {
    id: "js", label: "JavaScript", file: "solution.js",
    code: [
      "function maxProfit(prices) {",
      "  let best = 0, low = prices[0];",
      "  for (const p of prices) {",
      "    best = Math.max(best, p - low);",
      "    low = Math.min(low, p);",
      "  }",
      "  return best;",
      "}",
    ],
  },
  {
    id: "java", label: "Java 17", file: "Solution.java",
    code: [
      "static int maxProfit(int[] prices) {",
      "    int best = 0, low = prices[0];",
      "    for (int p : prices) {",
      "        best = Math.max(best, p - low);",
      "        low = Math.min(low, p);",
      "    }",
      "    return best;",
      "}",
    ],
  },
];

const TESTS = [
  { name: "Example 1", hidden: false, time: "0.02s" },
  { name: "Example 2", hidden: false, time: "0.02s" },
  { name: "Hidden · edge cases", hidden: true, time: "6 / 6" },
  { name: "Hidden · 12,000 prices", hidden: true, time: "0.05s" },
];

const KEYWORDS = new Set(["def", "for", "in", "return", "function", "let", "const", "of", "static", "int", "if", "else"]);

/** Tiny highlighter: comments, keywords, function calls and numbers. */
function Highlight({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  const re = /([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)|(\d+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(KEYWORDS.has(m[1]) ? <span key={k++} className="k">{m[1]}</span> : <span key={k++} className="f">{m[1]}</span>);
    else if (m[2]) out.push(KEYWORDS.has(m[2]) ? <span key={k++} className="k">{m[2]}</span> : m[2]);
    else out.push(<span key={k++} className="n">{m[3]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

type Phase = "type" | "run" | "done";

export default function CodeArena() {
  const reduce = useReducedMotion();
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("type");
  const [typed, setTyped] = useState(0);
  const [tested, setTested] = useState(-1); // index of the test currently running
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(24 * 60 + 38);

  const lang = LANGS[round % LANGS.length];
  const total = lang.code.reduce((n, l) => n + l.length + 1, 0);

  // One timer drives the whole sequence.
  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === "type") {
      if (typed < total) {
        const ch = lang.code.join("\n")[typed];
        t = setTimeout(() => setTyped((n) => Math.min(total, n + (ch === " " ? 3 : 1))), ch === "\n" ? 140 : 26);
      } else t = setTimeout(() => { setPhase("run"); setTested(0); }, 650);
    } else if (phase === "run") {
      t = setTimeout(() => {
        if (tested < TESTS.length - 1) setTested((i) => i + 1);
        else { setTested(TESTS.length); setPhase("done"); }
      }, 520);
    } else if (score < 100) {
      t = setTimeout(() => setScore((s) => Math.min(100, s + 7)), 28);
    } else {
      t = setTimeout(() => { setRound((r) => r + 1); setPhase("type"); setTyped(0); setTested(-1); setScore(0); }, 3200);
    }
    return () => clearTimeout(t);
  }, [reduce, phase, typed, tested, score, total, lang]);

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => (s <= 0 ? 24 * 60 + 38 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  // Reduced motion: show the finished state of the first language.
  const view = reduce ? { phase: "done" as Phase, typed: total, tested: TESTS.length, score: 100 } : { phase, typed, tested, score };

  // Split the typed characters back into lines.
  const lines = lang.code.map((l, i) => {
    const start = lang.code.slice(0, i).reduce((n, x) => n + x.length + 1, 0);
    return l.slice(0, Math.max(0, view.typed - start));
  });
  const caretLine = view.phase === "type" ? Math.max(0, lines.findIndex((l, i) => l.length < lang.code[i].length)) : -1;
  const passed = view.phase === "done" ? TESTS.length : Math.max(0, view.tested);
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, "0");

  return (
    <div className="ar" aria-label="Demo: a candidate solving a coding problem while tests run and proctoring stays on">
      <div className="ar-bar">
        <span className="win" aria-hidden><i /><i /><i /></span>
        <span className="ar-title">Max Stock Profit <em>Easy</em></span>
        <span className="ar-lang">{lang.label}</span>
        <span className="ar-time" aria-hidden>{mm}:{ss}</span>
      </div>

      <div className="ar-body">
        <div className="ar-code" aria-hidden>
          <div className="ar-tabs"><span className="sel">{lang.file}</span><span>tests.txt</span></div>
          <div className="ar-lines">
            {lang.code.map((_, i) => (
              <div className="ln" key={`${lang.id}-${i}`}>
                <i>{i + 1}</i>
                <span><Highlight text={lines[i]} />{i === caretLine && <span className="caret" />}</span>
              </div>
            ))}
            {view.phase !== "type" && <div className="ln"><i>{lang.code.length + 1}</i><span /></div>}
          </div>
          <div className="ar-actions">
            <span className={`ar-btn${view.phase === "run" ? " on" : ""}`}>{view.phase === "run" ? "Running…" : "Run"}</span>
            <span className={`ar-btn solid${view.phase === "done" ? " on" : ""}`}>{view.phase === "done" ? "Submitted" : "Submit"}</span>
          </div>
        </div>

        <div className="ar-side">
          <div className="ar-cam" aria-hidden>
            <span className="rec"><i />Live</span>
            <svg viewBox="0 0 120 80" className="ar-person">
              <circle cx="60" cy="31" r="13" />
              <path d="M34 80c2-17 13-25 26-25s24 8 26 25z" />
            </svg>
            <span className="ar-face"><b /><b /><b /><b /></span>
            <span className="ar-cam-ok">Face detected</span>
          </div>
          <div className="ar-checks">
            <div><span>Fullscreen</span><b className="ok">On</b></div>
            <div><span>Tab switches</span><b>0</b></div>
            <div><span>Copy / paste</span><b className="ok">Blocked</b></div>
          </div>
          <div className="ar-tests">
            {TESTS.map((t, i) => {
              const st = i < passed || view.phase === "done" ? "pass" : view.phase === "run" && i === view.tested ? "run" : "wait";
              return (
                <div key={t.name} className={`ar-test ${st}`}>
                  <span className="dot" />
                  <span className="nm">{t.name}</span>
                  <span className="rs">{st === "pass" ? t.time : st === "run" ? "running" : "queued"}</span>
                </div>
              );
            })}
          </div>
          <div className="ar-score">
            <div className="ar-score-h"><span>Score</span><b>{view.score}%</b></div>
            <div className="ar-meter"><i style={{ width: `${view.score}%` }} /></div>
          </div>
        </div>
      </div>

      <div className={`ar-report${view.phase === "done" && view.score >= 100 ? " show" : ""}`} aria-hidden={!(view.phase === "done" && view.score >= 100)}>
        <span className="ar-report-ico">✓</span>
        <div>
          <b>Report sent to the recruiter</b>
          <span>4/4 tests · 100% · Low risk · code attached</span>
        </div>
      </div>
    </div>
  );
}
