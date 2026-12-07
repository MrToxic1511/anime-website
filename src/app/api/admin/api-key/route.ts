import { NextRequest, NextResponse } from 'next/server';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
let storedApiKey = process.env.NVIDIA_API_KEY || process.env.OPENAI_API_KEY || '';

export async function POST(request: NextRequest) {
  try {
    const { password, apiKey } = await request.json();
    if (password !== ADMIN_PASSWORD) return NextResponse.json({ error: 'Invalid admin password' }, { status: 401 });
    if (!apiKey || (!apiKey.startsWith('sk-') && !apiKey.startsWith('nvapi-'))) {
      return NextResponse.json({ error: 'Invalid API key format. Use OpenAI (sk-...) or NVIDIA (nvapi-...) key' }, { status: 400 });
    }
    storedApiKey = apiKey;
    return NextResponse.json({ success: true, message: 'API key saved successfully' });
  } catch { return NextResponse.json({ error: 'Failed to save API key' }, { status: 500 }); }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const password = searchParams.get('password');
  if (password !== ADMIN_PASSWORD) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ hasKey: !!storedApiKey, keyPrefix: storedApiKey ? storedApiKey.substring(0, 7) + '...' : null });
}