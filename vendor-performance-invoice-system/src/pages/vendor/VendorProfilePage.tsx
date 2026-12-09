import React, { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { Vendor } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatDate } from '../../utils/formatters';

export const VendorProfilePage: React.FC = () => {
  const { user, vendors, updateVendor } = useProcurement();
  const vendorId = user?.vendorId || 'VND-101';
  const vendor = vendors.find((v) => v.id === vendorId);

  const [companyName, setCompanyName] = useState(
    vendor?.name || user?.organization || ''
  );
  const [category, setCategory] = useState(vendor?.category || 'Logistics & Freight');
  const [contactName, setContactName] = useState(vendor?.contactName || user?.name || '');
  const [email, setEmail] = useState(vendor?.email || user?.email || '');
  const [phone, setPhone] = useState(vendor?.phone || '');
  const [address, setAddress] = useState(vendor?.address || '');
  const [taxId, setTaxId] = useState(vendor?.taxId || '');
  const [paymentTerms, setPaymentTerms] = useState<Vendor['paymentTerms']>(
    vendor?.paymentTerms || 'Net 30'
  );
  const [bankAccountMasked, setBankAccountMasked] = useState(
    vendor?.bankAccountMasked || ''
  );

  useEffect(() => {
    if (vendor) {
      setCompanyName(vendor.name);
      setCategory(vendor.category);
      setContactName(vendor.contactName);
      setEmail(vendor.email);
      setPhone(vendor.phone);
      setAddress(vendor.address);
      setTaxId(vendor.taxId);
      setPaymentTerms(vendor.paymentTerms);
      setBankAccountMasked(vendor.bankAccountMasked);
    }
  }, [vendor]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateVendor(vendorId, {
      name: companyName.trim() || user?.organization || 'Vendor Partner',
      category,
      contactName: contactName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      taxId: taxId.trim() || 'Pending EIN',
      paymentTerms,
      bankAccountMasked: bankAccountMasked.trim() || '•••• 0000 (Pending Setup)',
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="font-mono text-xs font-semibold text-purple-600">{vendorId}</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              {vendor?.name || user?.organization || 'Unregistered Vendor Profile'}
            </h2>
            <p className="text-sm text-slate-500">
              {vendor?.category || 'Complete your supplier profile on the right to register'}
            </p>
          </div>
          <StatusBadge status={vendor?.status || 'Under Review'} />
        </div>

        {!vendor ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <Building2 className="h-4 w-4 text-blue-600" />
              <span>No directory record found yet</span>
            </div>
            <p>
              Save your contact and company details on the right to publish your vendor profile automatically into the Buyer&apos;s Vendor Management portal.
            </p>
          </div>
        ) : null}

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <dt className="text-slate-500">Tax ID / EIN</dt>
            <dd className="font-mono font-medium text-slate-900">
              {vendor?.taxId || 'Not entered'}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <dt className="text-slate-500">Contracted Terms</dt>
            <dd className="font-mono font-medium text-slate-900">
              {vendor?.paymentTerms || paymentTerms}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <dt className="text-slate-500">Remittance Account</dt>
            <dd className="font-mono font-medium text-slate-900">
              {vendor?.bankAccountMasked || 'Pending Setup'}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="text-slate-500">Partner Since</dt>
            <dd className="text-slate-900 tabular-nums">
              {vendor?.joinedDate ? formatDate(vendor.joinedDate) : 'Pending registration'}
            </dd>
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
            Updates sync automatically with the Buyer&apos;s Vendor Management portal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Enter legal company name"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Supply Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option>Logistics &amp; Freight</option>
              <option>IT &amp; Cloud Services</option>
              <option>Hardware &amp; Equipment</option>
              <option>Facilities Management</option>
              <option>Workplace &amp; Supplies</option>
              <option>Packaging &amp; Supply</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Contact Name</label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Full name"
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
              placeholder="billing@company.com"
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
              placeholder="+1 (555) 000-0000"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tax ID / EIN</label>
            <input
              type="text"
              required
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="XX-XXXXXXX"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Terms</label>
            <select
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value as Vendor['paymentTerms'])}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 45">Net 45</option>
              <option value="Net 60">Net 60</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remittance Account</label>
            <input
              type="text"
              value={bankAccountMasked}
              onChange={(e) => setBankAccountMasked(e.target.value)}
              placeholder="•••• 5501 (Commercial Checking)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dispatch Address</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, City, State, Postal Code"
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
            <span>{vendor ? 'Save Profile Updates' : 'Register & Save Vendor Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
