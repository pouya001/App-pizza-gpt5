import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

// Token endpoint for client-side direct-to-Blob uploads.
// BLOB_READ_WRITE_TOKEN must be set in Vercel project environment variables.
// Set it up at: Vercel Dashboard → Project → Storage → Connect Blob Store
export async function POST(req: NextRequest) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ available: false }, { status: 503 });
  }

  const body = (await req.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ['application/pdf'],
        maximumSizeInBytes: 20 * 1024 * 1024, // 20 MB
        tokenPayload: 'evalvite-upload',
      }),
      onUploadCompleted: async ({ blob }) => {
        console.log('[blob-upload] completed:', blob.url);
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
