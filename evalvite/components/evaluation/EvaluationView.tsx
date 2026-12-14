'use client';

import { useState } from 'react';
import { ArrowLeft, Printer, FileDown, FileText } from 'lucide-react';
import { MatiereBadge } from '@/components/ui/Badge';
import { ExerciceRenderer } from './ExerciceRenderer';
import type { Evaluation } from '@/lib/types';

interface Props {
  evaluation: Evaluation;
  onBack: () => void;
}

function EvalHeader({ evaluation, isCorrige }: { evaluation: Evaluation; isCorrige: boolean }) {
  return (
    <div className="mb-6 space-y-3">
      <h1 className="font-display text-2xl font-bold text-ink print:text-xl">
        {isCorrige ? `✓ Corrigé — ${evaluation.titre}` : evaluation.titre}
      </h1>

      {!isCorrige && (
        <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-t border-line py-3">
          {[
            { label: 'Nom', width: 'min-w-[140px]' },
            { label: 'Date', width: 'min-w-[100px]' },
            {
              label: 'Note',
              value: evaluation.total_points ? `     / ${evaluation.total_points}` : undefined,
              width: 'min-w-[80px]',
            },
          ].map(({ label, value, width }) => (
            <div key={label} className="flex items-end gap-2">
              <span className="text-sm font-medium text-ink-soft">{label} :</span>
              <div className={`border-b border-ink/40 pb-0.5 ${width} print:min-w-[120px]`}>
                <span className="text-sm text-ink-soft">{value ?? ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {isCorrige && (
        <div className="rounded-lg border border-sage/30 bg-sage/5 px-4 py-2 print:rounded-none print:bg-transparent">
          <p className="text-xs font-semibold text-sage">
            Document réservé aux parents · Ne pas distribuer aux élèves
          </p>
        </div>
      )}

      {evaluation.consignes_generales && !isCorrige && (
        <p className="rounded-lg bg-paper-dark p-3 text-sm text-ink-soft print:rounded-none print:bg-transparent print:p-0 print:text-xs">
          📋 {evaluation.consignes_generales}
        </p>
      )}

      {evaluation.duree_estimee && !isCorrige && (
        <p className="text-xs text-ink-soft">⏱ Durée estimée : {evaluation.duree_estimee}</p>
      )}
    </div>
  );
}

export function EvaluationView({ evaluation, onBack }: Props) {
  const [activeTab, setActiveTab] = useState<'eval' | 'corrige'>('eval');
  const [downloading, setDownloading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const showAnswer = activeTab === 'corrige';

  async function handleDownloadPdf() {
    setDownloadingPdf(true);
    try {
      const res = await fetch('/api/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluation }),
      });
      if (!res.ok) throw new Error('Export échoué');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${evaluation.titre.replace(/[^a-zA-Z0-9À-ÿ ]/g, '').trim().slice(0, 50)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Erreur lors du téléchargement PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleDownloadWord() {
    setDownloading(true);
    try {
      const res = await fetch('/api/export/word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluation, showAnswer }),
      });
      if (!res.ok) throw new Error('Export échoué');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = showAnswer ? 'corrige.docx' : 'evaluation.docx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Erreur lors du téléchargement Word.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Action bar — hidden on print */}
      <div className="print:hidden sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-paper-dark hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </button>

          <div className="flex rounded-xl border border-line bg-paper-dark p-1">
            {(['eval', 'corrige'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                  activeTab === tab
                    ? 'bg-ink text-paper shadow-sm'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                {tab === 'eval' ? 'Évaluation' : 'Corrigé'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-paper-dark disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              {downloadingPdf ? '…' : 'PDF'}
            </button>
            <button
              onClick={handleDownloadWord}
              disabled={downloading}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-paper-dark disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />
              {downloading ? '…' : 'Word'}
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded-lg bg-brick px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brick-dark"
            >
              <Printer className="h-4 w-4" />
              Imprimer
            </button>
          </div>
        </div>
      </div>

      {/* ── SCREEN VIEW (tab-based) ── */}
      <div className="print:hidden mx-auto max-w-2xl px-4 py-8">
        <MatiereBadge label={evaluation.matiere} className="mb-4" />
        <EvalHeader evaluation={evaluation} isCorrige={showAnswer} />
        <div className="space-y-4">
          {evaluation.exercices.map((ex) => (
            <ExerciceRenderer key={ex.numero} exercice={ex} showAnswer={showAnswer} />
          ))}
        </div>
        <div className="mt-10 border-t border-line pt-4 text-center">
          <p className="text-xs text-ink-soft">Généré avec EvalVite</p>
        </div>
      </div>

      {/* ── PRINT VIEW: student pages, then corrigé on new page ── */}
      <div className="hidden print:block">
        {/* Student evaluation */}
        <div className="px-10 pt-8">
          <p className="mb-4 text-[9px] uppercase tracking-widest text-gray-400">
            {evaluation.matiere} · Généré avec EvalVite
          </p>
          <EvalHeader evaluation={evaluation} isCorrige={false} />
          <div className="space-y-6">
            {evaluation.exercices.map((ex) => (
              <ExerciceRenderer key={`pe-${ex.numero}`} exercice={ex} showAnswer={false} />
            ))}
          </div>
          <div className="mt-8 border-t border-line pt-3 text-center">
            <p className="text-[9px] text-gray-400">{evaluation.titre}</p>
          </div>
        </div>

        {/* Corrigé — forced onto a new page */}
        <div className="break-before-page px-10 pt-8">
          <p className="mb-4 text-[9px] uppercase tracking-widest text-gray-400">
            {evaluation.matiere} · CORRIGÉ · Généré avec EvalVite
          </p>
          <EvalHeader evaluation={evaluation} isCorrige={true} />
          <div className="space-y-6">
            {evaluation.exercices.map((ex) => (
              <ExerciceRenderer key={`pc-${ex.numero}`} exercice={ex} showAnswer={true} />
            ))}
          </div>
          <div className="mt-8 border-t border-line pt-3 text-center">
            <p className="text-[9px] text-gray-400">Corrigé · {evaluation.titre}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
