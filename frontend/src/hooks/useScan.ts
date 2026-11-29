// ─── useScan Hook ──────────────────────────────────────────────
// Manages the full scan lifecycle: trigger → progress → result/error.

import { useState, useCallback } from 'react';
import type { ScanResult, ScanProgress } from '../types';
import { scanSampleProject } from '../api/client';
import { adaptScanResponse } from '../api/adapter';
import { scanUploadedFilesLocally } from '../api/localScanner';
import { mockScanResponse } from '../mock/data';

const useMock = import.meta.env.VITE_USE_MOCK === 'true';

const PHASES: ScanProgress[] = [
  { phase: 'scanning', message: 'Running security scanners…', percent: 20 },
  { phase: 'normalizing', message: 'Normalizing findings…', percent: 50 },
  { phase: 'analyzing', message: 'AI analysis in progress…', percent: 75 },
  { phase: 'complete', message: 'Scan complete!', percent: 100 },
];

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function useScan() {
  const [progress, setProgress] = useState<ScanProgress>({
    phase: 'idle',
    message: '',
    percent: 0,
  });
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startScan = useCallback(async () => {
    setError(null);
    setResult(null);

    try {
      if (useMock) {
        for (const phase of PHASES) {
          setProgress(phase);
          await delay(650 + Math.random() * 400);
        }
        const adapted = adaptScanResponse(mockScanResponse, 'sample-mock');
        setResult(adapted);
      } else {
        setProgress(PHASES[0]!);
        const rawPromise = scanSampleProject();

        setProgress(PHASES[1]!);
        await delay(500);
        setProgress(PHASES[2]!);

        const raw = await rawPromise;
        setProgress(PHASES[3]!);

        const adapted = adaptScanResponse(raw, 'sample-backend');
        setResult(adapted);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setProgress({ phase: 'error', message, percent: 0 });
      setError(message);
    }
  }, []);

  const startFileScan = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setError(null);
    setResult(null);

    try {
      setProgress({ phase: 'scanning', message: `Scanning ${files.length} uploaded file(s)…`, percent: 25 });
      await delay(550);
      setProgress(PHASES[1]!);
      const raw = await scanUploadedFilesLocally(files);
      await delay(550);
      setProgress(PHASES[2]!);
      await delay(650);
      setProgress(PHASES[3]!);
      const adapted = adaptScanResponse(raw, 'uploaded-files');
      setResult(adapted);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to scan uploaded files';
      setProgress({ phase: 'error', message, percent: 0 });
      setError(message);
    }
  }, []);

  const reset = useCallback(() => {
    setProgress({ phase: 'idle', message: '', percent: 0 });
    setResult(null);
    setError(null);
  }, []);

  return { progress, result, error, startScan, startFileScan, reset };
}
