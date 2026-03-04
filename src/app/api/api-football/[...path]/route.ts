// app/api/api-football/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path.join('/');
  const searchParams = request.nextUrl.searchParams.toString();
  const url = `https://v3.football.api-sports.io/${path}`;
  
  const modifiedSearchParams = new URLSearchParams(searchParams);

  if (path.includes('fixtures') && !modifiedSearchParams.has('season')) {
    modifiedSearchParams.set('season', '2025');
  }

  const finalUrl = `${url}?${modifiedSearchParams.toString()}`;
  
  try {
    const response = await fetch(finalUrl, {
      headers: {
        'x-apisports-key': process.env.API_FOOTBALL_KEY || '2db36d6ff6610e865d6afbfa15a71eaf'
      }
    });
    if (!response.ok) {
        const errorText = await response.text();
        console.error(`API-Football Error: Status ${response.status}`, errorText);
        return NextResponse.json({ error: 'API-Football API error', details: errorText }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('API-Football Proxy Error:', error);
    return NextResponse.json({ error: 'API-Football proxy failed', details: error.message }, { status: 500 });
  }
}
