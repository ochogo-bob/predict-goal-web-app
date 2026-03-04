// app/api/espn/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const path = params.path.join('/');
  const searchParams = request.nextUrl.searchParams.toString();
  // Corrected the base URL to include the /sports/football path for the ESPN API.
  const url = `https://sports.core.api.espn.com/v3/sports/football/${path}${searchParams ? '?' + searchParams : ''}`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
        const errorText = await response.text();
        console.error(`ESPN API Error: Status ${response.status}`, errorText);
        return NextResponse.json({ error: 'ESPN API error', details: errorText }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('ESPN Proxy Error:', error);
    return NextResponse.json({ error: 'ESPN API proxy failed', details: error.message }, { status: 500 });
  }
}
