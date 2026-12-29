import { Outlet, createRootRoute } from '@tanstack/react-router';

import { GuardaCaptura } from '@/app/shell/GuardaCaptura';
import { PageProgress } from '@/app/shell/PageProgress';
import { ScreenAccessibility } from '@/app/shell/ScreenAccessibility';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="min-h-dvh bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <PageProgress />
      <ScreenAccessibility />
      <GuardaCaptura />
      <Outlet />
    </div>
  );
}
