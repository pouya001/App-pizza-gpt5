import { NextRequest, NextResponse } from 'next/server';
import { anthropic, CLAUDE_MODEL, MAX_TOKENS } from '@/lib/anthropic/client';
import { SYSTEM_PROMPT, EVALUATION_TOOL, buildUserMessage } from '@/lib/anthropic/prompts';
import type { Evaluation } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 120;

interface FilePayload {
  name: string;
  mimeType: string;
  data: string;      // base64 (vide si blobUrl fourni)
  blobUrl?: string;  // URL Vercel Blob pour gros PDF
}

interface GenerateRequest {
  files: FilePayload[];
  niveau: string;
  hint?: string;
}

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
const VALID_IMAGE_TYPES: ImageMediaType[] = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

type ContentBlock =
  | { type: 'document'; source: { type: 'base64'; media_type: 'application/pdf'; data: string } }
  | { type: 'document'; source: { type: 'url'; url: string } }
  | { type: 'image'; source: { type: 'base64'; media_type: ImageMediaType; data: string } };

function buildContentBlocks(files: FilePayload[]): ContentBlock[] {
  return files.map((f): ContentBlock => {
    if (f.mimeType === 'application/pdf') {
      if (f.blobUrl) {
        return { type: 'document', source: { type: 'url', url: f.blobUrl } };
      }
      return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.data } };
    }
    const mediaType: ImageMediaType = VALID_IMAGE_TYPES.includes(f.mimeType as ImageMediaType)
      ? (f.mimeType as ImageMediaType)
      : 'image/jpeg';
    return { type: 'image', source: { type: 'base64', media_type: mediaType, data: f.data } };
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateRequest;
    const { files, niveau, hint } = body;

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'Aucun document fourni.' }, { status: 400 });
    }
    if (files.length > 12) {
      return NextResponse.json({ error: 'Maximum 12 documents par génération.' }, { status: 400 });
    }
    if (!niveau) {
      return NextResponse.json({ error: 'Le niveau scolaire est requis.' }, { status: 400 });
    }

    const contentBlocks = buildContentBlocks(files);
    const userText = buildUserMessage(niveau, hint);

    let evaluation: Evaluation | null = null;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const message = await (anthropic.messages.create as any)({
          model: CLAUDE_MODEL,
          max_tokens: MAX_TOKENS,
          tools: [EVALUATION_TOOL],
          tool_choice: { type: 'tool', name: 'generer_evaluation' },
          system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content: [...contentBlocks, { type: 'text', text: userText }] }],
        });

        if (message.stop_reason === 'max_tokens') {
          throw new Error('Réponse IA tronquée. Réessayez ou réduisez le nombre de documents.');
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const toolBlock = (message.content as any[]).find((b: any) => b.type === 'tool_use' && b.name === 'generer_evaluation');
        if (!toolBlock) {
          throw new Error("L'IA n'a pas retourné de résultat structuré. Réessayez.");
        }

        evaluation = toolBlock.input as Evaluation;
        break;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt === 0) await new Promise((r) => setTimeout(r, 1500));
      }
    }

    if (!evaluation) {
      console.error('[generate] error:', lastError?.message);
      return NextResponse.json(
        { error: lastError?.message ?? 'Erreur lors de la génération. Veuillez réessayer.' },
        { status: 500 },
      );
    }

    return NextResponse.json({ evaluation });
  } catch (err) {
    console.error('[generate] unexpected:', err);
    return NextResponse.json({ error: 'Erreur inattendue.' }, { status: 500 });
  }
}
