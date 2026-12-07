'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMe } from '@/components/recruiter/Shell';
import { Loading } from '@/components/super-admin/ui';

// Candidate profiles live in the super admin console; recruiters see results per test.
export default function UserRedirect() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const router = useRouter();
  useEffect(() => { router.replace(me?.role === 'SUPER_ADMIN' ? `/pro-admin/users/${id}` : '/admin'); }, [id, me, router]);
  return <Loading label="Redirecting…" />;
}
