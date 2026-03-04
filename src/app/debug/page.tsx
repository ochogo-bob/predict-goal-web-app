"use client";

import { useState } from 'react';

export default function DebugPage() {
  const [results, setResults] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const testAPIFootball = async () => {
    setLoading(true);
    const start = Date.now();
    
    try {
      console.log('🔵 TESTING API-FOOTBALL');
      console.log('Key exists:', !!process.env.NEXT_PUBLIC_FOOTBALL_API_KEY);
      console.log('Key prefix:', process.env.NEXT_PUBLIC_FOOTBALL_API_KEY?.substring(0, 5));
      
      const response = await fetch(
        'https://v3.football.api-sports.io/leagues?country=England&season=2025',
        {
          headers: {
            'x-apisports-key': process.env.NEXT_PUBLIC_FOOTBALL_API_KEY || ''
          }
        }
      );
      
      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers));
      
      const text = await response.text();
      console.log('Raw response:', text.substring(0, 200));
      
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error('Failed to parse JSON:', e);
        setResults({
          api: 'API-Football',
          status: response.status,
          error: 'Invalid JSON response',
          raw: text.substring(0, 100)
        });
        setLoading(false);
        return;
      }
      
      setResults({
        api: 'API-Football',
        status: response.status,
        time: Date.now() - start,
        results: data.results,
        errors: data.errors,
        sample: data.response?.[0]?.league?.name
      });
      
    } catch (error: any) {
      console.error('Fetch error:', error);
      setResults({
        api: 'API-Football',
        error: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const testFootballData = async () => {
    setLoading(true);
    
    try {
      console.log('🔴 TESTING FOOTBALL-DATA.ORG');
      console.log('Key exists:', !!process.env.NEXT_PUBLIC_FOOTBALL_DATA_KEY);
      
      const response = await fetch(
        'https://api.football-data.org/v4/competitions/PL/matches',
        {
          headers: {
            'X-Auth-Token': process.env.NEXT_PUBLIC_FOOTBALL_DATA_KEY || ''
          }
        }
      );
      
      const data = await response.json();
      
      setResults({
        api: 'Football-Data.org',
        status: response.status,
        matches: data.matches?.length,
        error: data.error
      });
      
    } catch (error: any) {
      setResults({
        api: 'Football-Data.org',
        error: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const testESPN = async () => {
    setLoading(true);
    
    try {
      console.log('🟢 TESTING ESPN');
      
      const response = await fetch(
        'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard'
      );
      
      const data = await response.json();
      
      setResults({
        api: 'ESPN',
        status: response.status,
        events: data.events?.length
      });
      
    } catch (error: any) {
      setResults({
        api: 'ESPN',
        error: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">🔧 API Diagnostic Tool</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Button onClick={testAPIFootball} disabled={loading}>
          Test API-Football
        </Button>
        <Button onClick={testFootballData} disabled={loading} variant="destructive">
          Test Football-Data.org
        </Button>
        <Button onClick={testESPN} disabled={loading} variant="secondary">
          Test ESPN
        </Button>
      </div>
      
      {loading && (
        <div className="flex justify-center items-center h-32">
            <p>Loading...</p>
        </div>
      )}

      {results.api && !loading && (
        <div className="bg-muted/50 p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-4">Results for {results.api}</h2>
          <pre className="bg-background text-foreground p-4 rounded-md overflow-auto text-sm">
            {JSON.stringify(results, null, 2)}
          </pre>
        </div>
      )}
      
      <div className="mt-8 p-4 bg-accent/10 rounded-lg border border-accent/20">
        <p className="font-bold text-accent-foreground">Check your browser console (F12) for detailed logs</p>
      </div>
    </div>
  );
}
