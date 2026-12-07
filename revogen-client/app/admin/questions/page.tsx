import { redirect } from 'next/navigation';

// The MCQ list lives at /admin/mcq-question-bank.
export default function LegacyQuestionsList() {
  redirect('/admin/mcq-question-bank');
}
