import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { UserRole } from '../../data/types';
import { useProcurement } from '../../services/ProcurementContext';

interface UnauthorizedPageProps {
  requiredRole?: UserRole;
  attemptedPath?: string;
}

export const UnauthorizedPage: React.FC<UnauthorizedPageProps> = ({
  requiredRole,
  attemptedPath,
}) => {
  const { user, logout } = useProcurement();
  const navigate = useNavigate();

  const homePath = user?.role === 'vendor' ? '/vendor/overview' : '/buyer/overview';

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-200">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold text-red-600">
            403 · Protected Resource
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Access Not Authorized
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Your active session is authorized as{' '}
            <span className="font-semibold text-slate-900">
              {user?.role === 'buyer' ? 'Buyer' : 'Vendor'} ({user?.email})
            </span>
            .{' '}
            {requiredRole
              ? `Accessing ${attemptedPath || 'this page'} requires ${
                  requiredRole === 'buyer' ? 'Buyer' : 'Vendor'
                } portal authorization.`
              : 'You do not have permission to open this protected page.'}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center pt-2">
          <button
            type="button"
            onClick={() => navigate(homePath)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              Return to {user?.role === 'vendor' ? 'Vendor' : 'Buyer'} Dashboard
            </span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign In with Different Role</span>
          </button>
        </div>
      </div>
    </div>
  );
};
