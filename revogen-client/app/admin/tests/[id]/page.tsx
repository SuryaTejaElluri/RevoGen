'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loading } from '@/components/super-admin/ui';

// A test's home is its management page (questions, invites, results).
export default function TestHome() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/admin/tests/${id}/questions`); }, [id, router]);
  return <Loading label="Opening test…" />;
}
