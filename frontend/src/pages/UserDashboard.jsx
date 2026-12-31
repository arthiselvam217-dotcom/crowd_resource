import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { resourceApi, requestApi, voteApi, rankingApi } from '../services/api';
import {
  Boxes,
  Plus,
  Vote,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Inbox,
  Send
} from 'lucide-react';
import { UrgencyBadge, RequestStatusBadge, InventoryBadge, RankPositionBadge } from '../components/StatusBadge';
import { StatCard } from '../components/StatCard';
import { ExplanationModal } from '../components/ExplanationModal';
import { RequestModal } from '../components/RequestModal';

export function UserDashboard() {
  const { user } = useAuth();

  const [resources, setResources] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [votingFeed, setVotingFeed] = useState([]);
  const [myVotedIds, setMyVotedIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [explanationData, setExplanationData] = useState(null);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [selectedResourceId, setSelectedResourceId] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [resData, myReqData, rankData, votesData] = await Promise.all([
        resourceApi.getAll(),
        requestApi.getMyRequests(),
        rankingApi.getLeaderboard(),
        voteApi.getMyVotes()
      ]);

      setResources(resData.data.resources || []);
      setMyRequests(myReqData.data.requests || []);
      setVotingFeed(rankData.data.ranking || []);
      setMyVotedIds(votesData.data.votedRequestIds || []);
    } catch (err) {
      console.error('Dashboard load error:', err);
      setFeedback({ type: 'error', message: 'Failed to load dashboard data. Please try refreshing.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    const onRefresh = () => loadDashboardData();
    window.addEventListener('cra:data-updated', onRefresh);
    return () => window.removeEventListener('cra:data-updated', onRefresh);
  }, [loadDashboardData]);

  const handleOpenRequest = (resourceId = null) => {
    setSelectedResourceId(resourceId);
    setIsRequestModalOpen(true);
  };

  const handleViewExplanation = async (reqId) => {
    try {
      const res = await rankingApi.getExplanation(reqId);
      setExplanationData(res.data.explanation);
      setIsExplanationOpen(true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || 'Could not load ranking explanation.' });
    }
  };

  const handleVote = async (requestId) => {
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await voteApi.castVote(requestId);
      setFeedback({ type: 'success', message: res.data.message || 'Vote recorded.' });
      await loadDashboardData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to cast vote.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnvote = async (requestId) => {
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await voteApi.removeVote(requestId);
      setFeedback({ type: 'success', message: 'Vote withdrawn.' });
      await loadDashboardData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to withdraw vote.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const pendingRequestsCount = myRequests.filter((r) => r.status === 'pending').length;
  const allocatedRequestsCount = myRequests.filter((r) => r.status === 'allocated').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="bg-white border border-[#E2DDD4] rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Community Member Workspace
          </p>
          <h1 className="text-2xl font-bold text-[#1E2421] mt-1">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-[#4A534E] mt-1 max-w-2xl">
            Submit resource requests, track how your priority score is computed, and vote on peer needs to guide fair dispatch.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenRequest()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-semibold bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Request a Resource
        </button>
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

      {/* Key Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="My Active Requests"
          value={pendingRequestsCount}
          subtitle="Ranked in pending queue"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Allocated Fulfillments"
          value={allocatedRequestsCount}
          subtitle="Completed dispatches"
          icon={CheckCircle2}
          accent="forest"
        />
        <StatCard
          title="Community Votes Cast"
          value={myVotedIds.length}
          subtitle="Active peer endorsements"
          icon={Vote}
        />
        <StatCard
          title="Available Resources"
          value={resources.length}
          subtitle="Categories in pool"
          icon={Boxes}
        />
      </div>

      {/* SECTION 1: My Resource Requests */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-[#1E2421] flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#1B4332]" />
            My Submitted Requests
          </h2>
          <p className="text-xs text-[#4A534E]">
            Live queue positions, priority scores, and transparent scoring explanations for your demands.
          </p>
        </div>

        {loading && myRequests.length === 0 ? (
          <div className="p-8 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#6D7671]">
            Loading your requests...
          </div>
        ) : myRequests.length === 0 ? (
          <div className="p-8 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#4A534E]">
            You have not submitted any resource requests yet. Use &ldquo;Request a Resource&rdquo; to create one.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-[#E2DDD4] bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD4] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#4A534E]">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Resource & Reason</th>
                  <th className="py-3 px-4">Qty</th>
                  <th className="py-3 px-4">Urgency</th>
                  <th className="py-3 px-4">Votes</th>
                  <th className="py-3 px-4">Priority Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD4]">
                {myRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-4">
                      {req.status === 'pending' ? (
                        <RankPositionBadge position={req.ranking_position} />
                      ) : (
                        <span className="text-xs text-[#6D7671] font-mono">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1E2421]">
                        {req.resource_name} <span className="font-mono text-xs text-[#6D7671]">#{req.id}</span>
                      </div>
                      <div className="text-xs text-[#4A534E] line-clamp-1">{req.reason}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#1E2421]">
                      {req.requested_quantity}
                    </td>
                    <td className="py-3 px-4">
                      <UrgencyBadge urgency={req.urgency} />
                    </td>
                    <td className="py-3 px-4 font-mono text-[#1E2421]">
                      {req.votes_count || 0}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-[#C2591B]">
                        {req.priority_score ? Number(req.priority_score).toFixed(1) : '0.0'}
                      </span>
                      <span className="text-[11px] text-[#6D7671]"> / 100</span>
                    </td>
                    <td className="py-3 px-4">
                      <RequestStatusBadge status={req.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewExplanation(req.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DCD7CC] bg-[#FAF8F5] hover:bg-[#F3F0EA] text-[#1E2421] text-xs font-semibold transition-colors"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-[#1B4332]" />
                        Why this rank?
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 2: Available Resources Pool */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-[#1E2421] flex items-center gap-2">
            <Boxes className="w-4 h-4 text-[#1B4332]" />
            Available Resources
          </h2>
          <p className="text-xs text-[#4A534E]">
            Current shared inventory available for prioritized allocation.
          </p>
        </div>

        {resources.length === 0 ? (
          <div className="p-8 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#4A534E]">
            No resources are currently registered in the pool.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resources.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-md bg-white border border-[#E2DDD4] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded bg-[#F3F0EA] text-[11px] font-semibold text-[#4A534E] border border-[#E2DDD4]">
                      {res.category}
                    </span>
                    <InventoryBadge available={res.available_quantity} />
                  </div>

                  <h3 className="text-base font-bold text-[#1E2421]">{res.name}</h3>
                  <p className="text-xs text-[#4A534E] mt-1 line-clamp-2 leading-relaxed">
                    {res.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-[#E2DDD4] flex items-center justify-between text-xs text-[#4A534E]">
                    <span>Available / Total</span>
                    <span className="font-mono font-semibold text-[#1E2421]">
                      {res.available_quantity} / {res.total_quantity} units
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => handleOpenRequest(res.id)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded border border-[#1B4332] bg-[#FAF8F5] hover:bg-[#1B4332] text-[#1B4332] hover:text-[#FAF8F5] text-xs font-semibold transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Request This Resource
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: Community Voting Stream */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-[#1E2421] flex items-center gap-2">
            <Vote className="w-4 h-4 text-[#1B4332]" />
            Community Voting Queue
          </h2>
          <p className="text-xs text-[#4A534E]">
            Support urgent peer requests (1 vote per request; you cannot vote on your own request).
          </p>
        </div>

        {votingFeed.length === 0 ? (
          <div className="p-8 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#4A534E]">
            No pending requests are currently open for voting.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {votingFeed.map((req) => {
              const isOwnRequest = req.user_id === user?.id;
              const hasVoted = myVotedIds.includes(req.id);

              return (
                <div
                  key={req.id}
                  className={`p-5 rounded-md border bg-white flex flex-col justify-between ${
                    hasVoted ? 'border-[#1B4332]' : 'border-[#E2DDD4]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2.5">
                        <RankPositionBadge position={req.ranking_position} />
                        <div>
                          <h3 className="font-bold text-[#1E2421] text-sm">
                            {req.resource_name} <span className="font-mono text-xs text-[#4A534E]">({req.requested_quantity} req.)</span>
                          </h3>
                          <div className="text-xs text-[#6D7671]">
                            By <span className="font-medium text-[#1E2421]">{req.user_name || 'Community Member'}</span>
                          </div>
                        </div>
                      </div>
                      <UrgencyBadge urgency={req.urgency} />
                    </div>

                    <div className="text-xs text-[#4A534E] mt-2.5 p-3 rounded bg-[#FAF8F5] border border-[#E2DDD4] leading-relaxed">
                      <strong className="text-[#1E2421]">Reason:</strong> {req.reason}
                      {req.description && (
                        <span className="block mt-1 text-[#6D7671]">{req.description}</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E2DDD4] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs font-mono">
                      <span className="font-semibold text-[#1E2421]">
                        {req.votes_count || 0} votes
                      </span>
                      <span className="text-[#CEC7BA]">|</span>
                      <span className="font-bold text-[#C2591B]">
                        Score: {req.priority_score ? Number(req.priority_score).toFixed(1) : '0.0'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleViewExplanation(req.id)}
                        className="p-1.5 rounded border border-[#DCD7CC] text-[#4A534E] hover:text-[#1E2421] hover:bg-[#F3F0EA] transition-colors"
                        title="Why this rank?"
                        aria-label={`Inspect ranking explanation for request ${req.id}`}
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>

                      {isOwnRequest ? (
                        <span
                          className="px-2.5 py-1.5 rounded bg-[#F3F0EA] text-[#6D7671] border border-[#DCD7CC] text-xs font-medium"
                          title="You cannot vote for your own request."
                        >
                          You cannot vote for your own request.
                        </span>
                      ) : hasVoted ? (
                        <button
                          type="button"
                          onClick={() => handleUnvote(req.id)}
                          disabled={actionLoading}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] text-xs font-semibold transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Voted (Withdraw)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleVote(req.id)}
                          disabled={actionLoading}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#1B4332] bg-[#EBF3EE] hover:bg-[#1B4332] text-[#1B4332] hover:text-[#FAF8F5] text-xs font-semibold transition-colors"
                        >
                          <Vote className="w-3.5 h-3.5" />
                          Upvote
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ExplanationModal
        isOpen={isExplanationOpen}
        onClose={() => setIsExplanationOpen(false)}
        explanationData={explanationData}
      />

      <RequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        preselectedResourceId={selectedResourceId}
        onSubmitted={() => {
          setFeedback({ type: 'success', message: 'Request submitted and ranked successfully.' });
          loadDashboardData();
        }}
      />
    </div>
  );
}
