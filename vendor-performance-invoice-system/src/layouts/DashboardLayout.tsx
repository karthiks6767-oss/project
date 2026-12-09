import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Building2,
  ClipboardCheck,
  CreditCard,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareCode,
  PackageCheck,
  Scale,
  ShoppingCart,
  Truck,
  UserCircle2,
  X,
} from 'lucide-react';
import { useProcurement } from '../services/ProcurementContext';
import { BrandLogo } from '../components/BrandLogo';
import { UserRole } from '../data/types';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BUYER_NAV: NavItem[] = [
  { label: 'Dashboard Overview', to: '/buyer/overview', icon: LayoutDashboard },
  { label: 'Vendor Management', to: '/buyer/vendors', icon: Building2 },
  { label: 'Purchase Orders', to: '/buyer/purchase-orders', icon: ShoppingCart },
  { label: 'Delivery Tracking', to: '/buyer/deliveries', icon: Truck },
  { label: 'Goods Receipt & QA', to: '/buyer/goods-receipt', icon: ClipboardCheck },
  { label: 'Vendor Performance', to: '/buyer/performance', icon: Award },
  { label: 'Vendor Comparison', to: '/buyer/vendor-comparison', icon: Scale },
  { label: 'Invoice Management', to: '/buyer/invoices', icon: FileText },
  { label: 'Payment Management', to: '/buyer/payments', icon: CreditCard },
  { label: 'Reports & Analytics', to: '/buyer/analytics', icon: BarChart3 },
];

const VENDOR_NAV: NavItem[] = [
  { label: 'Dashboard Overview', to: '/vendor/overview', icon: LayoutDashboard },
  { label: 'My Profile', to: '/vendor/profile', icon: UserCircle2 },
  { label: 'Purchase Orders', to: '/vendor/purchase-orders', icon: ShoppingCart },
  { label: 'Order Response', to: '/vendor/order-response', icon: MessageSquareCode },
  { label: 'Delivery Updates', to: '/vendor/deliveries', icon: PackageCheck },
  { label: 'Invoice Submission', to: '/vendor/invoice-submit', icon: FilePlus2 },
  { label: 'Invoice History', to: '/vendor/invoices', icon: History },
  { label: 'Payment Tracking', to: '/vendor/payments', icon: CreditCard },
  { label: 'Performance Overview', to: '/vendor/performance', icon: FileSpreadsheet },
  { label: 'Vendor Comparison', to: '/vendor/comparison', icon: Scale },
];

export const DashboardLayout: React.FC<{ role: UserRole }> = ({ role }) => {
  const { user, vendors, switchDemoRole, selectVendorWorkspace, logout } = useProcurement();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = role === 'buyer' ? BUYER_NAV : VENDOR_NAV;
  const activeItem = navItems.find((item) => location.pathname === item.to) || navItems[0];

  const handleRoleSwitch = () => {
    const nextRole: UserRole = role === 'buyer' ? 'vendor' : 'buyer';
    switchDemoRole(nextRole);
    navigate(nextRole === 'buyer' ? '/buyer/overview' : '/vendor/overview');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800/90 px-5 py-4">
        <BrandLogo variant="light" />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-2 text-xs font-medium text-slate-400">
          {role === 'buyer' ? 'Buyer Procurement Portal' : 'Vendor Partner Portal'}
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Primary Sidebar">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/90 p-4 space-y-2">
        {role === 'vendor' && vendors.length > 1 && (
          <div className="pb-1">
            <label
              htmlFor="active-vendor-select"
              className="block px-1 pb-1 text-[11px] font-medium text-slate-400"
            >
              Active Vendor Account
            </label>
            <select
              id="active-vendor-select"
              value={user?.vendorId || vendors[0]?.id || ''}
              onChange={(e) => selectVendorWorkspace(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-blue-500 focus:outline-none"
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <button
          type="button"
          onClick={handleRoleSwitch}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
        >
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Switch to {role === 'buyer' ? 'Vendor' : 'Buyer'} View</span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Navy Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{role === 'buyer' ? 'Buyer Portal' : 'Vendor Portal'}</span>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-slate-800 truncate">{activeItem.label}</span>
              </div>
              <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <img
                src={user?.avatar}
                alt={user?.name || 'User portrait'}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-slate-200 bg-slate-100"
              />
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                  {user?.name}
                </p>
                <p className="text-[11px] text-slate-500 whitespace-nowrap">
                  {user?.organization}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 bg-white/60 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
