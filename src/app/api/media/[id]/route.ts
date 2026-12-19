import { NextResponse } from 'next/server';
import { getMediaAsset } from '@/lib/db';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const asset = await getMediaAsset(id);
    if (!asset) {
      return new NextResponse('Not found', { status: 404 });
    }

    const bytes = new Uint8Array(asset.data);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': asset.mimeType,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        'CDN-Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Disposition': `inline; filename="${encodeURIComponent(asset.filename)}"`,
      },
    });
  } catch (error) {
    console.error('Media serve error:', error);
    return new NextResponse('Error loading image', { status: 500 });
  }
}
