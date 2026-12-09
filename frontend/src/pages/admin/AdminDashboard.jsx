import { useDisplayPreferences } from '../../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import {
  LayoutDashboard,
  Users,
  Building2,
  Layers,
  DollarSign,
  Activity,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default function AdminDashboard() {
  const { t } = useDisplayPreferences();
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const metricsRes = await client.get('/api/admin/metrics');
      if (metricsRes.success) setMetrics(metricsRes.data);

      const usersRes = await client.get('/api/admin/users');
      if (usersRes.success) setUsers(usersRes.data);
    } catch (e) {
      console.error('Failed to load admin data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId) => {
    try {
      const res = await client.patch(`/api/admin/users/${userId}/toggle-status`);
      if (res.success) {
        fetchAdminData();
      }
    } catch (e) {
      alert(t("ইউজার স্ট্যাটাস পরিবর্তন করতে ব্যর্থ হয়েছে", "Could not update the user status."));
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center space-y-2">
        <Sparkles className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
        <p className="text-xs text-slate-500">{t("সিস্টেম অ্যাডমিনিস্ট্রেশন মেট্রিক্স লোড হচ্ছে...", "Loading administration metrics…")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("অ্যাডমিন ড্যাশবোর্ড", "Admin dashboard")}</h1>
        </div>

        {/* Quick Management Links */}
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/providers"
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold shadow-xs"
          >
            {t("সেন্টার পরিচালনা", "Manage centers")}
          </Link>
          <Link
            to="/admin/services"
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold shadow-xs"
          >
            {t("টেস্ট ক্যাটালগ", "Test catalog")}
          </Link>
          <Link
            to="/admin/prices"
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-xs"
          >
            {t("মূল্য তালিকা পরিচালনা", "Manage prices")}
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("মোট ব্যবহারকারী", "Total users")}</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">{metrics.totalUsers}</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("ভেরিফাইড সেন্টার", "Verified centers")}</span>
            <span className="text-2xl font-black text-teal-700 block mt-1">{metrics.verifiedProviders}</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("টেস্ট ক্যাটালগ", "Test catalog")}</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">{metrics.diagnosticServicesCatalog}</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("কেয়ার প্ল্যান", "Care plans")}</span>
            <span className="text-2xl font-black text-emerald-600 block mt-1">{metrics.totalCarePlans}</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("প্রেসক্রিপশন", "Prescriptions")}</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">{metrics.totalPrescriptions}</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">{t("কেয়ার টাস্ক", "Care tasks")}</span>
            <span className="text-2xl font-black text-teal-800 block mt-1">{metrics.totalTasks}</span>
          </div>
        </div>
      )}


      {/* User Management Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">{t("ব্যবহারকারী", "Users")}</h3>
          <span className="text-xs text-slate-500">{users.length}{" "}{t("টি অ্যাকাউন্ট", "accounts")}</span>
        </div>

        <div className="care-table-container overflow-x-auto">
          <table role="table" className="care-adaptive-table w-full text-left text-xs">
            <thead role="rowgroup">
              <tr role="row" className="border-b border-slate-200 text-slate-400 uppercase font-semibold">
                <th role="columnheader" className="py-2.5 px-3">{t("ব্যবহারকারী", "Users")}</th>
                <th role="columnheader" className="py-2.5 px-3">{t("ইমেইল", "Email")}</th>
                <th role="columnheader" className="py-2.5 px-3">{t("ভূমিকা / রোল", "Role")}</th>
                <th role="columnheader" className="py-2.5 px-3">{t("স্ট্যাটাস", "Status")}</th>
                <th role="columnheader" className="py-2.5 px-3 text-right">{t("পদক্ষেপ", "Actions")}</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr role="row" key={u.id} className="hover:bg-slate-50/80 transition-colors">
                  <td role="cell" className="py-3 px-3">
                    <span className="care-mobile-cell-label" aria-hidden="true">{t("ব্যবহারকারী", "Users")}</span>
                    <div className="care-table-value">
                      <span className="font-bold text-slate-900 block">{u.fullName}</span>
                      <span className="text-[11px] text-slate-400">@{u.username}</span>
                    </div>
                  </td>
                  <td role="cell" className="py-3 px-3 text-slate-600">
                    <span className="care-mobile-cell-label" aria-hidden="true">{t("ইমেইল", "Email")}</span>
                    <div className="care-table-value">
                      {u.email}
                    </div>
                  </td>
                  <td role="cell" className="py-3 px-3">
                    <span className="care-mobile-cell-label" aria-hidden="true">{t("ভূমিকা / রোল", "Role")}</span>
                    <div className="care-table-value">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.role === 'ADMIN'
                            ? 'bg-slate-800 text-white'
                            : u.role === 'FAMILY_MEMBER'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {u.role === 'PATIENT' ? t("রোগী", "Patient") : u.role === 'FAMILY_MEMBER' ? t("পরিবার", "Family") : t("অ্যাডমিন", "Administrator")}
                      </span>
                    </div>
                  </td>
                  <td role="cell" className="py-3 px-3">
                    <span className="care-mobile-cell-label" aria-hidden="true">{t("স্ট্যাটাস", "Status")}</span>
                    <div className="care-table-value">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{u.isActive ? t("সক্রিয়", "Active") : t("নিষ্ক্রিয়", "Inactive")}</span>
                      </span>
                    </div>
                  </td>
                  <td role="cell" className="py-3 px-3 text-right">
                    <span className="care-mobile-cell-label" aria-hidden="true">{t("পদক্ষেপ", "Actions")}</span>
                    <div className="care-table-value">
                      <button
                        onClick={() => handleToggleUserStatus(u.id)}
                        className="text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline"
                      >
                        {u.isActive ? t("নিষ্ক্রিয় করুন", "Deactivate") : t("সক্রিয় করুন", "Activate")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}