'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, errorMessages } from '@/components/recruiter/lib';
import { ErrorList, Loading, SaIcon } from '@/components/super-admin/ui';

// Sends you to the Basic or Pro results view, depending on the test's security level.
export default function ResultsRouter() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    api<{ securityLevel: string }>(`/tests/${id}/manage`)
      .then((t) => router.replace(`/admin/tests/${id}/results/${t.securityLevel === 'PRO' ? 'pro' : 'basic'}`))
      .catch((e) => setErrors(errorMessages(e)));
  }, [id, router]);

  if (errors.length) {
    return <div><Link href="/admin/tests" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>;
  }
  return <Loading label="Loading results…" />;
}
