"use client";

import { useState } from 'react';
import { footballService } from '@/lib/football-service';

export default function APIComparePage() {
  const [results, setResults] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);

  const testAllAPIs = async () => {
    setLoading(true);
    setResults({});
    
    const today = new Date();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const from = today.toISOString().split('T')[0];
    const to = nextWeek.toISOString().split('T')[0];

    const tests: Record<string, () => Promise<any>> = {
      'ESPN': () => footballService.getESPNMatches(from, to),
      'API-Football': () => footballService.getAPIFootballMatches(
        ['39', '140', '135', '78', '61'], from, to
      ),
      'football-data.org': () => footballService.getFootballDataMatches(from, to),
      'TheSportsDB': async () => {
          const liveMatches = await footballService.getLiveMatches(); // v2 livescore
          const todaysEvents = await footballService.fetchFromAPI(`eventsday.php?d=${from}&s=Soccer`, 'thesportsdb'); // v1 today
          const teamSearch = await footballService.fetchFromAPI('searchteams.php?t=Arsenal', 'thesportsdb'); // v1 search

          const allData = {
              live: liveMatches || [],
              today: todaysEvents?.events || [],
              team: teamSearch?.teams?.[0] || {}
          };
          
          return {
              liveCount: liveMatches?.length || 0,
              todayCount: todaysEvents?.events?.length || 0,
              hasBadge: !!teamSearch?.teams?.[0]?.strTeamBadge,
              data: allData
          };
      }
    };
    
    const resultsData: Record<string, any> = {};
    
    for (const [name, promiseFn] of Object.entries(tests)) {
      try {
        const start = Date.now();
        const data = await promiseFn();
        
        let result: any = {
          success: true,
          time: Date.now() - start
        };

        if (name === 'TheSportsDB') {
            result.count = data.liveCount + data.todayCount;
            result.sample = data.data;
            result.liveCount = data.liveCount;
            result.todayCount = data.todayCount;
            result.hasBadge = data.hasBadge;
        } else {
            result.count = data.length;
            result.sample = data.slice(0, 2);
        }
        resultsData[name] = result;
      } catch (error: any) {
        resultsData[name] = {
          success: false,
          error: error.message
        };
      }
    }
    
    setResults(resultsData);
    setLoading(false);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">🔧 API Comparison Tool</h1>
      
      <button
        onClick={testAllAPIs}
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded mb-6 disabled:bg-blue-400"
      >
        {loading ? 'Testing...' : 'Test All APIs'}
      </button>
      
      <div className="grid gap-4">
        {Object.entries(results).map(([name, result]) => (
          <div key={name} className="border rounded p-4 bg-card">
            <h2 className="font-bold text-lg mb-2">{name}</h2>
            {result.success ? (
              <>
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-green-400">✅ Success</p>
                        <p>Matches found: {result.count}</p>
                        <p>Response time: {result.time}ms</p>
                    </div>
                    {name === 'TheSportsDB' && (
                        <div className="text-sm text-right bg-secondary p-2 rounded-md">
                            <p>Live matches: <span className="font-bold">{result.liveCount}</span></p>
                            <p>Today's fixtures: <span className="font-bold">{result.todayCount}</span></p>
                            <p>Badge retrieval: {result.hasBadge ? '✅ Found' : '❌ Not Found'}</p>
                        </div>
                    )}
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-accent">View sample</summary>
                  <pre className="bg-secondary/50 p-2 mt-2 rounded text-xs overflow-auto">
                    {JSON.stringify(result.sample, null, 2)}
                  </pre>
                </details>
              </>
            ) : (
              <p className="text-red-400">❌ Failed: {result.error}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
