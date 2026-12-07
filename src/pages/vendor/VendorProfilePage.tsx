import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { useProcurement } from '../../services/ProcurementContext';
import { formatDate } from '../../utils/formatters';

export const VendorProfilePage: React.FC = () => {
  const { user, vendors, updateVendor } = useProcurement();
  const vendor = vendors.find((v) => v.id === (user?.vendorId || 'VND-101')) || vendors[0];

  const [contactName, setContactName] = useState(vendor.contactName);
  const [email, setEmail] = useState(vendor.email);
  const [phone, setPhone] = useState(vendor.phone);
  const [address, setAddress] = useState(vendor.address);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateVendor(vendor.id, { contactName, email, phone, address });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="font-mono text-xs font-semibold text-purple-600">{vendor.id}</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">{vendor.name}</h2>
            <p className="text-sm text-slate-500">{vendor.category}</p>
          </div>
          <StatusBadge status={vendor.status} />
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <dt className="text-slate-500">Tax ID / EIN</dt>
            <dd className="font-mono font-medium text-slate-900">{vendor.taxId}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <dt className="text-slate-500">Contracted Terms</dt>
            <dd className="font-mono font-medium text-slate-900">{vendor.paymentTerms}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <dt className="text-slate-500">Remittance Account</dt>
            <dd className="font-mono font-medium text-slate-900">{vendor.bankAccountMasked}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="text-slate-500">Partner Since</dt>
            <dd className="text-slate-900 tabular-nums">{formatDate(vendor.joinedDate)}</dd>
          </div>
        </dl>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 space-y-4"
      >
        <div className="border-b border-slate-100 pb-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Contact &amp; Remittance Details
          </h3>
          <p className="text-xs text-slate-500">
            Updates sync immediately with the Buyer&apos;s Vendor Directory.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Contact Name</label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Billing &amp; PO Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dispatch Address</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            <span>Save Profile Updates</span>
          </button>
        </div>
      </form>
    </div>
  );
};
