'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMe } from '@/components/recruiter/Shell';
import { Loading } from '@/components/super-admin/ui';

// User management lives in the super admin console; recruiters see candidates per test.
export default function UsersRedirect() {
  const me = useMe();
  const router = useRouter();
  useEffect(() => { router.replace(me?.role === 'SUPER_ADMIN' ? '/pro-admin/users' : '/admin'); }, [me, router]);
  return <Loading label="Redirecting…" />;
}
