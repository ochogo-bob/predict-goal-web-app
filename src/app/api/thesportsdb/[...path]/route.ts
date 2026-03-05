// src/app/api/thesportsdb/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';

const V1_API_KEY = '123';
const V2_API_KEY = process.env.THESPORTSDB_V2_KEY || '123'; 

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path.join('/');
  const searchParams = request.nextUrl.searchParams.toString();

  let url: string;
  let options: RequestInit = {};

  // Check if it's a v2 API request
  if (path.startsWith('v2/')) {
    const v2Path = path.replace('v2/json/', '');
    url = `https://www.thesportsdb.com/api/v2/json/${V2_API_KEY}/${v2Path}?${searchParams}`;
    options.headers = { 'X-API-KEY': V2_API_KEY };
  } else {
    // Fallback to v1
    url = `https://www.thesportsdb.com/api/v1/json/${V1_API_KEY}/${path}?${searchParams}`;
  }
  
  try {
    const response = await fetch(url, options);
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
