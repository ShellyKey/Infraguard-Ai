import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload, FolderOpen, Shield, Loader2, CheckCircle,
  AlertCircle, Zap, Terminal, FileCode2, X,
} from 'lucide-react';
import { useScan } from '../hooks/useScan';
import { useToast } from '../hooks/useToast';
import { recordScanHistory } from '../utils/scanHistory';

const PHASE_STEPS: { phase: string; label: string; icon: typeof Shield }[] = [
  { phase: 'scanning',    label: 'Running Scanners',    icon: Shield },
  { phase: 'normalizing', label: 'Normalizing Results',  icon: Zap },
  { phase: 'analyzing',   label: '4-Agent AI Pipeline',  icon: Terminal },
  { phase: 'complete',    label: 'Complete',             icon: CheckCircle },
];

function getStepState(currentPhase: string, stepPhase: string) {
  const phases = ['scanning', 'normalizing', 'analyzing', 'complete'];
  const currentIdx = phases.indexOf(currentPhase);
  const stepIdx    = phases.indexOf(stepPhase);
  if (stepIdx < currentIdx)  return 'done';
  if (stepIdx === currentIdx) return 'active';
  return 'pending';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function ScanPage() {
  const navigate     = useNavigate();
  const { progress, result, error, startScan, startFileScan } = useScan();
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const isScanning = ['scanning', 'normalizing', 'analyzing'].includes(progress.phase);

  const addFiles = useCallback((fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    setSelectedFiles(prev => {
      const existingNames = new Set(prev.map(f => f.name));
      const unique = incoming.filter(f => !existingNames.has(f.name));
      return [...prev, ...unique];
    });
    addToast('info', `Added ${incoming.length} file(s) ready to scan.`);
  }, [addToast]);

  const removeFile = useCallback((name: string) => {
    setSelectedFiles(prev => prev.filter(f => f.name !== name));
  }, []);

  const handleScanSample = useCallback(async () => {
    await startScan();
  }, [startScan]);

  const handleScanUploaded = useCallback(async () => {
    if (selectedFiles.length === 0) return;
    await startFileScan(selectedFiles);
  }, [selectedFiles, startFileScan]);

  useEffect(() => {
    if (result) {
      sessionStorage.setItem('infraguard_scan_result', JSON.stringify(result));
      recordScanHistory(result);
      addToast('success', `Scan complete! Found ${result.findings.length} findings.`);
      navigate('/dashboard');
    }
  }, [result, addToast, navigate]);

  useEffect(() => {
    if (error) addToast('error', error);
  }, [error, addToast]);

  return (
    <div className="max-w-2xl mx-auto page-enter">
      {/* Header */}
      <div className="text-center mb-10">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold mb-5"
          style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(59,130,246,0.1))',
            border: '1px solid rgba(124,58,237,0.3)',
            color: '#a78bfa',
          }}
        >
          <Shield className="w-4 h-4" />
          Infrastructure Security Scanner
        </div>
        <h1 className="text-4xl font-bold mb-3 leading-tight">
          <span style={{ color: 'var(--text-primary)' }}>Scan Your </span>
          <span className="gradient-text">Infrastructure</span>
        </h1>
        <p className="text-base max-w-lg mx-auto leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Upload Terraform, Docker, or Kubernetes files for AI-powered security analysis
          and actionable remediation recommendations.
        </p>
      </div>

      {/* Scan Area */}
      {!isScanning && progress.phase !== 'complete' && (
        <div className="space-y-4">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={e => {
              e.preventDefault();
              setIsDragOver(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="relative rounded-2xl p-10 text-center cursor-pointer transition-all duration-300"
            style={{
              border: `2px dashed ${isDragOver ? 'rgba(124,58,237,0.65)' : 'rgba(255,255,255,0.12)'}`,
              background: isDragOver ? 'rgba(124,58,237,0.08)' : 'var(--bg-card)',
              transform: isDragOver ? 'scale(1.01)' : 'scale(1)',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".tf,.yaml,.yml,.json,Dockerfile,*"
              className="hidden"
              onChange={e => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 mx-auto"
              style={{
                background: 'rgba(124,58,237,0.12)',
                border: '1px solid rgba(124,58,237,0.25)',
              }}
            >
              <Upload className={`w-7 h-7 transition-transform ${isDragOver ? 'scale-110' : ''}`} style={{ color: '#a78bfa' }} />
            </div>
            <p className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Drag &amp; drop your IaC files here, or click to browse
            </p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Supports Terraform (.tf), Kubernetes (.yaml / .yml), Dockerfiles, and JSON
            </p>
          </div>

          {/* Selected Files Queue */}
          {selectedFiles.length > 0 && (
            <div
              className="rounded-2xl p-4 space-y-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-accent)' }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#a78bfa' }}>
                  Ready to Scan ({selectedFiles.length} {selectedFiles.length === 1 ? 'file' : 'files'})
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedFiles([])}
                  className="text-xs transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Clear all
                </button>
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {selectedFiles.map(file => (
                  <div
                    key={file.name}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl"
                    style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    <FileCode2 className="w-4 h-4 shrink-0" style={{ color: '#60A5FA' }} />
                    <span className="text-xs font-mono font-medium flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
                      {file.name}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {formatBytes(file.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(file.name)}
                      aria-label={`Remove ${file.name}`}
                      className="p-1 rounded-lg transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleScanUploaded}
                className="btn-glow w-full py-2.5 text-white text-sm font-bold rounded-xl"
              >
                SCAN UPLOADED FILES
              </button>
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
            <span className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>or</span>
            <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
          </div>

          {/* Sample Project */}
          <button
            onClick={handleScanSample}
            className="w-full flex items-center gap-4 p-5 rounded-2xl text-left transition-all duration-200 group"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.4)'; e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)'; }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-all"
              style={{ background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.2)' }}
            >
              <FolderOpen className="w-6 h-6" style={{ color: '#a78bfa' }} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>
                Use Sample Project
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Scan a pre-configured Terraform project with intentional security issues (S3, networking, containers)
              </p>
            </div>
            <div className="btn-glow shrink-0 px-5 py-2.5 text-white text-sm font-bold rounded-xl">
              SCAN
            </div>
          </button>
        </div>
      )}

      {/* Progress */}
      {isScanning && (
        <div
          className="rounded-2xl p-8"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-3 mb-7">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)' }}
            >
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#a78bfa' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{progress.message}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>This may take a moment…</p>
            </div>
          </div>

          <div className="h-1.5 rounded-full overflow-hidden mb-7" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${progress.percent}%`,
                background: 'linear-gradient(90deg, #7C3AED, #3B82F6)',
                boxShadow: '0 0 10px rgba(124,58,237,0.5)',
              }}
            />
          </div>

          <div className="space-y-3">
            {PHASE_STEPS.map(step => {
              const state = getStepState(progress.phase, step.phase);
              const Icon = step.icon;
              return (
                <div key={step.phase} className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all shrink-0"
                    style={
                      state === 'done'   ? { background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.3)' } :
                      state === 'active' ? { background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.4)' } :
                                           { background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }
                    }
                  >
                    {state === 'done'   ? <CheckCircle className="w-4 h-4" style={{ color: '#4ade80' }} /> :
                     state === 'active' ? <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#a78bfa' }} /> :
                                          <Icon className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />}
                  </div>
                  <span
                    className="text-sm font-medium transition-colors"
                    style={
                      state === 'done'   ? { color: '#4ade80' } :
                      state === 'active' ? { color: '#a78bfa' } :
                                           { color: 'var(--text-muted)' }
                    }
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Error */}
      {progress.phase === 'error' && (
        <div
          className="rounded-2xl p-8 text-center"
          style={{ background: 'var(--bg-card)', border: '1px solid rgba(248,113,113,0.2)' }}
        >
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}
          >
            <AlertCircle className="w-7 h-7" style={{ color: '#f87171' }} />
          </div>
          <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Scan Failed</h3>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>{error}</p>
          <button
            onClick={handleScanSample}
            className="btn-glow px-6 py-2.5 text-white text-sm font-bold rounded-xl"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}
