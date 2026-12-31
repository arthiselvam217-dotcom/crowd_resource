import React, { useState, useEffect, useCallback } from 'react';
import { resourceApi, requestApi, allocationApi, statsApi, rankingApi } from '../services/api';
import {
  Boxes,
  Plus,
  ListOrdered,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Trash2,
  Edit,
  Search,
  Filter,
  Layers,
  Clock
} from 'lucide-react';
import { UrgencyBadge, RequestStatusBadge, InventoryBadge, RankPositionBadge } from '../components/StatusBadge';
import { StatCard } from '../components/StatCard';
import { ResourceModal } from '../components/ResourceModal';
import { ExplanationModal } from '../components/ExplanationModal';

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [resources, setResources] = useState([]);
  const [rankedRequests, setRankedRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);

  // Filters for requests registry
  const [filterResource, setFilterResource] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Modals
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [explanationData, setExplanationData] = useState(null);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, resRes, rankRes, reqRes] = await Promise.all([
        statsApi.getOverview(),
        resourceApi.getAll(),
        rankingApi.getLeaderboard(),
        requestApi.getAll({
          resource_id: filterResource || undefined,
          urgency: filterUrgency || undefined,
          status: filterStatus || undefined,
          search: searchQuery || undefined
        })
      ]);

      setStats(statsRes.data);
      setResources(resRes.data.resources || []);
      setRankedRequests(rankRes.data.ranking || []);
      setAllRequests(reqRes.data.requests || []);
    } catch (err) {
      console.error('Error loading admin data:', err);
      setFeedback({ type: 'error', message: 'Failed to load administrative records.' });
    } finally {
      setLoading(false);
    }
  }, [filterResource, filterUrgency, filterStatus, searchQuery]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleAddResource = () => {
    setEditingResource(null);
    setIsResourceModalOpen(true);
  };

  const handleEditResource = (resource) => {
    setEditingResource(resource);
    setIsResourceModalOpen(true);
  };

  const handleDeleteResource = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete resource '${name}'?`)) return;
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await resourceApi.delete(id);
      setFeedback({ type: 'success', message: `Resource '${name}' deleted.` });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to delete resource.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAllocate = async (req) => {
    if (
      !window.confirm(
        `Confirm allocation of ${req.requested_quantity} unit(s) of '${req.resource_name}' to ${req.user_name || 'Requester'}?`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await allocationApi.allocate(req.id, {
        notes: `Allocated via Admin Console to priority #${req.ranking_position || 'Rank'}`
      });
      setFeedback({
        type: 'success',
        message: `Allocated ${req.requested_quantity} unit(s) of ${req.resource_name} to ${req.user_name}.`
      });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Allocation failed.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewExplanation = async (reqId) => {
    try {
      const res = await rankingApi.getExplanation(reqId);
      setExplanationData(res.data.explanation);
      setIsExplanationOpen(true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || 'Could not load explanation.' });
    }
  };

  const hasFilters = !!(filterResource || filterUrgency || filterStatus || searchQuery);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-white border border-[#E2DDD4] rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Administration & Dispatch Console
          </p>
          <h1 className="text-2xl font-bold text-[#1E2421] mt-1">
            Resource Allocation Control Center
          </h1>
          <p className="text-sm text-[#4A534E] mt-1 max-w-2xl">
            Manage resource pools, review explainable priority rankings, and execute inventory-verified allocations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddResource}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-semibold bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Resource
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

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Resource Types"
          value={stats?.total_resources || 0}
          subtitle={`${stats?.total_items || 0} total units`}
          icon={Boxes}
        />
        <StatCard
          title="Available Stock"
          value={stats?.total_available || 0}
          subtitle={`${stats?.total_allocated || 0} units allocated`}
          icon={Layers}
          accent="forest"
        />
        <StatCard
          title="Pending Requests"
          value={stats?.pending_requests || 0}
          subtitle="Ranked in queue"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Allocated Requests"
          value={stats?.allocated_requests || 0}
          subtitle={`${stats?.total_votes || 0} community votes`}
          icon={CheckCircle2}
        />
      </div>

      {/* SECTION 1: Ranked Allocation Action Center */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1E2421] flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-[#1B4332]" />
              Ranked Allocation Queue
            </h2>
            <p className="text-xs text-[#4A534E]">
              Pending demands sorted by weighted urgency (50%), community votes (30%), and stock capacity (20%).
            </p>
          </div>
          <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-[#FDF2EA] text-[#9A3D0A] border border-[#F0CBB2] self-start sm:self-auto">
            {rankedRequests.length} Pending
          </span>
        </div>

        {loading && rankedRequests.length === 0 ? (
          <div className="p-8 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#6D7671]">
            Loading allocation queue...
          </div>
        ) : rankedRequests.length === 0 ? (
          <div className="p-8 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#4A534E]">
            All submitted requests have been processed or no pending requests are queued.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-[#E2DDD4] bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD4] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#4A534E]">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Resource & Qty</th>
                  <th className="py-3 px-4">Urgency</th>
                  <th className="py-3 px-4">Votes</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Stock Check</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD4]">
                {rankedRequests.map((req) => {
                  const isStockSufficient = req.available_quantity >= req.requested_quantity;

                  return (
                    <tr key={req.id} className="hover:bg-[#FAF8F5]">
                      <td className="py-3 px-4">
                        <RankPositionBadge position={req.ranking_position} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1E2421]">{req.user_name || 'User'}</div>
                        <div className="text-[11px] text-[#6D7671]">{req.user_email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1E2421]">
                          {req.resource_name}{' '}
                          <span className="font-mono text-xs text-[#1B4332]">({req.requested_quantity} req.)</span>
                        </div>
                        <div className="text-xs text-[#4A534E] line-clamp-1">{req.reason}</div>
                      </td>
                      <td className="py-3 px-4">
                        <UrgencyBadge urgency={req.urgency} />
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#1E2421]">
                        {req.votes_count || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-[#C2591B]">
                          {req.priority_score ? Number(req.priority_score).toFixed(1) : '0.0'}
                        </span>
                        <span className="text-[11px] text-[#6D7671]"> / 100</span>
                      </td>
                      <td className="py-3 px-4">
                        {isStockSufficient ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {req.available_quantity} avail
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Short ({req.available_quantity} avail)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewExplanation(req.id)}
                            className="p-1.5 rounded border border-[#DCD7CC] text-[#4A534E] hover:text-[#1E2421] hover:bg-[#F3F0EA] transition-colors"
                            title="Why this rank?"
                            aria-label={`Inspect explanation for request ${req.id}`}
                          >
                            <HelpCircle className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleAllocate(req)}
                            disabled={!isStockSufficient || actionLoading}
                            className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                              isStockSufficient
                                ? 'bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5]'
                                : 'bg-[#F3F0EA] text-[#8B938E] border border-[#DCD7CC] cursor-not-allowed'
                            }`}
                          >
                            {isStockSufficient ? 'Allocate' : 'Insufficient'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 2: Resource Inventory Management */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1E2421] flex items-center gap-2">
              <Boxes className="w-4 h-4 text-[#1B4332]" />
              Resource Inventory Management
            </h2>
            <p className="text-xs text-[#4A534E]">
              Add new resources, adjust stock quantities, or update catalog descriptions.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddResource}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#1B4332] bg-[#EBF3EE] hover:bg-[#1B4332] text-[#1B4332] hover:text-[#FAF8F5] text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>

        <div className="overflow-x-auto rounded-md border border-[#E2DDD4] bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#4A534E]">
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Available</th>
                <th className="py-3 px-4">Allocated</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
              {resources.map((res) => (
                <tr key={res.id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#1E2421]">{res.name}</div>
                    <div className="text-xs text-[#4A534E] line-clamp-1">{res.description}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-[#F3F0EA] text-xs font-medium text-[#4A534E] border border-[#E2DDD4]">
                      {res.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#1E2421]">
                    {res.total_quantity}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#1B4332]">
                    {res.available_quantity}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#4A534E]">
                    {res.allocated_quantity}
                  </td>
                  <td className="py-3 px-4">
                    <InventoryBadge available={res.available_quantity} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditResource(res)}
                        className="p-1.5 rounded border border-[#DCD7CC] text-[#4A534E] hover:text-[#1E2421] hover:bg-[#F3F0EA] transition-colors"
                        title="Edit Resource"
                        aria-label={`Edit ${res.name}`}
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteResource(res.id, res.name)}
                        className="p-1.5 rounded border border-[#DCD7CC] text-[#4A534E] hover:text-[#991B1B] hover:bg-[#FDF2F2] transition-colors"
                        title="Delete Resource"
                        aria-label={`Delete ${res.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 3: All Demands & Filterable Request Registry */}
      <section className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1E2421] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#1B4332]" />
              Complete Request Registry
            </h2>
            <p className="text-xs text-[#4A534E]">
              Permanent audit record of every submitted request across all statuses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6D7671] absolute left-2.5 top-2.5" />
              <input
                type="text"
                aria-label="Search requests or users"
                placeholder="Search requests or users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] placeholder-[#8B938E] focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <select
              aria-label="Filter by resource"
              value={filterResource}
              onChange={(e) => setFilterResource(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
            >
              <option value="">All Resources</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>

            <select
              aria-label="Filter by urgency"
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
            >
              <option value="">All Urgencies</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-[#DCD7CC] bg-white text-xs text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="allocated">Allocated</option>
              <option value="rejected">Rejected</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilterResource('');
                  setFilterUrgency('');
                  setFilterStatus('');
                  setSearchQuery('');
                }}
                className="px-2.5 py-1.5 rounded border border-[#DCD7CC] bg-[#F3F0EA] text-xs font-semibold text-[#1E2421] hover:bg-[#E2DDD4]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-[#E2DDD4] bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#4A534E]">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Requester</th>
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Qty</th>
                <th className="py-3 px-4">Urgency</th>
                <th className="py-3 px-4">Votes</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
              {allRequests.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-sm text-[#6D7671]">
                    No requests match the selected filters.
                  </td>
                </tr>
              ) : (
                allRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-4 font-mono text-xs text-[#6D7671]">#{req.id}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1E2421]">{req.user_name}</div>
                      <div className="text-[11px] text-[#6D7671]">{req.user_email}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#1E2421]">{req.resource_name}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#1E2421]">
                      {req.requested_quantity}
                    </td>
                    <td className="py-3 px-4">
                      <UrgencyBadge urgency={req.urgency} />
                    </td>
                    <td className="py-3 px-4 font-mono text-[#1E2421]">{req.votes_count || 0}</td>
                    <td className="py-3 px-4 font-mono font-bold text-[#C2591B]">
                      {req.priority_score ? Number(req.priority_score).toFixed(1) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <RequestStatusBadge status={req.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewExplanation(req.id)}
                        className="p-1.5 rounded border border-[#DCD7CC] text-[#4A534E] hover:text-[#1E2421] hover:bg-[#F3F0EA] transition-colors"
                        title="View Explanation Breakdown"
                        aria-label={`Audit explanation for request ${req.id}`}
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ResourceModal
        isOpen={isResourceModalOpen}
        onClose={() => setIsResourceModalOpen(false)}
        resource={editingResource}
        onSaved={loadAllAdminData}
      />

      <ExplanationModal
        isOpen={isExplanationOpen}
        onClose={() => setIsExplanationOpen(false)}
        explanationData={explanationData}
      />
    </div>
  );
}
