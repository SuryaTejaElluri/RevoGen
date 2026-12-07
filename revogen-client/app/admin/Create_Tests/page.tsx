'use client';

import Link from 'next/link';
import { useCredits } from '@/components/recruiter/Shell';
import { SaIcon } from '@/components/super-admin/ui';

const TEMPLATES = ['Java developer', 'Python developer', 'Frontend developer', 'Backend developer', 'Full stack developer', 'AI engineer'];

const SECURITY: { label: string; basic: boolean; pro: boolean }[] = [
  { label: 'Fullscreen required, exits logged', basic: true, pro: true },
  { label: 'Tab switches and focus loss logged', basic: true, pro: true },
  { label: 'Right-click, copy and paste blocked', basic: true, pro: true },
  { label: 'Auto-submit at 5 warnings or when time runs out', basic: true, pro: true },
  { label: 'Camera and microphone required', basic: false, pro: true },
  { label: 'Entire-screen share required', basic: false, pro: true },
  { label: 'Face checks (no face, more than one face)', basic: false, pro: true },
  { label: 'Evidence screenshots on flagged events', basic: false, pro: true },
];

function McqPreview() {
  return (
    <div className="ct-mock" aria-hidden>
      <div className="ct-mock-bar"><span className="chip indigo">Java</span><span>Question 4 of 30</span><span className="ct-timer">24:10</span></div>
      <p className="ct-mock-q">Which keyword stops a method from being overridden?</p>
      {['static', 'final', 'private', 'abstract'].map((o, i) => (
        <div key={o} className={`ct-mock-opt${i === 1 ? ' on' : ''}`}><b>{'ABCD'[i]}</b>{o}</div>
      ))}
    </div>
  );
}

function CodingPreview() {
  return (
    <div className="ct-mock code" aria-hidden>
      <div className="ct-mock-bar"><span className="chip sky">Two Sum</span><span>Python</span><span className="ct-timer">41:05</span></div>
      <pre>{`def solve(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return seen[target - x], i
        seen[x] = i`}</pre>
      <div className="ct-mock-tests">
        <span className="chip green"><SaIcon name="check" size={11} />Sample 1</span>
        <span className="chip green"><SaIcon name="check" size={11} />Sample 2</span>
        <span className="chip dark"><SaIcon name="eyeOff" size={11} />6 hidden</span>
      </div>
    </div>
  );
}

function HybridPreview() {
  return (
    <div className="ct-mock hybrid" aria-hidden>
      <div className="ct-hy-step"><span className="ico indigo"><SaIcon name="list" size={15} /></span><div><b>Part 1 · MCQ</b><span>20 questions · 20 min</span></div></div>
      <div className="ct-hy-line" />
      <div className="ct-hy-step"><span className="ico sky"><SaIcon name="code" size={15} /></span><div><b>Part 2 · Coding</b><span>2 problems · 40 min</span></div></div>
      <div className="ct-hy-line" />
      <div className="ct-hy-step"><span className="ico lime"><SaIcon name="chart" size={15} /></span><div><b>One combined score</b><span>and one integrity report</span></div></div>
    </div>
  );
}

