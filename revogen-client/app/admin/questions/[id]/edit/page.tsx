'use client';

import { useParams } from 'next/navigation';
import McqEditPage from '@/components/recruiter/McqEditPage';

export default function EditBankQuestion() {
  const { id } = useParams<{ id: string }>();
  return <McqEditPage key={id} id={id} />;
}
