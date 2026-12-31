import React, { useState, useEffect, useCallback } from 'react';
import { rankingApi, resourceApi } from '../services/api';
import { HelpCircle, RefreshCw, Filter, ListOrdered } from 'lucide-react';
import { UrgencyBadge, RequestStatusBadge, RankPositionBadge } from '../components/StatusBadge';
import { ExplanationModal } from '../components/ExplanationModal';

export function RankingPage() {
  const [rankings, setRankings] = useState([]);
  const [resources, setResources] = useState([]);
  const [selectedResource, setSelectedResource] = useState('');
  const [loading, setLoading] = useState(true);

  const [explanationData, setExplanationData] = useState(null);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  const loadRankings = useCallback(async () => {
    setLoading(true);
    try {
      const [rankRes, resRes] = await Promise.all([
        rankingApi.getLeaderboard({ resource_id: selectedResource || undefined }),
        resourceApi.getAll()
      ]);
      setRankings(rankRes.data.ranking || []);
      setResources(resRes.data.resources || []);
    } catch (err) {
      console.error('Failed to load rankings:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedResource]);

  useEffect(() => {
    loadRankings();
    const onRefresh = () => loadRankings();
    window.addEventListener('cra:data-updated', onRefresh);
    return () => window.removeEventListener('cra:data-updated', onRefresh);
  }, [loadRankings]);

  const handleOpenExplanation = async (reqId) => {
    try {
      const res = await rankingApi.getExplanation(reqId);
      setExplanationData(res.data.explanation);
      setIsExplanationOpen(true);
    } catch (err) {
      console.error('Failed to get explanation:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E2DDD4] rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Explainable Priority Queue
          </p>
          <h1 className="text-2xl font-bold text-[#1E2421] mt-1">
            Allocation Ranking Leaderboard
          </h1>
          <p className="text-sm text-[#4A534E] mt-1 max-w-2xl">
            Every pending request is scored transparently using Urgency (50%), Community Support (30%), and Inventory Availability (20%).
          </p>
        </div>

        <button
          type="button"
          onClick={loadRankings}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded border border-[#DCD7CC] bg-[#FAF8F5] hover:bg-[#F3F0EA] text-[#1E2421] text-xs font-semibold transition-colors shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Recalculate & Refresh
        </button>
      </div>

      {/* Scoring Methodology Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-md bg-white border border-[#E2DDD4] border-l-4 border-l-[#C2591B]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#9A3D0A]">
            <span>1. Urgency Severity</span>
            <span className="font-mono">50% (Max 50 pts)</span>
          </div>
          <p className="text-xs text-[#4A534E] mt-1.5">
            Critical (+50.0), High (+37.5), Medium (+25.0), Low (+12.5).
          </p>
        </div>

        <div className="p-4 rounded-md bg-white border border-[#E2DDD4] border-l-4 border-l-[#2D6A4F]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1B4332]">
            <span>2. Community Votes</span>
            <span className="font-mono">30% (Max 30 pts)</span>
          </div>
          <p className="text-xs text-[#4A534E] mt-1.5">
            Normalized against the highest peer vote count in the active queue.
          </p>
        </div>

        <div className="p-4 rounded-md bg-white border border-[#E2DDD4] border-l-4 border-l-[#1B4332]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1B4332]">
            <span>3. Stock Availability</span>
            <span className="font-mono">20% (Max 20 pts)</span>
          </div>
          <p className="text-xs text-[#4A534E] mt-1.5">
            Sufficient (+20.0), Limited margin (+10–20), Insufficient or Out of Stock (0.0).
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-md bg-white border border-[#E2DDD4]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#4A534E]">
          <Filter className="w-4 h-4 text-[#1B4332]" />
          <span>Filter Ranking by Resource Pool</span>
        </div>
        <select
          aria-label="Filter ranking by resource pool"
          value={selectedResource}
          onChange={(e) => setSelectedResource(e.target.value)}
          className="px-3 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
        >
          <option value="">All Resource Types (Global Queue)</option>
          {resources.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.available_quantity} available)
            </option>
          ))}
        </select>
      </div>

      {/* Ranking Table */}
      {loading && rankings.length === 0 ? (
        <div className="p-10 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#6D7671]">
          Calculating rankings...
        </div>
      ) : rankings.length === 0 ? (
        <div className="p-12 text-center rounded-md bg-white border border-[#E2DDD4] text-[#4A534E]">
          <ListOrdered className="w-10 h-10 text-[#CEC7BA] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#1E2421]">No Pending Requests in Queue</h2>
          <p className="text-xs text-[#6D7671] mt-1">
            Submit a resource request to view its live priority score and factor breakdown.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[#E2DDD4] bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#4A534E]">
                <th className="py-3.5 px-4">Rank</th>
                <th className="py-3.5 px-4">Request & Requester</th>
                <th className="py-3.5 px-4">Resource</th>
                <th className="py-3.5 px-4">Qty</th>
                <th className="py-3.5 px-4">Urgency</th>
                <th className="py-3.5 px-4">Votes</th>
                <th className="py-3.5 px-4">Priority Score & Factor Mix</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Explainability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
              {rankings.map((req) => {
                const uPts = req.breakdown?.urgency?.points ?? 0;
                const cPts = req.breakdown?.community?.points ?? 0;
                const aPts = req.breakdown?.availability?.points ?? 0;

                return (
                  <tr key={req.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3.5 px-4">
                      <RankPositionBadge position={req.ranking_position} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#1E2421]">{req.reason}</div>
                      <div className="text-xs text-[#6D7671] mt-0.5">
                        Requested by <span className="font-medium text-[#1E2421]">{req.user_name || 'User'}</span> •{' '}
                        <span className="font-mono">#{req.id}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#1E2421]">{req.resource_name}</div>
                      <div className="text-[11px] text-[#6D7671] font-mono">
                        {req.available_quantity} in stock
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#1E2421]">
                      {req.requested_quantity}
                    </td>
                    <td className="py-3.5 px-4">
                      <UrgencyBadge urgency={req.urgency} />
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#1E2421]">
                      {req.votes_count || 0}
                    </td>
                    <td className="py-3.5 px-4 min-w-[165px]">
                      <div className="flex items-baseline gap-1 mb-1">
                        <span className="font-mono font-bold text-[#C2591B] text-base">
                          {req.priority_score ? Number(req.priority_score).toFixed(1) : '0.0'}
                        </span>
                        <span className="text-[11px] text-[#6D7671] font-mono">/ 100</span>
                      </div>
                      {/* Proportional 3-factor stacked bar */}
                      <div
                        className="w-full h-1.5 bg-[#EFECE5] rounded-sm overflow-hidden flex"
                        title={`Urgency +${uPts.toFixed(1)} | Votes +${cPts.toFixed(1)} | Availability +${aPts.toFixed(1)}`}
                      >
                        <div className="bg-[#C2591B] h-full" style={{ width: `${uPts}%` }} />
                        <div className="bg-[#2D6A4F] h-full" style={{ width: `${cPts}%` }} />
                        <div className="bg-[#1B4332] h-full" style={{ width: `${aPts}%` }} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <RequestStatusBadge status={req.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenExplanation(req.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#DCD7CC] bg-[#FAF8F5] hover:bg-[#1B4332] text-[#1E2421] hover:text-[#FAF8F5] text-xs font-semibold transition-colors"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        Why this rank?
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ExplanationModal
        isOpen={isExplanationOpen}
        onClose={() => setIsExplanationOpen(false)}
        explanationData={explanationData}
      />
    </div>
  );
}
