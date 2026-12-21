'use client';

import { useEffect } from 'react';

/** Whatever breaks, the visitor gets a branded page in their language, not a crash. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[app] client error', error?.message);
  }, [error]);

  const arabic = typeof document === 'undefined' || document.documentElement.lang !== 'en';

  return (
    <div className="center-page">
      <main className="auth-card">
        <div className="auth-head">
          <h1>{arabic ? 'حصلت مشكلة في الصفحة' : 'Something broke on this page'}</h1>
          <p>
            {arabic
              ? 'بياناتك اللي كتبتها لسه موجودة. جرّب تاني، ولو المشكلة كملت ابعتلنا على واتساب.'
              : 'What you typed is still here. Try again; if it keeps happening, message us on WhatsApp.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-full" onClick={() => reset()}>
          {arabic ? 'جرّب تاني' : 'Try again'}
        </button>
      </main>
    </div>
  );
}
