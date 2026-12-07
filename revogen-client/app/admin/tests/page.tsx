'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, errorMessages, fmtDate, SECURITY_META } from '@/components/recruiter/lib';
import { Confirm, Empty, ErrorList, Loading, SaIcon, SearchBox, useToast } from '@/components/super-admin/ui';

type Kind = 'MCQ' | 'CODING';
interface Row {
  id: string;
  kind: Kind;
  title: string;
  duration: number;
  securityLevel?: string;
  isPractice?: boolean;
  createdAt: string;
  questions: number;
  invited: number;
  attempts: number;
}
interface McqTest { id: string; title: string; duration: number; securityLevel?: string; isPractice?: boolean; createdAt: string; _count?: { questions: number; invitations: number; attempts: number } }
interface CodingTest { id: string; title: string; duration: number; securityLevel?: string; createdAt: string; questions?: unknown[]; _count?: { invitations: number; attempts: number } }

type Filter = 'all' | 'mcq' | 'coding';
type Sort = 'recent' | 'oldest' | 'alpha' | 'attempts';

export default function TestsPage() {
  return <Suspense fallback={<Loading />}><Tests /></Suspense>;
}

function Tests() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const initial = params.get('type');
  const [filter, setFilter] = useState<Filter>(initial === 'mcq' || initial === 'coding' ? initial : 'all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteErrors, setDeleteErrors] = useState<string[]>([]);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [m, c] = await Promise.allSettled([api<McqTest[]>('/tests'), api<CodingTest[]>('/coding-tests')]);
    const list: Row[] = [];
    if (m.status === 'fulfilled') {
      m.value.forEach((t) => list.push({
        id: t.id, kind: 'MCQ', title: t.title, duration: t.duration, securityLevel: t.securityLevel, isPractice: t.isPractice,
        createdAt: t.createdAt, questions: t._count?.questions ?? 0, invited: t._count?.invitations ?? 0, attempts: t._count?.attempts ?? 0,
      }));
    }
    if (c.status === 'fulfilled') {
      c.value.forEach((t) => list.push({
        id: t.id, kind: 'CODING', title: t.title, duration: t.duration, securityLevel: t.securityLevel, createdAt: t.createdAt,
        questions: t.questions?.length ?? 0, invited: t._count?.invitations ?? 0, attempts: t._count?.attempts ?? 0,
      }));
    }
    const failed = [m, c].find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    setErrors(failed ? errorMessages(failed.reason) : []);
    setRows(list);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (!menuFor) return;
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.sa-menu-wrap')) setMenuFor(null); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuFor]);

  const setType = (f: Filter) => {
    setFilter(f);
    router.replace(f === 'all' ? '/admin/tests' : `/admin/tests?type=${f}`, { scroll: false });
  };

  const shown = useMemo(() => {
    let list = (rows ?? []).filter((r) => filter === 'all' || r.kind === (filter === 'mcq' ? 'MCQ' : 'CODING'));
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((r) => r.title.toLowerCase().includes(q));
    const by: Record<Sort, (a: Row, b: Row) => number> = {
      recent: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      oldest: (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
      alpha: (a, b) => a.title.localeCompare(b.title),
      attempts: (a, b) => b.attempts - a.attempts,
    };
    return [...list].sort(by[sort]);
  }, [rows, filter, search, sort]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteErrors([]);
    try {
      await api(deleting.kind === 'MCQ' ? `/tests/${deleting.id}` : `/coding-tests/${deleting.id}`, { method: 'DELETE' });
      toast(`“${deleting.title}” deleted.`);
      setDeleting(null);
      load();
    } catch (e) {
      setDeleteErrors(errorMessages(e));
    } finally {
      setDeleteBusy(false);
    }
  };

  const counts = { all: rows?.length ?? 0, mcq: rows?.filter((r) => r.kind === 'MCQ').length ?? 0, coding: rows?.filter((r) => r.kind === 'CODING').length ?? 0 };
  const links = (r: Row) => r.kind === 'MCQ'
    ? { open: `/admin/tests/${r.id}/questions`, invite: `/admin/tests/${r.id}/invite`, results: `/admin/tests/${r.id}/results` }
    : { open: `/admin/coding-tests/${r.id}`, invite: `/admin/coding-tests/${r.id}/assign`, results: `/admin/coding-tests/${r.id}/results` };

  return (
    <div className="fade">
      <div className="sa-head">
        <div>
          <h1>Tests</h1>
          <p>Every MCQ and coding assessment you&apos;ve created. Invite candidates and review results from here.</p>
        </div>
        <div className="act">
          <Link href="/admin/tests/new" className="btn"><SaIcon name="list" size={16} />New MCQ test</Link>
          <Link href="/admin/coding-tests/create" className="btn dark"><SaIcon name="code" size={16} />New coding test</Link>
        </div>
      </div>

      <div className="tile line">
        <div className="sa-tabs" role="tablist" aria-label="Test type" style={{ marginTop: -6 }}>
          {([['all', 'All tests'], ['mcq', 'MCQ'], ['coding', 'Coding']] as [Filter, string][]).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setType(k)}>
              {l}<span className="chip">{counts[k]}</span>
            </button>
          ))}
        </div>
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search tests by title" label="Search tests" />
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort tests">
            <option value="recent">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="alpha">Title A–Z</option>
            <option value="attempts">Most attempts</option>
          </select>
        </div>

        <ErrorList errors={errors} />
        {!rows ? <Loading /> : shown.length === 0 ? (
          rows.length === 0 ? (
            <Empty title="Create your first test" action={<Link href="/admin/Create_Tests" className="btn dark"><SaIcon name="plus" size={16} />Create a test</Link>}>
              Build an MCQ round from the question bank or a proctored coding test, then invite candidates by email.
            </Empty>
          ) : <Empty title="No tests match">Try another search or type.</Empty>
        ) : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr><th>Test</th><th>Security</th><th className="num-col">Invited</th><th className="num-col">Attempts</th><th>Created</th><th className="act-col"><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const l = links(r);
                  const sec = SECURITY_META[r.securityLevel ?? 'BASIC'] ?? SECURITY_META.BASIC;
                  return (
                    <tr key={`${r.kind}-${r.id}`}>
                      <td>
                        <Link href={l.open} className="sa-cell-user">
                          <span className={`ico ${r.kind === 'MCQ' ? 'indigo' : 'sky'}`} style={{ width: 34, height: 34 }}><SaIcon name={r.kind === 'MCQ' ? 'list' : 'code'} size={16} /></span>
                          <div style={{ minWidth: 0 }}>
                            <p className="t1" style={{ maxWidth: 320 }}>{r.title}</p>
                            <p className="t2" style={{ margin: 0 }}>{r.kind === 'MCQ' ? 'MCQ' : 'Coding'}{r.isPractice ? ' · practice' : ''} · {r.questions} {r.kind === 'MCQ' ? 'question' : 'problem'}{r.questions === 1 ? '' : 's'} · {r.duration} min</p>
                          </div>
                        </Link>
                      </td>
                      <td><span className={`chip ${sec.chip}`} title={sec.hint}>{sec.label}</span></td>
                      <td className="num-col">{r.invited}</td>
                      <td className="num-col">{r.attempts}</td>
                      <td className="t2" style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.createdAt)}</td>
                      <td className="act-col">
                        <div className="sa-menu-wrap">
                          <Link href={l.invite} className="btn sm">Invite</Link>
                          <Link href={l.results} className="btn sm">Results</Link>
                          <button className="sa-icon-btn" aria-label={`More actions for ${r.title}`} aria-expanded={menuFor === `${r.kind}-${r.id}`}
                            onClick={() => setMenuFor(menuFor === `${r.kind}-${r.id}` ? null : `${r.kind}-${r.id}`)}>
                            <SaIcon name="down" size={15} />
                          </button>
                          {menuFor === `${r.kind}-${r.id}` && (
                            <div className="sa-menu" role="menu">
                              <Link role="menuitem" href={l.open}><SaIcon name={r.kind === 'MCQ' ? 'edit' : 'eye'} size={15} />{r.kind === 'MCQ' ? 'Manage questions' : 'View test'}</Link>
                              <Link role="menuitem" href={l.invite}><SaIcon name="mail" size={15} />Invite candidates</Link>
                              <Link role="menuitem" href={l.results}><SaIcon name="chart" size={15} />Results</Link>
                              <button role="menuitem" className="danger" onClick={() => { setMenuFor(null); setDeleteErrors([]); setDeleting(r); }}><SaIcon name="trash" size={15} />Delete…</button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleting && (
        <Confirm title={`Delete “${deleting.title}”?`} tone="danger" action="Delete test" busy={deleteBusy} errors={deleteErrors}
          body={<>
            <p>This deletes the test{deleting.attempts ? <>, its <b>{deleting.attempts} attempt{deleting.attempts === 1 ? '' : 's'}</b> and their results</> : ''}{deleting.invited ? ` and ${deleting.invited} invitation${deleting.invited === 1 ? '' : 's'}` : ''}. It can&apos;t be undone.</p>
            {deleting.invited > 0 && <p className="t2">Credits already spent on invitations aren&apos;t refunded.</p>}
          </>}
          confirmText={deleting.attempts > 0 ? deleting.title : undefined}
          onConfirm={confirmDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
