'use client';

// Super admin console frame (the shared Bento console with super admin navigation).
import type { ReactNode } from 'react';
import ConsoleShell, { type Me, type NavItem } from './ConsoleShell';
import { sa } from './api';

export { useMe } from './ConsoleShell';

const NAV: NavItem[] = [
  { href: '/pro-admin', label: 'Overview', icon: 'grid' },
  { href: '/pro-admin/users', label: 'Users', icon: 'users' },
  { href: '/pro-admin/mcq', label: 'MCQ bank', icon: 'list' },
  { href: '/pro-admin/coding', label: 'Coding bank', icon: 'code' },
];

export default function Shell({ children }: { children: ReactNode }) {
  return (
    <ConsoleShell nav={NAV} home="/pro-admin" label="Super admin" gate={() => sa<Me>('/me')} deniedMessage="This area is for super admins only.">
      {children}
    </ConsoleShell>
  );
}