export default function CreateTestHub() {
  const { balance } = useCredits();

  return (
    <div className="fade ct">
      <div className="sa-head">
        <div>
          <h1>Create a test</h1>
          <p>Pick the kind of assessment. You&apos;ll set the time limit and security level next, then invite candidates by email.</p>
        </div>
        <div className="act">
          <span className="chip" style={{ padding: '8px 14px', fontSize: 13 }}><SaIcon name="coin" size={14} />{balance ?? '–'} credits</span>
        </div>
      </div>

      <div className="ct-types">
        <Link href="/admin/tests/new" className="ct-type">
          <div className="ct-art indigo"><McqPreview /></div>
          <div className="ct-body">
            <div className="ct-title"><span className="ico indigo"><SaIcon name="list" size={18} /></span><h2>MCQ test</h2></div>
            <p>Multiple-choice questions drawn from the shared bank by subject. The fastest way to screen many candidates.</p>
            <ul className="ct-facts">
              <li><SaIcon name="clock" size={14} />Ready in about 2 minutes</li>
              <li><SaIcon name="bolt" size={14} />Scored the moment it&apos;s submitted</li>
              <li><SaIcon name="coin" size={14} />Free to invite</li>
            </ul>
            <span className="btn dark ct-cta">Create MCQ test<SaIcon name="arrow" size={16} /></span>
          </div>
        </Link>

        <Link href="/admin/coding-tests/create" className="ct-type">
          <div className="ct-art sky"><CodingPreview /></div>
          <div className="ct-body">
            <div className="ct-title"><span className="ico sky"><SaIcon name="code" size={18} /></span><h2>Coding test</h2></div>
            <p>Real problems run in a sandbox against sample and hidden test cases, in C, C++, Java, Python or JavaScript.</p>
            <ul className="ct-facts">
              <li><SaIcon name="list" size={14} />Easy to hard problems from the coding bank</li>
              <li><SaIcon name="eye" size={14} />See each candidate&apos;s code and test results</li>
              <li><SaIcon name="coin" size={14} />5 credits (Basic) or 10 (Pro) per candidate</li>
            </ul>
            <span className="btn dark ct-cta">Create coding test<SaIcon name="arrow" size={16} /></span>
          </div>
        </Link>

        <div className="ct-type soon" aria-disabled="true">
          <div className="ct-art amber"><HybridPreview /><span className="ct-soon">Coming soon</span></div>
          <div className="ct-body">
            <div className="ct-title"><span className="ico amber"><SaIcon name="bolt" size={18} /></span><h2>Hybrid test</h2></div>
            <p>MCQs and coding problems in one sitting, with one invite, one combined score and one integrity report.</p>
            <ul className="ct-facts">
              <li><SaIcon name="check" size={14} />One link for the candidate</li>
              <li><SaIcon name="chart" size={14} />Combined ranking across both parts</li>
              <li><SaIcon name="shield" size={14} />Same Basic and Pro security</li>
            </ul>
            <span className="btn ct-cta" aria-disabled="true">Coming soon</span>
          </div>
        </div>
      </div>

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="tile-h" style={{ flexWrap: 'wrap' }}>
          <h2>Start from a role</h2>
          <span className="t2">Opens the MCQ builder with subjects already filled in</span>
        </div>
        <div className="ct-roles">
          {TEMPLATES.map((t) => (
            <Link key={t} href={`/admin/tests/new?template=${encodeURIComponent(t)}`} className="ct-role">
              <SaIcon name="list" size={15} />{t}<SaIcon name="arrow" size={14} />
            </Link>
          ))}
        </div>
      </div>

      <div className="grid sa-two" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)' }}>
        <div className="tile line">
          <div className="tile-h"><h2>How it works</h2></div>
          <ol className="ct-steps">
            <li><span>1</span><div><b>Build</b><p>Choose subjects or problems, a time limit and Basic or Pro security.</p></div></li>
            <li><span>2</span><div><b>Invite</b><p>Paste candidate emails. People without an account get the test when they sign up.</p></div></li>
            <li><span>3</span><div><b>Review</b><p>Scores, code and an integrity report for every candidate, ranked and exportable.</p></div></li>
          </ol>
        </div>
        <div className="tile line">
          <div className="tile-h"><h2>Security levels</h2><span className="t2">chosen per test</span></div>
          <div className="sa-table-wrap">
            <table className="sa-table ct-sec">
              <thead><tr><th>Check</th><th>Basic</th><th>Pro</th></tr></thead>
              <tbody>
                {SECURITY.map((r) => (
                  <tr key={r.label}>
                    <td>{r.label}</td>
                    <td>{r.basic ? <SaIcon name="check" size={16} className="ok" /> : <span className="t2">—</span>}</td>
                    <td><SaIcon name="check" size={16} className="ok" /></td>
                  </tr>
                ))}
                <tr>
                  <td><b>Coding invite cost</b></td>
                  <td><b>5</b> <span className="t2" style={{ display: 'inline' }}>credits</span></td>
                  <td><b>10</b> <span className="t2" style={{ display: 'inline' }}>credits</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="t2" style={{ marginBottom: 0 }}>MCQ invites are free at either level.</p>
        </div>
      </div>
    </div>
  );
}
