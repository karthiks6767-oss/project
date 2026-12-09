import React, { useMemo, useState } from 'react';
import { CheckCircle2, Edit2, Trash2 } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/DataTable';
import { ConfirmDialog, Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { Vendor, VendorStatus } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';
import { formatCurrency } from '../../utils/formatters';

interface VendorFormState {
  name: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  paymentTerms: Vendor['paymentTerms'];
  bankAccountMasked: string;
  status: VendorStatus;
  onTimeRate: number;
  qualityScore: number;
  invoiceAccuracy: number;
}

const EMPTY_FORM: VendorFormState = {
  name: '',
  category: 'Logistics & Freight',
  contactName: '',
  email: '',
  phone: '',
  address: '',
  taxId: '',
  paymentTerms: 'Net 30',
  bankAccountMasked: '•••• 5501 (Commercial Checking)',
  status: 'Active',
  onTimeRate: 92,
  qualityScore: 92,
  invoiceAccuracy: 95,
};

export const VendorManagementPage: React.FC = () => {
  const { vendors, updateVendor, deleteVendor } = useProcurement();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [form, setForm] = useState<VendorFormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      const matchesStatus = statusFilter === 'All' || v.status === statusFilter;
      const matchesSearch =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.id.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.contactName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [vendors, search, statusFilter]);

  const openEditModal = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setForm({
      name: vendor.name,
      category: vendor.category,
      contactName: vendor.contactName,
      email: vendor.email,
      phone: vendor.phone,
      address: vendor.address,
      taxId: vendor.taxId,
      paymentTerms: vendor.paymentTerms,
      bankAccountMasked: vendor.bankAccountMasked,
      status: vendor.status,
      onTimeRate: vendor.onTimeRate,
      qualityScore: vendor.qualityScore,
      invoiceAccuracy: vendor.invoiceAccuracy,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVendor) return;
    const overallScore = Math.round(
      (Number(form.onTimeRate) + Number(form.qualityScore) + Number(form.invoiceAccuracy)) / 3
    );
    updateVendor(editingVendor.id, { ...form, overallScore });
    setModalOpen(false);
  };

  const columns: TableColumn<Vendor>[] = [
    {
      key: 'name',
      header: 'Vendor Name',
      render: (v) => (
        <div>
          <p className="font-semibold text-slate-900">{v.name}</p>
          <p className="text-xs text-slate-500">
            <span className="font-mono">{v.id}</span> · {v.category}
          </p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Primary Contact',
      render: (v) => (
        <div>
          <p className="text-slate-800">{v.contactName}</p>
          <p className="text-xs text-slate-500">{v.email}</p>
        </div>
      ),
    },
    {
      key: 'terms',
      header: 'Terms',
      render: (v) => <span className="font-mono text-xs text-slate-700">{v.paymentTerms}</span>,
    },
    {
      key: 'score',
      header: 'Performance',
      align: 'right',
      render: (v) => (
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {v.overallScore}/100
        </span>
      ),
    },
    {
      key: 'spend',
      header: 'YTD Spend',
      align: 'right',
      render: (v) => (
        <span className="font-mono font-medium text-slate-900 tabular-nums">
          {formatCurrency(v.totalSpend)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <StatusBadge status={v.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (v) => (
        <div className="inline-flex items-center gap-1.5">
          {v.status === 'Under Review' && (
            <button
              type="button"
              onClick={() => updateVendor(v.id, { status: 'Active' })}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Approve</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditModal(v)}
            aria-label={`Edit ${v.name}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(v)}
            aria-label={`Delete ${v.name}`}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DataTable
        data={filteredVendors}
        columns={columns}
        keyExtractor={(v) => v.id}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search vendor, ID, category, or contact..."
        filterOptions={['All', 'Active', 'Under Review', 'Suspended']}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        emptyTitle="No registered vendors found"
        emptyDescription="Vendors appear here once they register via the Vendor Portal. You can review, approve, update, or remove supplier accounts here."
        emptyAction={
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
            }}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Clear Filters
          </button>
        }
      />

      {/* Manage / Edit Existing Vendor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVendor ? `Manage Vendor · ${editingVendor.id}` : 'Manage Vendor'}
        subtitle="Update supplier approval status, payment terms, and contact details."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name</label>
              <input
                type="text"
                required
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tax ID / EIN</label>
              <input
                type="text"
                required
                value={form.taxId}
                onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Terms</label>
              <select
                value={form.paymentTerms}
                onChange={(e) =>
                  setForm({ ...form, paymentTerms: e.target.value as Vendor['paymentTerms'] })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 45">Net 45</option>
                <option value="Net 60">Net 60</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Account Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as VendorStatus })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Under Review">Under Review</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Headquarters Address</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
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
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Save Vendor Changes
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteVendor(deleteTarget.id)}
        title="Delete Vendor Record"
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.id}) from the approved supplier directory? Historical purchase orders and invoices will remain archived for audit compliance.`}
        confirmLabel="Delete Vendor"
      />
    </div>
  );
};
