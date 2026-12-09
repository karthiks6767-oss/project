import React, { useMemo, useState } from 'react';
import { MapPin, Truck } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { DeliveryRecord } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatDate } from '../../utils/formatters';

export const DeliveryTrackingPage: React.FC = () => {
  const { deliveries } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deliveries.filter((d) => {
      const matchesStatus = statusFilter === 'All' || d.status === statusFilter;
      const matchesSearch =
        !q ||
        d.poId.toLowerCase().includes(q) ||
        d.trackingNumber.toLowerCase().includes(q) ||
        d.vendorName.toLowerCase().includes(q) ||
        d.carrier.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [deliveries, search, statusFilter]);

  const columns: TableColumn<DeliveryRecord>[] = [
    {
      key: 'id',
      header: 'Shipment / PO',
      render: (d) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">{d.id}</p>
          <p className="font-mono text-xs text-slate-500">{d.poId}</p>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: 'Vendor & Carrier',
      render: (d) => (
        <div>
          <p className="font-medium text-slate-900">{d.vendorName}</p>
          <p className="text-xs text-slate-500">
            {d.carrier} · <span className="font-mono">{d.trackingNumber}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'eta',
      header: 'Estimated Arrival',
      render: (d) => (
        <div>
          <p className="text-slate-800 tabular-nums">{formatDate(d.estimatedArrival)}</p>
          <p className="text-xs text-slate-500">Dispatched {formatDate(d.dispatchDate)}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Transit Status',
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'timeline',
      header: 'Milestones',
      align: 'right',
      render: (d) => (
        <button
          type="button"
          onClick={() => setSelectedDelivery(d)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Truck className="h-3.5 w-3.5" />
          <span>Track ({d.milestones.length})</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(d) => d.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search PO, tracking #, carrier, or vendor..."
        filterOptions={['All', 'Scheduled', 'In Transit', 'Delayed', 'Delivered']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      <Modal
        open={Boolean(selectedDelivery)}
        onClose={() => setSelectedDelivery(null)}
        title={selectedDelivery ? `Shipment Timeline · ${selectedDelivery.trackingNumber}` : ''}
        subtitle={
          selectedDelivery
            ? `${selectedDelivery.vendorName} · ${selectedDelivery.carrier} (${selectedDelivery.poId})`
            : ''
        }
      >
        {selectedDelivery && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs text-slate-500">Current Status</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  ETA {formatDate(selectedDelivery.estimatedArrival)}
                </p>
              </div>
              <StatusBadge status={selectedDelivery.status} />
            </div>

            {selectedDelivery.delayReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <span className="font-semibold">Exception Notice: </span>
                {selectedDelivery.delayReason}
              </div>
            )}

            <div className="space-y-3 pt-1">
              {selectedDelivery.milestones.map((m, idx) => (
                <div
                  key={`${m.timestamp}-${idx}`}
                  className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{m.location}</p>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {m.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{m.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
