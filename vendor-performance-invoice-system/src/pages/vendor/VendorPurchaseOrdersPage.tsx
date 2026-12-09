import React, { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { PurchaseOrder } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const VendorPurchaseOrdersPage: React.FC = () => {
  const { user, purchaseOrders } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);

  const vendorId = user?.vendorId || 'VND-101';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchaseOrders
      .filter((po) => po.vendorId === vendorId)
      .filter((po) => {
        const matchesStatus = statusFilter === 'All' || po.status === statusFilter;
        const matchesSearch =
          !q || po.id.toLowerCase().includes(q) || po.title.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      });
  }, [purchaseOrders, vendorId, search, statusFilter]);

  const columns: TableColumn<PurchaseOrder>[] = [
    {
      key: 'id',
      header: 'PO Number',
      render: (po) => <span className="font-mono text-xs font-semibold text-slate-900">{po.id}</span>,
    },
    {
      key: 'title',
      header: 'Order Description',
      render: (po) => (
        <div>
          <p className="font-medium text-slate-900">{po.title}</p>
          <p className="text-xs text-slate-500">Issued {formatDate(po.issueDate)}</p>
        </div>
      ),
    },
    {
      key: 'delivery',
      header: 'Requested Delivery',
      render: (po) => <span className="tabular-nums">{formatDate(po.expectedDeliveryDate)}</span>,
    },
    {
      key: 'total',
      header: 'Order Value',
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
      key: 'view',
      header: 'Items',
      align: 'right',
      render: (po) => (
        <button
          type="button"
          onClick={() => setSelectedPO(po)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Line Items</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(po) => po.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search PO number or description..."
        filterOptions={['All', 'Pending Response', 'Accepted', 'In Transit', 'Delivered', 'Closed']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      <Modal
        open={Boolean(selectedPO)}
        onClose={() => setSelectedPO(null)}
        title={selectedPO ? `${selectedPO.id} · ${selectedPO.title}` : ''}
        subtitle={selectedPO ? `Expected by ${formatDate(selectedPO.expectedDeliveryDate)}` : ''}
      >
        {selectedPO && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">SKU</th>
                    <th className="px-4 py-2.5">Item</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Unit Price</th>
                    <th className="px-4 py-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPO.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{item.sku}</td>
                      <td className="px-4 py-2.5">{item.description}</td>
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
            {selectedPO.notes && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Buyer Instructions: </span>
                {selectedPO.notes}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
