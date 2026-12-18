import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { MotionConfig } from 'framer-motion';
import { queryClient } from '@/core/query/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { OverlayProvider } from './OverlayContext';
import { PlatformDataProvider } from './PlatformDataContext';
import { ThemeProvider } from './ThemeContext';
import { ToastProvider } from './ToastContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <ToastProvider>
            <OverlayProvider>
              <PlatformDataProvider>
                <AuthProvider>{children}</AuthProvider>
              </PlatformDataProvider>
            </OverlayProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionConfig>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
