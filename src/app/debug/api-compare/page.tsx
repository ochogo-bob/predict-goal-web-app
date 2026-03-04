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

    const tests = {
      'ESPN': () => footballService.getESPNMatches(from, to),
      'API-Football': () => footballService.getAPIFootballMatches(
        ['39', '140', '135', '78', '61'], from, to
      ),
      'football-data.org': () => footballService.getFootballDataMatches(from, to)
    };
    
    const resultsData: Record<string, any> = {};
    
    for (const [name, promiseFn] of Object.entries(tests)) {
      try {
        const start = Date.now();
        const data = await promiseFn();
        resultsData[name] = {
          success: true,
          count: data.length,
          time: Date.now() - start,
          sample: data.slice(0, 2)
        };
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
        className="bg-blue-600 text-white px-4 py-2 rounded mb-6"
      >
        {loading ? 'Testing...' : 'Test All APIs'}
      </button>
      
      <div className="grid gap-4">
        {Object.entries(results).map(([name, result]) => (
          <div key={name} className="border rounded p-4">
            <h2 className="font-bold text-lg mb-2">{name}</h2>
            {result.success ? (
              <>
                <p className="text-green-600">✅ Success</p>
                <p>Matches found: {result.count}</p>
                <p>Response time: {result.time}ms</p>
                <details>
                  <summary className="cursor-pointer text-blue-600">View sample</summary>
                  <pre className="bg-gray-100 p-2 mt-2 rounded text-xs overflow-auto">
                    {JSON.stringify(result.sample, null, 2)}
                  </pre>
                </details>
              </>
            ) : (
              <p className="text-red-600">❌ Failed: {result.error}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
