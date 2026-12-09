import React, { useMemo, useState } from 'react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { POItem, PurchaseOrder } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const PurchaseOrderManagementPage: React.FC = () => {
  const { vendors, purchaseOrders, createPurchaseOrder } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);

  const [vendorId, setVendorId] = useState(vendors[0]?.id || '');
  const [title, setTitle] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('2026-12-22');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<POItem[]>([
    { id: 'new-1', sku: 'SKU-100', description: '', quantity: 10, unitPrice: 250 },
  ]);

  const filteredPOs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchaseOrders.filter((po) => {
      const matchesStatus = statusFilter === 'All' || po.status === statusFilter;
      const matchesSearch =
        !q ||
        po.id.toLowerCase().includes(q) ||
        po.title.toLowerCase().includes(q) ||
        po.vendorName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [purchaseOrders, search, statusFilter]);

  const addLineItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}`,
        sku: `SKU-${100 + prev.length * 15}`,
        description: '',
        quantity: 1,
        unitPrice: 100,
      },
    ]);
  };

  const updateLineItem = (idx: number, field: keyof POItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const removeLineItem = (idx: number) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const draftTotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    const targetVendorId = vendorId || vendors[0]?.id || '';
    if (!targetVendorId) return;
    const vendor = vendors.find((v) => v.id === targetVendorId);
    createPurchaseOrder({
      vendorId: targetVendorId,
      title,
      category: vendor?.category || 'General Procurement',
      expectedDeliveryDate,
      notes,
      items,
    });
    setCreateOpen(false);
    setTitle('');
    setNotes('');
    setItems([{ id: 'new-1', sku: 'SKU-100', description: '', quantity: 10, unitPrice: 250 }]);
  };

  const columns: TableColumn<PurchaseOrder>[] = [
    {
      key: 'id',
      header: 'PO Number',
      render: (po) => (
        <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">{po.id}</span>
      ),
    },
    {
      key: 'title',
      header: 'Order Title & Vendor',
      render: (po) => (
        <div>
          <p className="font-medium text-slate-900">{po.title}</p>
          <p className="text-xs text-slate-500">
            {po.vendorName} · {po.category}
          </p>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Expected Delivery',
      render: (po) => (
        <div>
          <p className="text-slate-800 tabular-nums">{formatDate(po.expectedDeliveryDate)}</p>
          <p className="text-xs text-slate-500">Issued {formatDate(po.issueDate)}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'PO Total',
      align: 'right',
      render: (po) => (
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {formatCurrency(po.totalAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (po) => <StatusBadge status={po.status} />,
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: (po) => (
        <button
          type="button"
          onClick={() => setSelectedPO(po)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>View</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DataTable
        data={filteredPOs}
        columns={columns}
        keyExtractor={(po) => po.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search PO number, title, or vendor..."
        filterOptions={['All', 'Pending Response', 'Accepted', 'In Transit', 'Delivered', 'Rejected', 'Closed']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        rightActions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create Purchase Order</span>
          </button>
        }
      />

      {/* Create PO Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Purchase Order"
        subtitle="Issue a new order directly to an approved supplier's Vendor Portal."
        size="xl"
      >
        <form onSubmit={handleCreatePO} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Vendor</label>
              {vendors.length === 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No vendors added yet. Please add a vendor in Vendor Management first.
                </p>
              ) : (
                <select
                  value={vendorId || vendors[0]?.id || ''}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.paymentTerms})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Delivery Date</label>
              <input
                type="date"
                required
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Order Title / Scope</label>
              <input
                type="text"
                required
                placeholder="e.g., Q4 Regional Warehouse Forklift Maintenance & Parts"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">Line Items</p>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={item.id}
                className="grid grid-cols-12 gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 items-center"
              >
                <input
                  type="text"
                  required
                  placeholder="SKU"
                  value={item.sku}
                  onChange={(e) => updateLineItem(idx, 'sku', e.target.value)}
                  className="col-span-12 sm:col-span-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="text"
                  required
                  placeholder="Item description"
                  value={item.description}
                  onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                  className="col-span-12 sm:col-span-5 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={item.quantity}
                  onChange={(e) => updateLineItem(idx, 'quantity', Number(e.target.value))}
                  className="col-span-5 sm:col-span-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={item.unitPrice}
                  onChange={(e) => updateLineItem(idx, 'unitPrice', Number(e.target.value))}
                  className="col-span-5 sm:col-span-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeLineItem(idx)}
                  aria-label="Remove item"
                  className="col-span-2 sm:col-span-1 flex justify-center text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery &amp; Compliance Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Receiving dock instructions, SLA requirements..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
            <div>
              <p className="text-xs text-slate-500">Total Purchase Order Value</p>
              <p className="font-display text-xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(draftTotal)}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={vendors.length === 0}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Issue Purchase Order
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* View PO Detail Modal */}
      <Modal
        open={Boolean(selectedPO)}
        onClose={() => setSelectedPO(null)}
        title={selectedPO ? `${selectedPO.id} · ${selectedPO.title}` : ''}
        subtitle={selectedPO ? `${selectedPO.vendorName} · Issued ${formatDate(selectedPO.issueDate)}` : ''}
      >
        {selectedPO && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs text-slate-500">Expected Delivery</p>
                <p className="text-sm font-semibold text-slate-900 tabular-nums">
                  {formatDate(selectedPO.expectedDeliveryDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Value</p>
                <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {formatCurrency(selectedPO.totalAmount)}
                </p>
              </div>
              <StatusBadge status={selectedPO.status} />
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">SKU</th>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Unit Price</th>
                    <th className="px-4 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPO.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{item.sku}</td>
                      <td className="px-4 py-2.5 text-slate-800">{item.description}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{item.quantity}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedPO.vendorResponseNote && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Vendor Response: </span>
                {selectedPO.vendorResponseNote}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
