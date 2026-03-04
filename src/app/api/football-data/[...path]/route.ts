// app/api/football-data/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path.join('/');
  const searchParams = request.nextUrl.searchParams.toString();
  const url = `https://api.football-data.org/v4/${path}${searchParams ? '?' + searchParams : ''}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'X-Auth-Token': process.env.FOOTBALL_DATA_KEY || '7981c134ccbc47dbba574116ee81c1b6'
      }
    });
     if (!response.ok) {
        const errorText = await response.text();
        console.error(`football-data.org API Error: Status ${response.status}`, errorText);
        return NextResponse.json({ error: 'football-data.org API error', details: errorText }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('football-data.org Proxy Error:', error);
    return NextResponse.json({ error: 'football-data.org proxy failed', details: error.message }, { status: 500 });
  }
}
