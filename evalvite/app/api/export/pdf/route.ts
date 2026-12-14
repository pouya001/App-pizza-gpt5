import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { EvaluationPDF } from '@/lib/pdf/EvaluationPDF';
import type { Evaluation } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { evaluation } = (await req.json()) as { evaluation: Evaluation };
    if (!evaluation) return NextResponse.json({ error: 'evaluation manquante' }, { status: 400 });

    const buffer = await renderToBuffer(EvaluationPDF({ evaluation }));

    const filename = `${evaluation.titre.replace(/[^a-zA-Z0-9À-ÿ ]/g, '').trim().slice(0, 50)}.pdf`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      },
    });
  } catch (err) {
    console.error('[pdf/export]', err);
    return NextResponse.json({ error: 'Erreur lors de la génération du PDF.' }, { status: 500 });
  }
}
