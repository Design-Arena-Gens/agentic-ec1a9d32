import { getAllAudioUrls } from 'google-tts-api';

function parseBoolean(value: string | null | undefined, defaultValue: boolean = false): boolean {
  if (value == null) return defaultValue;
  return value === '1' || value.toLowerCase() === 'true';
}

async function synthesize(text: string, lang: string, slow: boolean) {
  const parts = await getAllAudioUrls(text, { lang, slow });
  const arrayBuffers = await Promise.all(
    parts.map((p: { url: string }) => fetch(p.url).then((r) => {
      if (!r.ok) throw new Error(`Upstream TTS fetch failed: ${r.status}`);
      return r.arrayBuffer();
    }))
  );
  const total = arrayBuffers.reduce((acc, x) => acc + x.byteLength, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const ab of arrayBuffers) {
    const chunk = new Uint8Array(ab);
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const text = searchParams.get('text') ?? '';
  const lang = searchParams.get('lang') ?? 'en';
  const slow = parseBoolean(searchParams.get('slow'), false);
  const download = parseBoolean(searchParams.get('download'), false);

  if (!text || text.trim().length === 0) {
    return new Response(JSON.stringify({ error: 'Missing text' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const merged = await synthesize(text, lang, slow);
    const headers: Record<string, string> = {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
    };
    if (download) {
      const safeBase = text.slice(0, 32).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'speech';
      headers['Content-Disposition'] = `attachment; filename="${safeBase}-${lang}.mp3"`;
    }
    return new Response(merged, { headers });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || 'Synthesis failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

export async function POST(request: Request) {
  let payload: { text?: string; lang?: string; slow?: boolean; download?: boolean } = {};
  try {
    payload = await request.json();
  } catch {}
  const text = payload.text ?? '';
  const lang = payload.lang ?? 'en';
  const slow = !!payload.slow;
  const download = !!payload.download;

  if (!text || text.trim().length === 0) {
    return new Response(JSON.stringify({ error: 'Missing text' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const merged = await synthesize(text, lang, slow);
    const headers: Record<string, string> = {
      'Content-Type': 'audio/mpeg',
    };
    if (download) {
      const safeBase = text.slice(0, 32).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'speech';
      headers['Content-Disposition'] = `attachment; filename="${safeBase}-${lang}.mp3"`;
    }
    return new Response(merged, { headers });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || 'Synthesis failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
