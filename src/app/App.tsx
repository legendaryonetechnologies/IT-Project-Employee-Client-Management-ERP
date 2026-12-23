import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { ensureSeeded } from '@/database/seed';
import { clearAllTables } from '@/database/backup';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';
import { AppRouter } from './router';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureSeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err: unknown) => {
        console.error('Database initialization error:', err);
        if (active) setError(err instanceof Error ? err.message : 'Failed to initialize local IndexedDB.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center space-y-4">
        <BrandLogo size="lg" showText subtitle={BRAND.fullName} />
        <div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-3">
          <div>
            <div className="font-semibold">Local Storage Error</div>
            <p className="mt-1 text-xs">{error}</p>
          </div>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={async () => {
                setError(null);
                await clearAllTables();
                await ensureSeeded(true);
                setReady(true);
              }}
              className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
            >
              Reset Local Demo DB
            </button>
          </div>
        </div>
        <DeveloperCredit />
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center space-y-5">
        <BrandLogo size="lg" showText subtitle={BRAND.tagline} />
        <div className="flex flex-col items-center gap-2">
          <div className="h-1.5 w-48 rounded-full bg-secondary overflow-hidden">
            <div className="h-full w-1/2 bg-primary rounded-full animate-pulse" />
          </div>
          <p className="text-xs text-muted-foreground">
            Initializing local IndexedDB workspace &amp; demonstration records...
          </p>
        </div>
        <DeveloperCredit />
      </div>
    );
  }

  return (
    <>
      <AppRouter />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}
export default App;
