'use client';

import { useParams } from 'next/navigation';
import McqResults from '@/components/recruiter/McqResults';

export default function McqResultsPage() {
  const { id } = useParams<{ id: string }>();
  return <McqResults testId={id} pro={false} />;
}
