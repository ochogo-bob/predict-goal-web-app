// src/app/api/thesportsdb/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';

const API_KEY = '123';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path.join('/');
  const searchParams = request.nextUrl.searchParams.toString();
  const url = `https://www.thesportsdb.com/api/v1/json/${API_KEY}/${path}?${searchParams}`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
        const errorText = await response.text();
        console.error(`TheSportsDB API Error: Status ${response.status}`, errorText);
        return NextResponse.json({ error: 'TheSportsDB API error', details: errorText }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('TheSportsDB Proxy Error:', error);
    return NextResponse.json({ error: 'TheSportsDB proxy failed', details: error.message }, { status: 500 });
  }
}
