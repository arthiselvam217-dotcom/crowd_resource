import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { resourceApi } from '../services/api';
import { Boxes, Plus, Search, Filter, Send, Edit } from 'lucide-react';
import { InventoryBadge } from '../components/StatusBadge';
import { ResourceModal } from '../components/ResourceModal';
import { RequestModal } from '../components/RequestModal';

export function ResourceCatalogPage() {
  const { isAdmin } = useAuth();

  const [resources, setResources] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);

  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [selectedResourceId, setSelectedResourceId] = useState(null);

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const res = await resourceApi.getAll();
      setResources(res.data.resources || []);
    } catch (err) {
      console.error('Error loading resources:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResources();
    const onRefresh = () => loadResources();
    window.addEventListener('cra:data-updated', onRefresh);
    return () => window.removeEventListener('cra:data-updated', onRefresh);
  }, [loadResources]);

  const handleOpenRequest = (resId) => {
    setSelectedResourceId(resId);
    setIsRequestModalOpen(true);
  };

  const handleEdit = (res) => {
    setEditingResource(res);
    setIsResourceModalOpen(true);
  };

  const filteredResources = resources.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory ? r.category === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(resources.map((r) => r.category)));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E2DDD4] rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Shared Inventory Directory
          </p>
          <h1 className="text-2xl font-bold text-[#1E2421] mt-1">
            Available Resource Pool
          </h1>
          <p className="text-sm text-[#4A534E] mt-1 max-w-2xl">
            Inspect available equipment, healthcare kits, power units, and sanitation supplies open for community requests.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingResource(null);
              setIsResourceModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-semibold bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Resource
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-md bg-white border border-[#E2DDD4]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search resources"
            placeholder="Search resources by name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-sm text-[#1E2421] placeholder-[#8B938E] focus:outline-none focus:border-[#1B4332]"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#6D7671] shrink-0" />
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded border border-[#DCD7CC] bg-white text-sm text-[#1E2421] focus:outline-none focus:border-[#1B4332]"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid */}
      {loading && resources.length === 0 ? (
        <div className="p-10 text-center rounded-md bg-white border border-[#E2DDD4] text-sm text-[#6D7671]">
          Loading resource directory...
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="p-12 text-center rounded-md bg-white border border-[#E2DDD4] text-[#4A534E]">
          <Boxes className="w-10 h-10 text-[#CEC7BA] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#1E2421]">No Matching Resources</h2>
          <p className="text-xs text-[#6D7671] mt-1">Clear your search query or select another category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredResources.map((res) => {
            const availRatio = Math.min(100, (res.available_quantity / (res.total_quantity || 1)) * 100);

            return (
              <div
                key={res.id}
                className="p-5 rounded-md bg-white border border-[#E2DDD4] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="px-2 py-0.5 rounded bg-[#F3F0EA] text-xs font-semibold text-[#4A534E] border border-[#E2DDD4]">
                      {res.category}
                    </span>
                    <InventoryBadge available={res.available_quantity} />
                  </div>

                  <h2 className="text-lg font-bold text-[#1E2421]">{res.name}</h2>
                  <p className="text-xs text-[#4A534E] mt-1.5 line-clamp-3 leading-relaxed">
                    {res.description || 'No detailed specifications recorded.'}
                  </p>

                  {/* Stock Capacity Bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs text-[#4A534E]">
                      <span>Available Stock</span>
                      <span className="font-mono font-semibold text-[#1E2421]">
                        {res.available_quantity} / {res.total_quantity} units
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EFECE5] rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${
                          res.available_quantity > 3
                            ? 'bg-[#1B4332]'
                            : res.available_quantity > 0
                            ? 'bg-[#C2591B]'
                            : 'bg-[#991B1B]'
                        }`}
                        style={{ width: `${availRatio}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#E2DDD4] flex items-center justify-between text-xs text-[#6D7671]">
                    <span>Currently Allocated</span>
                    <span className="font-mono font-semibold text-[#1E2421]">{res.allocated_quantity} units</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2DDD4] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenRequest(res.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] text-xs font-semibold transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Request Resource
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleEdit(res)}
                      className="p-2 rounded border border-[#DCD7CC] text-[#4A534E] bg-[#FAF8F5] hover:bg-[#F3F0EA] hover:text-[#1E2421] transition-colors"
                      title="Edit Resource"
                      aria-label={`Edit ${res.name}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ResourceModal
        isOpen={isResourceModalOpen}
        onClose={() => setIsResourceModalOpen(false)}
        resource={editingResource}
        onSaved={loadResources}
      />

      <RequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        preselectedResourceId={selectedResourceId}
        onSubmitted={loadResources}
      />
    </div>
  );
}
