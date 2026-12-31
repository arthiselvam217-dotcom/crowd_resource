import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { resourceApi } from '../services/api';

export function ResourceModal({ isOpen, onClose, resource, onSaved }) {
  const isEditing = !!resource;

  const [formData, setFormData] = useState({
    name: '',
    category: 'IT Equipment',
    description: '',
    total_quantity: '10',
    available_quantity: '10'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (resource) {
      setFormData({
        name: resource.name || '',
        category: resource.category || 'IT Equipment',
        description: resource.description || '',
        total_quantity: String(resource.total_quantity ?? 0),
        available_quantity: String(
          resource.available_quantity !== undefined ? resource.available_quantity : resource.total_quantity ?? 0
        )
      });
    } else {
      setFormData({
        name: '',
        category: 'IT Equipment',
        description: '',
        total_quantity: '10',
        available_quantity: '10'
      });
    }
    setError(null);
  }, [resource, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.name.trim()) {
      setError('Resource name is required.');
      return;
    }

    const total = Number(formData.total_quantity);
    const available = Number(formData.available_quantity);

    if (!Number.isInteger(total) || total < 0) {
      setError('Total quantity must be a whole number (0 or greater).');
      return;
    }

    if (!Number.isInteger(available) || available < 0 || available > total) {
      setError('Available quantity must be a whole number between 0 and total quantity.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        category: formData.category,
        description: formData.description.trim(),
        total_quantity: total,
        available_quantity: available
      };
      if (isEditing) {
        await resourceApi.update(resource.id, payload);
      } else {
        await resourceApi.create(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save resource.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'IT Equipment',
    'Healthcare',
    'Power & Energy',
    'Sanitation',
    'Food & Provisions',
    'Shelter & Logistics',
    'General'
  ];

  const totalParsed = parseInt(formData.total_quantity, 10) || 0;
  const availParsed = parseInt(formData.available_quantity, 10) || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-modal-title"
    >
      <div className="relative w-full max-w-lg bg-white border border-[#DCD7CC] rounded-md shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DDD4] bg-[#FAF8F5]">
          <div>
            <h2 id="resource-modal-title" className="text-lg font-bold text-[#1E2421]">
              {isEditing ? 'Edit Resource Inventory' : 'Add Resource to Pool'}
            </h2>
            <p className="text-xs text-[#4A534E] mt-0.5">
              {isEditing ? 'Adjust specifications or stock counts' : 'Register a limited resource for community requests'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resource dialog"
            className="p-1.5 rounded text-[#6D7671] hover:text-[#1E2421] hover:bg-[#EFECE5] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded border border-[#E5B4B4] bg-[#FDF2F2] text-[#991B1B] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="res-name" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Resource Name *
            </label>
            <input
              id="res-name"
              type="text"
              required
              placeholder="e.g., ThinkPad L14 Laptop, 5kVA Diesel Generator"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            />
          </div>

          <div>
            <label htmlFor="res-cat" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Category
            </label>
            <select
              id="res-cat"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              {!categories.includes(formData.category) && formData.category && (
                <option value={formData.category}>{formData.category}</option>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="res-desc" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
              Description / Specifications
            </label>
            <textarea
              id="res-desc"
              rows={3}
              placeholder="Provide specifications, intended deployment use, or constraints..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-total" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Total Quantity *
              </label>
              <input
                id="res-total"
                type="number"
                min="0"
                step="1"
                required
                value={formData.total_quantity}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (!isEditing) {
                    setFormData({ ...formData, total_quantity: raw, available_quantity: raw });
                  } else {
                    setFormData({ ...formData, total_quantity: raw });
                  }
                }}
                className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] text-sm font-mono focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
              />
            </div>

            <div>
              <label htmlFor="res-avail" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Available Stock *
              </label>
              <input
                id="res-avail"
                type="number"
                min="0"
                step="1"
                required
                value={formData.available_quantity}
                onChange={(e) => setFormData({ ...formData, available_quantity: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] text-sm font-mono focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
              />
            </div>
          </div>

          <div className="px-3 py-2 rounded bg-[#FAF8F5] border border-[#E2DDD4] text-xs text-[#4A534E] flex justify-between">
            <span>Allocated / In Use:</span>
            <span className="font-mono font-semibold text-[#1B4332]">
              {Math.max(0, totalParsed - availParsed)} units
            </span>
          </div>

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
              disabled={loading}
              className="px-5 py-2 rounded text-xs font-semibold bg-[#1B4332] hover:bg-[#143326] disabled:opacity-50 text-[#FAF8F5] transition-colors"
            >
              {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
