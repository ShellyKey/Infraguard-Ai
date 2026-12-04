import { useMemo } from 'react';
import type { ScanResult } from '../types';
import { adaptScanResponse } from '../api/adapter';
import { mockScanResponse } from '../mock/data';
import { recordScanHistory } from '../utils/scanHistory';

const useMock = import.meta.env.VITE_USE_MOCK === 'true';

export function useScanResult(): ScanResult | null {
  return useMemo(() => {
    const raw = sessionStorage.getItem('infraguard_scan_result');
    if (raw) {
      try {
        return JSON.parse(raw) as ScanResult;
      } catch {
        // fall through to mock fallback
      }
    }
    if (useMock) {
      const demo = adaptScanResponse(mockScanResponse);
      sessionStorage.setItem('infraguard_scan_result', JSON.stringify(demo));
      recordScanHistory(demo);
      return demo;
    }
    return null;
  }, []);
}
