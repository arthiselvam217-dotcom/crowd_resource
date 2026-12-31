import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { resourceApi, requestApi } from '../services/api';

export function RequestModal({ isOpen, onClose, preselectedResourceId, onSubmitted }) {
  const [resources, setResources] = useState([]);
  const [formData, setFormData] = useState({
    resource_id: '',
    requested_quantity: '1',
    urgency: 'high',
    reason: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [fetchingRes, setFetchingRes] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setFormData((prev) => ({
        ...prev,
        resource_id: preselectedResourceId ? String(preselectedResourceId) : prev.resource_id,
        requested_quantity: '1',
        reason: '',
        description: ''
      }));
      fetchResources();
    }
  }, [isOpen, preselectedResourceId]);

  const fetchResources = async () => {
    setFetchingRes(true);
    try {
      const res = await resourceApi.getAll();
      const list = res.data.resources || [];
      setResources(list);

      if (preselectedResourceId) {
        setFormData((prev) => ({ ...prev, resource_id: String(preselectedResourceId) }));
      } else if (list.length > 0) {
        setFormData((prev) => ({ ...prev, resource_id: prev.resource_id || String(list[0].id) }));
      }
    } catch (err) {
      console.error('Failed to load resources', err);
      setError('Unable to load available resources.');
    } finally {
      setFetchingRes(false);
    }
  };

  if (!isOpen) return null;

  const selectedResource = resources.find((r) => r.id === parseInt(formData.resource_id, 10));

  const urgencyOptions = [
    {
      id: 'critical',
      label: 'Critical',
      points: '+50.0 pts',
      desc: 'Life safety, active disaster, or zero-delay operational hazard'
    },
    {
      id: 'high',
      label: 'High',
      points: '+37.5 pts',
      desc: 'Time-sensitive community need with immediate timeline'
    },
    {
      id: 'medium',
      label: 'Medium',
      points: '+25.0 pts',
      desc: 'Standard program need or scheduled field deployment'
    },
    {
      id: 'low',
      label: 'Low',
      points: '+12.5 pts',
      desc: 'Flexible timeline, training, or proactive reserve'
    }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.resource_id) {
      setError('Please select a resource to request.');
      return;
    }

    const qtyNum = Number(formData.requested_quantity);
    if (!Number.isInteger(qtyNum) || qtyNum <= 0) {
      setError('Requested quantity must be a whole number of at least 1.');
      return;
    }

    if (!formData.reason.trim()) {
      setError('Please provide a clear reason for your request.');
      return;
    }

    setLoading(true);
    try {
      await requestApi.submit({
        resource_id: parseInt(formData.resource_id, 10),
        requested_quantity: qtyNum,
        urgency: formData.urgency,
        reason: formData.reason.trim(),
        description: formData.description.trim()
      });
      if (onSubmitted) onSubmitted();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
    >
      <div className="relative w-full max-w-xl bg-white border border-[#DCD7CC] rounded-md shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DDD4] bg-[#FAF8F5]">
          <div>
            <h2 id="request-modal-title" className="text-lg font-bold text-[#1E2421]">
              Submit Resource Request
            </h2>
            <p className="text-xs text-[#4A534E] mt-0.5">
              Requests are scored immediately and placed in the transparent allocation queue.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close request dialog"
            className="p-1.5 rounded text-[#6D7671] hover:text-[#1E2421] hover:bg-[#EFECE5] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded border border-[#E5B4B4] bg-[#FDF2F2] text-[#991B1B] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Resource Selector */}
          <div>
            <label htmlFor="req-resource" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Resource Requested *
            </label>
            <select
              id="req-resource"
              disabled={fetchingRes}
              value={formData.resource_id}
              onChange={(e) => setFormData({ ...formData, resource_id: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            >
              {resources.length === 0 ? (
                <option value="">No resources available</option>
              ) : (
                resources.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.category}) — {r.available_quantity} available
                  </option>
                ))
              )}
            </select>

            {selectedResource && (
              <div className="mt-1.5 px-3 py-2 rounded bg-[#FAF8F5] border border-[#E2DDD4] text-xs text-[#4A534E] flex items-center justify-between">
                <span>
                  Inventory: <strong className="font-mono text-[#1E2421]">{selectedResource.available_quantity}</strong> available /{' '}
                  <span className="font-mono">{selectedResource.total_quantity}</span> total
                </span>
                <span
                  className={`font-semibold ${
                    selectedResource.available_quantity > 0 ? 'text-[#1B4332]' : 'text-[#991B1B]'
                  }`}
                >
                  {selectedResource.available_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
            )}
          </div>

          {/* Quantity */}
          <div>
            <label htmlFor="req-qty" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Quantity Required *
            </label>
            <input
              id="req-qty"
              type="number"
              min="1"
              step="1"
              required
              value={formData.requested_quantity}
              onChange={(e) => setFormData({ ...formData, requested_quantity: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] text-sm font-mono focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            />
          </div>

          {/* Urgency Level Selector */}
          <div>
            <span className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Urgency Level * <span className="text-[#6D7671] font-normal">(50% Ranking Weight)</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {urgencyOptions.map((opt) => {
                const isSelected = formData.urgency === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, urgency: opt.id })}
                    className={`p-3 rounded text-left border transition-colors ${
                      isSelected
                        ? opt.id === 'critical' || opt.id === 'high'
                          ? 'border-[#C2591B] bg-[#FDF2EA]'
                          : 'border-[#1B4332] bg-[#EBF3EE]'
                        : 'border-[#E2DDD4] bg-white hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm text-[#1E2421]">{opt.label}</span>
                      <span className="text-[11px] font-mono font-semibold text-[#4A534E]">
                        {opt.points}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#4A534E] leading-snug">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reason */}
          <div>
            <label htmlFor="req-reason" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Primary Purpose / Reason *
            </label>
            <input
              id="req-reason"
              type="text"
              required
              placeholder="e.g., Field emergency clinic setup, Disaster mapping volunteer laptops"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="req-desc" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Additional Justification (Optional)
            </label>
            <textarea
              id="req-desc"
              rows={3}
              placeholder="Provide recipient count, location, and operational timeline to inform community review..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2DDD4]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-xs font-semibold text-[#4A534E] hover:bg-[#F3F0EA] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || resources.length === 0}
              className="px-5 py-2 rounded text-xs font-semibold bg-[#1B4332] hover:bg-[#143326] disabled:opacity-50 text-[#FAF8F5] transition-colors"
            >
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
