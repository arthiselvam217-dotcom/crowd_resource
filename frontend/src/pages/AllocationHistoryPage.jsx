import React, { useState, useEffect, useCallback } from 'react';
import { allocationApi } from '../services/api';
import { History, CheckCircle2, Calendar, Search } from 'lucide-react';
import { UrgencyBadge } from '../components/StatusBadge';

export function AllocationHistoryPage() {
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await allocationApi.getHistory();
      setHistory(res.data.history || []);
    } catch (err) {
      console.error('Failed to load allocation history:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filteredHistory = history.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      item.resource_name?.toLowerCase().includes(q) ||
      item.recipient_name?.toLowerCase().includes(q) ||
      item.reason?.toLowerCase().includes(q) ||
      item.admin_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E2DDD4] rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Permanent Dispatch Ledger
          </p>
          <h1 className="text-2xl font-bold text-[#1E2421] mt-1">
            Allocation History Log
          </h1>
          <p className="text-sm text-[#4A534E] mt-1 max-w-2xl">
            Immutable audit record of every completed allocation, recipient, authorizing administrator, and timestamp.
          </p>
        </div>

        <div className="px-4 py-3 rounded border border-[#E2DDD4] bg-[#FAF8F5] shrink-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7671]">
            Total Fulfillments
          </div>
          <div className="text-xl font-bold font-mono text-[#1B4332] mt-0.5">
            {history.length}
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-md bg-white border border-[#E2DDD4]">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search allocation history"
            placeholder="Search by recipient, resource, reason, or officer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-sm text-[#1E2421] placeholder-[#8B938E] focus:outline-none focus:border-[#1B4332]"
          />
        </div>
      </div>

      {/* History Table */}
      {loading && history.length === 0 ? (
        <div className="p-10 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#6D7671]">
          Loading allocation ledger...
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="p-12 text-center rounded-md bg-white border border-[#E2DDD4] text-[#4A534E]">
          <History className="w-10 h-10 text-[#CEC7BA] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#1E2421]">No Allocation Records Found</h2>
          <p className="text-xs text-[#6D7671] mt-1">
            Completed admin allocations will be recorded here permanently.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[#E2DDD4] bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#4A534E]">
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Dispatched At</th>
                <th className="py-3.5 px-4">Resource</th>
                <th className="py-3.5 px-4">Qty</th>
                <th className="py-3.5 px-4">Recipient</th>
                <th className="py-3.5 px-4">Urgency & Purpose</th>
                <th className="py-3.5 px-4">Authorizing Officer</th>
                <th className="py-3.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
              {filteredHistory.map((item) => (
                <tr key={item.allocation_id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3.5 px-4 font-mono font-semibold text-[#1B4332]">
                    #{item.allocation_id}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#4A534E] whitespace-nowrap font-mono">
                    <div className="flex items-center gap-1.5 text-[#1E2421]">
                      <Calendar className="w-3.5 h-3.5 text-[#6D7671]" />
                      {new Date(item.allocated_at).toLocaleDateString()}
                    </div>
                    <div className="text-[11px] text-[#6D7671] pl-5">
                      {new Date(item.allocated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#1E2421]">{item.resource_name}</div>
                    <div className="text-[11px] text-[#6D7671]">{item.resource_category}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[#1B4332]">
                    {item.allocated_quantity}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#1E2421]">{item.recipient_name}</div>
                    <div className="text-[11px] text-[#6D7671]">{item.recipient_email}</div>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="mb-1">
                      <UrgencyBadge urgency={item.urgency} size="xs" />
                    </div>
                    <div className="text-xs text-[#4A534E] line-clamp-1">{item.reason}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-semibold text-[#1E2421]">
                      {item.admin_name || 'Admin Officer'}
                    </div>
                    {item.notes && (
                      <div className="text-[11px] text-[#6D7671] mt-0.5 line-clamp-1">
                        {item.notes}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded border border-[#B9D3C4] bg-[#EBF3EE] text-[#1B4332] text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Fulfilled
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
