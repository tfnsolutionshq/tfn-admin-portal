import { MotionConfig } from 'framer-motion';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './providers/AuthContext';
import { OverlayProvider } from './providers/OverlayContext';
import { PlatformDataProvider } from './providers/PlatformDataContext';
import { ThemeProvider } from './providers/ThemeContext';
import { ToastProvider } from './providers/ToastContext';
import { AppRouter } from '@/routes/AppRouter';
import { Overlays } from '@/shared/components/ui/Overlays';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <OverlayProvider>
            <PlatformDataProvider>
              <AuthProvider>
                <BrowserRouter>
                  <AppRouter />
                  <Overlays />
                </BrowserRouter>
              </AuthProvider>
            </PlatformDataProvider>
          </OverlayProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

