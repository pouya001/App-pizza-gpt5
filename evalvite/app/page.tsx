'use client';

import { useRef, useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { UploadZone } from '@/components/upload/UploadZone';
import { GeneratingScreen } from '@/components/GeneratingScreen';
import { EvaluationView } from '@/components/evaluation/EvaluationView';
import type { UploadedFile, Evaluation, Niveau } from '@/lib/types';
import { NIVEAUX } from '@/lib/types';

const STORAGE_KEY = 'evalvite_last_evaluation';
const NIVEAU_KEY = 'evalvite_niveau';

function saveEvaluation(ev: Evaluation) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ev)); } catch {}
}

function loadEvaluation(): Evaluation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Evaluation) : null;
  } catch { return null; }
}

function clearEvaluation() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

type Step = 'upload' | 'generating' | 'result';

export default function HomePage() {
  const [step, setStep] = useState<Step>('upload');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [niveau, setNiveau] = useState<Niveau | ''>('');
  const [hint, setHint] = useState('');
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = loadEvaluation();
      if (saved && Array.isArray(saved.exercices) && saved.exercices.length > 0) {
        setEvaluation(saved);
        setStep('result');
      }
    } catch { clearEvaluation(); }

    try {
      const savedNiveau = localStorage.getItem(NIVEAU_KEY) as Niveau | null;
      if (savedNiveau && NIVEAUX.includes(savedNiveau as Niveau)) setNiveau(savedNiveau as Niveau);
    } catch {}
  }, []);

  function handleNiveauChange(v: string) {
    setNiveau(v as Niveau);
    try { localStorage.setItem(NIVEAU_KEY, v); } catch {}
  }

  async function handleGenerate() {
    if (files.length === 0 || !niveau) return;
    setError(null);

    const controller = new AbortController();
    abortRef.current = controller;
    setStep('generating');

    try {
      // Payload size guard for base64 files (Vercel limit 4.5 MB)
      const totalBase64Bytes = files.reduce((sum, f) => sum + f.data.length, 0);
      if (totalBase64Bytes > 3_500_000) {
        const sizeMb = (totalBase64Bytes * 0.75 / 1_048_576).toFixed(1);
        setError(`Les fichiers sont trop volumineux (${sizeMb} Mo). Photographiez les pages plutôt que d'importer le PDF.`);
        setStep('upload');
        return;
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: files.map((f) => ({ name: f.name, mimeType: f.mimeType, data: f.data, blobUrl: f.blobUrl })),
          niveau,
          hint: hint.trim() || undefined,
        }),
      });

      if (!res.ok) {
        let errorMsg = 'Erreur lors de la génération.';
        try {
          const errBody = (await res.json()) as { error?: string };
          errorMsg = errBody.error ?? errorMsg;
        } catch {
          if (res.status === 413) {
            errorMsg = "Le fichier est trop volumineux. Photographiez les pages plutôt que d'importer le PDF.";
          } else if (res.status >= 500) {
            errorMsg = 'Erreur serveur. Veuillez réessayer.';
          }
        }
        throw new Error(errorMsg);
      }

      const body = (await res.json()) as { evaluation: Evaluation };
      saveEvaluation(body.evaluation);
      setEvaluation(body.evaluation);
      setStep('result');
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setStep('upload');
        return;
      }
      const msg = (err as Error).message ?? '';
      const friendlyMsg = msg.toLowerCase().includes('fetch') || msg.toLowerCase().includes('network')
        ? 'Erreur réseau — vérifiez votre connexion et réessayez.'
        : msg || 'Erreur inattendue.';
      setError(friendlyMsg);
      setStep('upload');
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
    setStep('upload');
  }

  function handleReset() {
    clearEvaluation();
    setStep('upload');
    setFiles([]);
    setHint('');
    setEvaluation(null);
    setError(null);
  }

  if (step === 'generating') return <GeneratingScreen onCancel={handleCancel} />;
  if (step === 'result' && evaluation)
    return <EvaluationView evaluation={evaluation} onBack={handleReset} />;

  const canGenerate = files.length > 0 && niveau !== '';

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-paper-dark px-6 py-4">
        <h1 className="font-display text-2xl font-bold text-ink">EvalVite</h1>
        <p className="text-xs text-ink-soft">Du cours à l'évaluation en 60 secondes</p>
      </header>

      <div className="mx-auto max-w-xl px-4 py-10">
        <div className="mb-8 text-center">
          <h2 className="font-display text-3xl font-bold leading-tight text-ink">
            Préparez une évaluation
          </h2>
          <p className="mt-3 text-sm text-ink-soft">
            Photographiez ou importez les pages du cours, et obtenez une évaluation adaptée prête à imprimer.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-error/20 bg-error/5 px-4 py-3 text-sm text-error">
            {error}
          </div>
        )}

        {/* Niveau — required */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-semibold text-ink">
            Niveau scolaire <span className="text-error">*</span>
          </label>
          <div className="relative">
            <select
              value={niveau}
              onChange={(e) => handleNiveauChange(e.target.value)}
              className={`w-full appearance-none rounded-xl border-2 bg-paper px-4 py-3 pr-10 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brick/30 ${
                niveau ? 'border-ink text-ink' : 'border-line text-ink-soft'
              }`}
            >
              <option value="" disabled>Choisir le niveau…</option>
              <optgroup label="Primaire">
                {NIVEAUX.filter(n => n.includes('primaire')).map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </optgroup>
              <optgroup label="Secondaire">
                {NIVEAUX.filter(n => n.includes('secondaire')).map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </optgroup>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          </div>
        </div>

        <UploadZone files={files} onFilesChange={setFiles} maxFiles={12} />

        {files.length > 0 && (
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-ink-soft">
              Précision <span className="font-normal">(facultatif)</span>
            </label>
            <input
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="ex. Insister sur la conjugaison, plus de calcul mental…"
              className="w-full border-0 border-b-2 border-line bg-transparent py-2 text-sm text-ink placeholder-ink-soft/50 focus:border-brick focus:outline-none transition-colors"
            />
          </div>
        )}

        <div className="mt-8">
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="w-full rounded-2xl bg-ink py-4 text-base font-semibold text-paper shadow-card transition-all hover:bg-brick hover:shadow-card-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            Générer l'évaluation
          </button>
          {!niveau && (
            <p className="mt-3 text-center text-xs text-ink-soft">
              Choisissez le niveau scolaire pour continuer
            </p>
          )}
          {niveau && files.length === 0 && (
            <p className="mt-3 text-center text-xs text-ink-soft">
              Ajoutez au moins un document pour continuer
            </p>
          )}
          {canGenerate && (
            <p className="mt-3 text-center text-xs text-ink-soft">
              {files.length} document{files.length > 1 ? 's' : ''} · {niveau} · Environ 30 à 60 secondes
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
