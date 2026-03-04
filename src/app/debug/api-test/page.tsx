"use client";

import { useState } from 'react';

export default function APITestPage() {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const testAPIFootball = async () => {
    setLoading(true);
    setResult('');
    
    try {
      // Test 1: Status endpoint (doesn't count toward quota)
      const statusRes = await fetch('https://v3.football.api-sports.io/status', {
        headers: { 'x-apisports-key': '2db36d6ff6610e865d6afbfa15a71eaf' }
      });
      
      setResult(prev => prev + `✅ Status endpoint: ${statusRes.status}\n`);
      
      // Test 2: Leagues endpoint with correct season 2025
      const leaguesRes = await fetch(
        'https://v3.football.api-sports.io/leagues?country=England&season=2025&current=true',
        { headers: { 'x-apisports-key': '2db36d6ff6610e865d6afbfa15a71eaf' } }
      );
      
      const leaguesData = await leaguesRes.json();
      setResult(prev => prev + 
        `✅ Leagues: ${leaguesData.results} found\n` +
        `First league: ${leaguesData.response?.[0]?.league?.name || 'none'}\n`
      );
      
      // Test 3: Fixtures endpoint
      const fixturesRes = await fetch(
        'https://v3.football.api-sports.io/fixtures?league=39&season=2025&from=2026-03-01&to=2026-03-08',
        { headers: { 'x-apisports-key': '2db36d6ff6610e865d6afbfa15a71eaf' } }
      );
      
      const fixturesData = await fixturesRes.json();
      setResult(prev => prev + 
        `✅ Fixtures: ${fixturesData.results} found\n`
      );
      
    } catch (error: any) {
      setResult(prev => prev + `❌ Error: ${error.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">API-Football Diagnostic</h1>
      <p className="mb-4">API Key: 2db36d6ff6... (active)</p>
      <button 
        onClick={testAPIFootball}
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded mb-4"
      >
        {loading ? 'Testing...' : 'Test API Connection'}
      </button>
      <pre className="bg-gray-100 p-4 rounded whitespace-pre-wrap">
        {result || 'Click button to test'}
      </pre>
    </div>
  );
}
