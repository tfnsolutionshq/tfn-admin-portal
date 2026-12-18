import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from './providers/AppProviders';
import { AppRouter } from '@/routes/AppRouter';
import { Overlays } from '@/shared/components/ui/Overlays';

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AppRouter />
        <Overlays />
      </BrowserRouter>
    </AppProviders>
  );
}
