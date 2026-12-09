import React, { useMemo, useState } from 'react';
import { ClipboardPlus } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { GoodsReceipt, InspectionStatus } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const GoodsReceiptPage: React.FC = () => {
  const { grns, purchaseOrders, logGoodsReceipt } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);

  const inspectablePOs = purchaseOrders.filter((po) =>
    ['Accepted', 'In Transit', 'Delivered'].includes(po.status)
  );

  const [poId, setPoId] = useState(inspectablePOs[0]?.id || purchaseOrders[0]?.id || '');
  const [inspectorName, setInspectorName] = useState('Elena Rostova');
  const [receivedQty, setReceivedQty] = useState(10);
  const [acceptedQty, setAcceptedQty] = useState(10);
  const [inspectionStatus, setInspectionStatus] = useState<InspectionStatus>('Passed');
  const [notes, setNotes] = useState('');

  const handlePOChange = (nextPoId: string) => {
    setPoId(nextPoId);
    const po = purchaseOrders.find((p) => p.id === nextPoId);
    if (po) {
      const totalQty = po.items.reduce((sum, i) => sum + i.quantity, 0);
      setReceivedQty(totalQty);
      setAcceptedQty(totalQty);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grns.filter((g) => {
      const matchesStatus = statusFilter === 'All' || g.inspectionStatus === statusFilter;
      const matchesSearch =
        !q ||
        g.id.toLowerCase().includes(q) ||
        g.poId.toLowerCase().includes(q) ||
        g.vendorName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [grns, search, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logGoodsReceipt({
      poId,
      inspectorName,
      receivedQty,
      acceptedQty,
      inspectionStatus,
      notes,
    });
    setModalOpen(false);
    setNotes('');
  };

  const columns: TableColumn<GoodsReceipt>[] = [
    {
      key: 'id',
      header: 'GRN / PO',
      render: (g) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">{g.id}</p>
          <p className="font-mono text-xs text-slate-500">{g.poId}</p>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: 'Vendor & Inspector',
      render: (g) => (
        <div>
          <p className="font-medium text-slate-900">{g.vendorName}</p>
          <p className="text-xs text-slate-500">
            Inspected by {g.inspectorName} · {formatDate(g.receivedDate)}
          </p>
        </div>
      ),
    },
    {
      key: 'qty',
      header: 'Accepted / Received',
      align: 'right',
      render: (g) => (
        <span className="font-mono text-xs text-slate-800 tabular-nums">
          {g.acceptedQty} / {g.receivedQty} units
          {g.rejectedQty > 0 && (
            <span className="block text-red-600">{g.rejectedQty} rejected</span>
          )}
        </span>
      ),
    },
    {
      key: 'value',
      header: 'Accepted Value',
      align: 'right',
      render: (g) => (
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {formatCurrency(g.acceptedValue)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'QA Result',
      render: (g) => <StatusBadge status={g.inspectionStatus} />,
    },
    {
      key: 'notes',
      header: 'Inspection Notes',
      render: (g) => <p className="max-w-xs text-xs text-slate-600 line-clamp-2">{g.notes}</p>,
    },
  ];

  return (
    <div className="space-y-6">
      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(g) => g.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search GRN ID, PO number, or vendor..."
        filterOptions={['All', 'Passed', 'Partial', 'Failed']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        rightActions={
          <button
            type="button"
            onClick={() => {
              if (inspectablePOs[0]) handlePOChange(inspectablePOs[0].id);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            <ClipboardPlus className="h-4 w-4" />
            <span>Log Goods Receipt</span>
          </button>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Goods Receipt &amp; Quality Inspection"
        subtitle="Verified accepted quantities automatically update 3-way invoice matching."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Order</label>
              {inspectablePOs.length === 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No accepted or delivered Purchase Orders available for inspection yet.
                </p>
              ) : (
                <select
                  value={poId || inspectablePOs[0]?.id || ''}
                  onChange={(e) => handlePOChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {inspectablePOs.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.id} — {po.vendorName}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">QA Inspector</label>
              <input
                type="text"
                required
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Received Qty</label>
              <input
                type="number"
                min={0}
                required
                value={receivedQty}
                onChange={(e) => setReceivedQty(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Accepted Qty</label>
              <input
                type="number"
                min={0}
                max={receivedQty}
                required
                value={acceptedQty}
                onChange={(e) => setAcceptedQty(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Status</label>
              <select
                value={inspectionStatus}
                onChange={(e) => setInspectionStatus(e.target.value as InspectionStatus)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Passed">Passed — 100% Accepted</option>
                <option value="Partial">Partial — Some Units Defective</option>
                <option value="Failed">Failed — Rejected Delivery</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quality Inspection Notes</label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document condition, packaging integrity, or serial defects..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={inspectablePOs.length === 0}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save GRN Inspection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
