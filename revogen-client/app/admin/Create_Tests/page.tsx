'use client';

import Link from 'next/link';
import { useCredits } from '@/components/recruiter/Shell';
import { SaIcon } from '@/components/super-admin/ui';

const BASIC = ['Fullscreen required, exits logged', 'Tab switches and focus loss logged', 'Right-click, copy and paste blocked', 'Auto-submit after 5 warnings or when time runs out'];
const PRO = ['Everything in Basic', 'Camera and microphone required', 'Entire-screen share required', 'Face detection (no face or more than one)', 'Evidence screenshots on flagged events'];

export default function CreateTestHub() {
  const { balance } = useCredits();
  return (
    <div className="fade">
      <div className="sa-head">
        <div>
          <h1>Create a test</h1>
          <p>Pick the kind of assessment. Both are proctored; you choose Basic or Pro security while creating the test.</p>
        </div>
      </div>

      <div className="rc-choice">
        <Link href="/admin/tests/new">
          <span className="ico indigo"><SaIcon name="list" size={20} /></span>
          <b>MCQ test</b>
          <p>Multiple-choice questions drawn from the question bank by subject. Quick to build, quick to score, great for screening at scale.</p>
          <ul><li>Pick subjects and how many questions from each</li><li>Scored automatically the moment it&apos;s submitted</li></ul>
          <span className="btn dark" style={{ alignSelf: 'flex-start', marginTop: 6 }}>Create MCQ test<SaIcon name="arrow" size={16} /></span>
        </Link>
        <Link href="/admin/coding-tests/create">
          <span className="ico sky"><SaIcon name="code" size={20} /></span>
          <b>Coding test</b>
          <p>Real problems run in a sandbox against visible and hidden test cases, in C, C++, Java, Python or JavaScript.</p>
          <ul><li>Choose problems from the coding bank, easy to hard</li><li>See each candidate&apos;s code, score and integrity report</li></ul>
          <span className="btn dark" style={{ alignSelf: 'flex-start', marginTop: 6 }}>Create coding test<SaIcon name="arrow" size={16} /></span>
        </Link>
        <div style={{ cursor: 'default', opacity: .75 }} aria-disabled="true">
          <span className="ico amber"><SaIcon name="bolt" size={20} /></span>
          <b>Hybrid test <span className="chip amber" style={{ marginLeft: 6 }}>Coming soon</span></b>
          <p>MCQs and coding problems in one sitting, for a complete picture of a candidate in a single invite.</p>
        </div>
      </div>

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="tile-h" style={{ flexWrap: 'wrap' }}>
          <h2>Security levels</h2>
          <span className="t2">MCQ invites are free · coding invites use credits · {balance ?? '–'} available</span>
        </div>
        <div className="grid sa-two" style={{ marginTop: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
          <div className="rc-stat" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="chip sky">Basic</span><b style={{ fontSize: 14 }}>Coding: 5 credits per candidate</b>
            </div>
            {BASIC.map((f) => <div key={f} className="sa-check ok"><SaIcon name="check" size={15} />{f}</div>)}
          </div>
          <div className="rc-stat" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="chip dark">Pro</span><b style={{ fontSize: 14 }}>Coding: 10 credits per candidate</b>
            </div>
            {PRO.map((f) => <div key={f} className="sa-check ok"><SaIcon name="check" size={15} />{f}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
