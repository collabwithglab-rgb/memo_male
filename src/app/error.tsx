'use client';

import { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Optionally log the error to an error reporting service
    console.error('Applicazione andata in crash:', error);
  }, [error]);

  return (
    <div role="alert" className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-500 rounded-2xl flex items-center justify-center mb-6">
        <svg aria-hidden="true" className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
      </div>
      <h2 className="text-2xl font-bold mb-3">Qualcosa è andato storto</h2>
      <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-8">
        Si è verificato un errore imprevisto. Non preoccuparti, i tuoi appunti sono salvi nel browser.
      </p>
      <button
        onClick={() => reset()}
        className="px-6 py-3 bg-black dark:bg-white text-white dark:text-black font-semibold rounded-xl hover:scale-105 transition-transform"
      >
        Riprova
      </button>
    </div>
  );
}
