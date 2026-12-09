import React, { useState } from 'react';
import { Truck } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { DeliveryStatus, PurchaseOrder } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatDate } from '../../utils/formatters';

export const VendorDeliveryUpdatesPage: React.FC = () => {
  const { user, purchaseOrders, deliveries, updateDeliveryStatus } = useProcurement();
  const vendorId = user?.vendorId || 'VND-101';

  const activePOs = purchaseOrders.filter(
    (po) =>
      po.vendorId === vendorId &&
      ['Accepted', 'In Transit', 'Delivered'].includes(po.status)
  );

  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [status, setStatus] = useState<DeliveryStatus>('In Transit');
  const [carrier, setCarrier] = useState('Apex Dedicated Fleet');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [location, setLocation] = useState('Chicago Distribution Hub');
  const [note, setNote] = useState('');

  const openUpdateModal = (po: PurchaseOrder) => {
    const existing = deliveries.find((d) => d.poId === po.id);
    setSelectedPO(po);
    setStatus(existing?.status || 'Picked Up');
    setCarrier(existing?.carrier || 'Apex Dedicated Fleet');
    setTrackingNumber(
      existing?.trackingNumber || `APX-${Math.floor(77000000 + Math.random() * 999999)}`
    );
    setLocation('Regional Transit Hub');
    setNote('Shipment departed origin dock on schedule.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPO) return;
    updateDeliveryStatus(selectedPO.id, status, carrier, trackingNumber, location, note);
    setSelectedPO(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Active Fulfillment &amp; Shipment Dispatch
          </h2>
          <p className="text-xs text-slate-500">
            Update carrier tracking and transit milestones synced directly to Buyer Delivery Tracking.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {activePOs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
              No accepted purchase orders awaiting shipment updates yet. Accept an incoming order in Order Response to initialize delivery tracking.
            </div>
          ) : (
            activePOs.map((po) => {
              const del = deliveries.find((d) => d.poId === po.id);
              return (
                <div
                  key={po.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600">{po.id}</span>
                      <StatusBadge status={del?.status || po.status} />
                    </div>
                    <p className="font-medium text-slate-900">{po.title}</p>
                    <p className="text-xs text-slate-500">
                      {del
                        ? `${del.carrier} · Tracking ${del.trackingNumber} · ETA ${formatDate(del.estimatedArrival)}`
                        : `Target Delivery: ${formatDate(po.expectedDeliveryDate)}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openUpdateModal(po)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    <Truck className="h-4 w-4" />
                    <span>Update Delivery Status</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <Modal
        open={Boolean(selectedPO)}
        onClose={() => setSelectedPO(null)}
        title={selectedPO ? `Update Shipment · ${selectedPO.id}` : ''}
        subtitle={selectedPO?.title}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DeliveryStatus)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Picked Up">Picked Up</option>
                <option value="In Transit">In Transit</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Delayed">Delayed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Carrier Name</label>
              <input
                type="text"
                required
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tracking Number</label>
              <input
                type="text"
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Checkpoint</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Milestone Note</label>
            <textarea
              rows={2}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSelectedPO(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Publish Delivery Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
