// ─── API Client ────────────────────────────────────────────────
// All backend HTTP calls live here. Nothing else in the app
// imports fetch/axios directly. If the backend URL or auth changes,
// only this file needs updating.

import type { BackendScanResponse } from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, init);

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = typeof body?.detail === 'string' ? body.detail : res.statusText;
    throw new ApiError(res.status, detail || 'Scan request failed');
  }

  return res.json() as Promise<T>;
}

/** Trigger a scan of the sample IaC project (GET /scan) */
export async function scanSampleProject(): Promise<BackendScanResponse> {
  return request<BackendScanResponse>('/scan');
}

/** Scan one or more files, including optional ZIP projects. */
export async function scanUploadedFiles(files: File[]): Promise<BackendScanResponse> {
  const body = new FormData();
  for (const file of files) {
    body.append('file', file);
  }
  return request<BackendScanResponse>('/scan', { method: 'POST', body });
}

/** Health check (GET /) */
export async function healthCheck(): Promise<{ message: string }> {
  return request<{ message: string }>('/');
}

export { ApiError };
