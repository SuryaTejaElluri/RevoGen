import { redirect } from 'next/navigation';

// Only super admins can change the shared MCQ bank (in the super admin console).
export default function EditBankQuestionRedirect() {
  redirect('/admin/mcq-question-bank');
}
