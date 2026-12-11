'use client';

import { useRef, useState, useCallback, DragEvent } from 'react';
import { Camera, Image, FileText, X, FilePlus, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';
import type { UploadedFile } from '@/lib/types';

interface UploadZoneProps {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  maxFiles?: number;
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const ALL_TYPES = [...IMAGE_TYPES, 'application/pdf'];

// Blob upload threshold: PDFs larger than this go to Vercel Blob directly
const BLOB_THRESHOLD_BYTES = 2 * 1024 * 1024; // 2 MB
// Hard limit for base64 payloads (Vercel serverless 4.5 MB, leave headroom)
const BASE64_HARD_LIMIT_BYTES = 3 * 1024 * 1024; // 3 MB

async function compressImage(file: File): Promise<{ data: string; previewUrl: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const img = new globalThis.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const MAX_SIDE = 1600;
      let { width, height } = img;
      if (width > MAX_SIDE || height > MAX_SIDE) {
        const ratio = Math.min(MAX_SIDE / width, MAX_SIDE / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(objectUrl);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const base64Data = dataUrl.split(',')[1];
      resolve({ data: base64Data, previewUrl: dataUrl, sizeBytes: Math.round(base64Data.length * 0.75) });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Impossible de lire : ${file.name}`));
    };

    img.src = objectUrl;
  });
}

async function readPdfAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = () => reject(new Error(`Impossible de lire : ${file.name}`));
    reader.readAsDataURL(file);
  });
}

async function uploadPdfToBlob(file: File): Promise<{ blobUrl: string }> {
  // Check if Blob is available
  const statusRes = await fetch('/api/blob-upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'check' }) });
  if (!statusRes.ok) {
    const j = await statusRes.json().catch(() => ({}));
    if ((j as { available?: boolean }).available === false) {
      throw new Error('BLOB_NOT_AVAILABLE');
    }
    throw new Error('Erreur upload Blob');
  }

  const { upload } = await import('@vercel/blob/client');
  const blob = await upload(file.name, file, {
    access: 'public',
    handleUploadUrl: '/api/blob-upload',
  });
  return { blobUrl: blob.url };
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

export function UploadZone({ files, onFilesChange, maxFiles = 12 }: UploadZoneProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  const remaining = maxFiles - files.length;

  const processFiles = useCallback(
    async (rawFiles: File[]) => {
      const toProcess = rawFiles
        .filter((f) => ALL_TYPES.includes(f.type))
        .slice(0, remaining);
      if (toProcess.length === 0) return;

      setFileErrors([]);
      const tempIds = toProcess.map(() => crypto.randomUUID());
      setProcessingIds((prev) => new Set([...Array.from(prev), ...tempIds]));

      const errors: string[] = [];
      const results = await Promise.allSettled(
        toProcess.map(async (file, i): Promise<UploadedFile> => {
          if (file.type === 'application/pdf') {
            const sizeBytes = file.size;

            // Large PDF → try Vercel Blob
            if (sizeBytes > BLOB_THRESHOLD_BYTES) {
              try {
                const { blobUrl } = await uploadPdfToBlob(file);
                return { id: tempIds[i], name: file.name, mimeType: 'application/pdf', data: '', blobUrl, isImage: false, sizeBytes };
              } catch (err) {
                const msg = (err as Error).message;
                if (msg === 'BLOB_NOT_AVAILABLE') {
                  // Blob not set up — fall through to base64 if small enough
                  if (sizeBytes > BASE64_HARD_LIMIT_BYTES) {
                    throw new Error(`"${file.name}" est trop volumineux (${formatSize(sizeBytes)}). Max ~3 Mo. Photographiez les pages ou activez Vercel Blob.`);
                  }
                  // small enough for base64
                } else {
                  throw err;
                }
              }
            }

            // Small PDF or Blob fallback → base64
            if (sizeBytes > BASE64_HARD_LIMIT_BYTES) {
              throw new Error(`"${file.name}" est trop volumineux (${formatSize(sizeBytes)}). Max ~3 Mo. Photographiez les pages plutôt qu'importer le PDF.`);
            }
            const data = await readPdfAsBase64(file);
            return { id: tempIds[i], name: file.name, mimeType: 'application/pdf', data, isImage: false, sizeBytes };
          }

          // Image
          const { data, previewUrl, sizeBytes } = await compressImage(file);
          return { id: tempIds[i], name: file.name, mimeType: 'image/jpeg', data, previewUrl, isImage: true, sizeBytes };
        }),
      );

      const newFiles: UploadedFile[] = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled') newFiles.push(r.value);
        else errors.push((r.reason as Error).message);
      });

      setProcessingIds((prev) => {
        const next = new Set(prev);
        tempIds.forEach((id) => next.delete(id));
        return next;
      });

      if (errors.length > 0) setFileErrors(errors);
      onFilesChange([...files, ...newFiles]);
    },
    [files, onFilesChange, remaining],
  );

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    processFiles(Array.from(e.dataTransfer.files));
  }

  function removeFile(id: string) {
    const f = files.find((x) => x.id === id);
    if (f?.previewUrl) URL.revokeObjectURL(f.previewUrl);
    onFilesChange(files.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-3">
      <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleInputChange} />
      <input ref={pdfInputRef} type="file" accept="application/pdf" multiple className="hidden" onChange={handleInputChange} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleInputChange} />

      {fileErrors.map((e, i) => (
        <div key={i} className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {e}
        </div>
      ))}

      {files.length === 0 ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          className={clsx(
            'flex min-h-[240px] flex-col items-center justify-center gap-6 rounded-2xl border-2 border-dashed p-8 transition-all',
            isDragging ? 'border-brick bg-brick/5' : 'border-line bg-paper-dark',
          )}
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-paper shadow-card">
              <Image className="h-6 w-6 text-ink-soft" />
            </div>
            <p className="text-sm font-medium text-ink">Photos du cours</p>
            <p className="text-xs text-ink-soft">Jusqu'à {maxFiles} photos ou PDF</p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink bg-paper px-4 py-3.5 text-sm font-medium text-ink transition-all hover:bg-ink hover:text-paper active:scale-95"
            >
              <Camera className="h-4 w-4" />
              Photographier
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-paper transition-all hover:bg-brick active:scale-95"
            >
              <Image className="h-4 w-4" />
              Galerie photos
            </button>
          </div>

          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            className="flex items-center gap-1.5 text-xs text-ink-soft underline underline-offset-2 hover:text-ink"
          >
            <FileText className="h-3.5 w-3.5" />
            Importer un PDF
          </button>
        </div>
      ) : (
        <div>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            className={clsx(
              'grid grid-cols-3 gap-2 rounded-xl border p-3 transition-all sm:grid-cols-4',
              isDragging ? 'border-brick bg-brick/5' : 'border-line bg-paper-dark',
            )}
          >
            {files.map((f, idx) => (
              <div key={f.id} className="group relative aspect-square">
                {f.isImage && f.previewUrl ? (
                  <img src={f.previewUrl} alt={f.name} className="h-full w-full rounded-lg object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-lg bg-paper p-2 shadow-sm">
                    <FileText className="h-6 w-6 text-ink-soft" />
                    <span className="line-clamp-2 text-center text-[10px] text-ink-soft">{f.name}</span>
                    {f.sizeBytes && (
                      <span className="text-[9px] text-ink-soft/60">{formatSize(f.sizeBytes)}</span>
                    )}
                    {f.blobUrl && (
                      <span className="rounded bg-green-100 px-1 text-[8px] font-medium text-green-700">Blob ✓</span>
                    )}
                  </div>
                )}
                <span className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink/70 text-[10px] font-bold text-paper">
                  {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeFile(f.id)}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow transition-opacity group-hover:opacity-100 active:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}

            {remaining > 0 && (
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line bg-paper text-xs text-ink-soft transition-colors hover:border-ink-soft active:scale-95"
              >
                <FilePlus className="h-4 w-4" />
                <span>Ajouter</span>
              </button>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-ink-soft">
              {files.length} doc{files.length > 1 ? 's' : ''} · {remaining} restant{remaining > 1 ? 's' : ''}
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => cameraInputRef.current?.click()} disabled={remaining === 0}
                className="flex items-center gap-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-40">
                <Camera className="h-3.5 w-3.5" /> Photo
              </button>
              <button type="button" onClick={() => galleryInputRef.current?.click()} disabled={remaining === 0}
                className="flex items-center gap-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-40">
                <Image className="h-3.5 w-3.5" /> Galerie
              </button>
              <button type="button" onClick={() => pdfInputRef.current?.click()} disabled={remaining === 0}
                className="flex items-center gap-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-40">
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {processingIds.size > 0 && (
        <p className="text-center text-xs text-ink-soft animate-pulse">
          Compression en cours{processingIds.size > 1 ? ` (${processingIds.size})` : ''}…
        </p>
      )}
    </div>
  );
}
