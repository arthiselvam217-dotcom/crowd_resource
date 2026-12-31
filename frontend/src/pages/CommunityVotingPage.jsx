import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { rankingApi, voteApi, resourceApi } from '../services/api';
import { Vote, CheckCircle2, AlertCircle, HelpCircle, Filter, Info } from 'lucide-react';
import { UrgencyBadge, RankPositionBadge } from '../components/StatusBadge';
import { ExplanationModal } from '../components/ExplanationModal';

export function CommunityVotingPage() {
  const { user } = useAuth();

  const [requests, setRequests] = useState([]);
  const [votedIds, setVotedIds] = useState([]);
  const [resources, setResources] = useState([]);
  const [selectedUrgency, setSelectedUrgency] = useState('');
  const [selectedResource, setSelectedResource] = useState('');

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [explanationData, setExplanationData] = useState(null);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  const loadVotingData = useCallback(async () => {
    setLoading(true);
    try {
      const [rankRes, votesRes, resRes] = await Promise.all([
        rankingApi.getLeaderboard({ resource_id: selectedResource || undefined }),
        voteApi.getMyVotes(),
        resourceApi.getAll()
      ]);

      let list = rankRes.data.ranking || [];
      if (selectedUrgency) {
        list = list.filter((r) => r.urgency === selectedUrgency);
      }

      setRequests(list);
      setVotedIds(votesRes.data.votedRequestIds || []);
      setResources(resRes.data.resources || []);
    } catch (err) {
      console.error('Error loading voting data:', err);
      setFeedback({ type: 'error', message: 'Failed to load community voting feed.' });
    } finally {
      setLoading(false);
    }
  }, [selectedUrgency, selectedResource]);

  useEffect(() => {
    loadVotingData();
    const onRefresh = () => loadVotingData();
    window.addEventListener('cra:data-updated', onRefresh);
    return () => window.removeEventListener('cra:data-updated', onRefresh);
  }, [loadVotingData]);

  const handleCastVote = async (requestId) => {
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await voteApi.castVote(requestId);
      setFeedback({ type: 'success', message: res.data.message || 'Vote successfully cast.' });
      await loadVotingData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Could not record vote.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdrawVote = async (requestId) => {
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await voteApi.removeVote(requestId);
      setFeedback({ type: 'success', message: 'Vote withdrawn.' });
      await loadVotingData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Could not withdraw vote.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenExplanation = async (reqId) => {
    try {
      const res = await rankingApi.getExplanation(reqId);
      setExplanationData(res.data.explanation);
      setIsExplanationOpen(true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || 'Could not load explanation.' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E2DDD4] rounded-md p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Community Prioritization
          </p>
          <h1 className="text-2xl font-bold text-[#1E2421] mt-1">
            Community Voting Queue
          </h1>
          <p className="text-sm text-[#4A534E] mt-1 max-w-2xl">
            Review peer requests and endorse urgent community needs. Votes account for 30% of the ranking score.
          </p>
        </div>

        <div className="px-4 py-3 rounded border border-[#E2DDD4] bg-[#FAF8F5] text-xs text-[#4A534E] space-y-1 shrink-0">
          <div className="font-bold text-[#1E2421] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#1B4332]" />
            Voting Policy
          </div>
          <div>• One vote per request per member</div>
          <div>• Self-voting is disabled on your own requests</div>
          <div>• Rankings recalculate immediately on vote changes</div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          role="status"
          className={`px-4 py-3 rounded border flex items-center justify-between text-sm ${
            feedback.type === 'error'
              ? 'bg-[#FDF2F2] border-[#E5B4B4] text-[#991B1B]'
              : 'bg-[#EBF3EE] border-[#B9D3C4] text-[#1B4332]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', message: '' })}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-white border border-[#E2DDD4]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#4A534E]">
          <Filter className="w-4 h-4 text-[#1B4332]" />
          <span>Filter Eligible Requests</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter voting list by urgency"
            value={selectedUrgency}
            onChange={(e) => setSelectedUrgency(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
          >
            <option value="">All Urgencies</option>
            <option value="critical">Critical Urgency</option>
            <option value="high">High Urgency</option>
            <option value="medium">Medium Urgency</option>
            <option value="low">Low Urgency</option>
          </select>

          <select
            aria-label="Filter voting list by resource"
            value={selectedResource}
            onChange={(e) => setSelectedResource(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
          >
            <option value="">All Resource Pools</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Voting List */}
      {loading && requests.length === 0 ? (
        <div className="p-10 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#6D7671]">
          Loading eligible requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="p-12 text-center rounded-md bg-white border border-[#E2DDD4] text-[#4A534E]">
          <Vote className="w-10 h-10 text-[#CEC7BA] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#1E2421]">No Eligible Requests Found</h2>
          <p className="text-xs text-[#6D7671] mt-1">Adjust your filters or check back when new requests are submitted.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requests.map((req) => {
            const isOwnRequest = req.user_id === user?.id;
            const hasVoted = votedIds.includes(req.id);

            return (
              <div
                key={req.id}
                className={`p-5 rounded-md border bg-white flex flex-col justify-between ${
                  hasVoted ? 'border-[#1B4332]' : 'border-[#E2DDD4]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <RankPositionBadge position={req.ranking_position} />
                      <div>
                        <h3 className="font-bold text-[#1E2421] text-base">
                          {req.resource_name}
                        </h3>
                        <p className="text-xs text-[#6D7671]">
                          Requested by <span className="font-medium text-[#1E2421]">{req.user_name || 'User'}</span> •{' '}
                          <span className="font-mono">{req.requested_quantity}</span> unit(s)
                        </p>
                      </div>
                    </div>
                    <UrgencyBadge urgency={req.urgency} />
                  </div>

                  <div className="p-3.5 rounded bg-[#FAF8F5] border border-[#E2DDD4] text-xs text-[#4A534E] space-y-1">
                    <div>
                      <strong className="text-[#1E2421]">Justification:</strong> {req.reason}
                    </div>
                    {req.description && (
                      <p className="text-[#6D7671] leading-relaxed">{req.description}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#E2DDD4] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="px-2 py-1 rounded bg-[#F3F0EA] border border-[#E2DDD4] font-semibold text-[#1E2421]">
                      {req.votes_count || 0} votes
                    </span>
                    <span className="font-bold text-[#C2591B]">
                      Score: {req.priority_score ? Number(req.priority_score).toFixed(1) : '0.0'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenExplanation(req.id)}
                      className="p-1.5 rounded border border-[#DCD7CC] text-[#4A534E] hover:text-[#1E2421] hover:bg-[#F3F0EA] transition-colors"
                      title="Why this rank?"
                      aria-label={`Inspect ranking explanation for request ${req.id}`}
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>

                    {isOwnRequest ? (
                      <span
                        className="px-3 py-1.5 rounded bg-[#F3F0EA] border border-[#DCD7CC] text-[#6D7671] text-xs font-medium"
                        title="You cannot vote for your own request."
                      >
                        You cannot vote for your own request.
                      </span>
                    ) : hasVoted ? (
                      <button
                        type="button"
                        onClick={() => handleWithdrawVote(req.id)}
                        disabled={actionLoading}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] text-xs font-semibold transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Voted (Withdraw)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCastVote(req.id)}
                        disabled={actionLoading}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-[#1B4332] bg-[#EBF3EE] hover:bg-[#1B4332] text-[#1B4332] hover:text-[#FAF8F5] text-xs font-semibold transition-colors"
                      >
                        <Vote className="w-3.5 h-3.5" />
                        Upvote Request
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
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
