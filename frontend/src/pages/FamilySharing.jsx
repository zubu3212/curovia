import { useDisplayPreferences } from '../context/DisplayPreferences';
import { displayLabel, displayPlanTitle } from '../displayLabels';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  UserPlus,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Eye,
  Edit,
  ArrowRight,
} from 'lucide-react';

export default function FamilySharing() {
  const { t } = useDisplayPreferences();
  const { role, user } = useAuth();
  const [permissions, setPermissions] = useState([]);
  const [accessiblePlans, setAccessiblePlans] = useState([]);
  const [emailOrUsername, setEmailOrUsername] = useState('family_fatima');
  const [relationship, setRelationship] = useState('মেয়ে');
  const [permissionLevel, setPermissionLevel] = useState('CAN_UPDATE_TASKS');
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (role === 'PATIENT' || role === 'ADMIN') {
        const res = await client.get('/api/family/permissions');
        if (res.success) setPermissions(res.data);
      }
      if (role === 'FAMILY_MEMBER' || role === 'ADMIN') {
        const plansRes = await client.get('/api/family/accessible-plans');
        if (plansRes.success) setAccessiblePlans(plansRes.data);
      }
    } catch (e) {
      console.error('Failed to load family permissions', e);
    } finally {
      setLoading(false);
    }
  };

  const handleGrantPermission = async (e) => {
    e.preventDefault();
    setInviting(true);
    setMessage('');
    setError('');

    try {
      const res = await client.post('/api/family/share', {
        familyUserEmailOrUsername: emailOrUsername,
        relationship,
        permissionLevel,
      });

      if (res.success) {
        setMessage(t(`${emailOrUsername} (${displayLabel(t, relationship)})-কে অনুমতি দেওয়া হয়েছে।`,
          `${emailOrUsername} (${displayLabel(t, relationship)}) now has access.`));
        setEmailOrUsername('');
        fetchData();
      }
    } catch (err) {
      setError(t("অনুমোদন প্রদান করা সম্ভব হয়নি", "Could not grant access"));
    } finally {
      setInviting(false);
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm(t("আপনি কি এই সদস্যের অনুমতি বাতিল করতে চান?", "Revoke access for this member?"))) return;
    try {
      const res = await client.delete(`/api/family/permissions/${id}`);
      if (res.success) {
        fetchData();
      }
    } catch (e) {
      alert(t("অনুমতি বাতিল করা যায়নি", "Could not revoke access"));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t("পরিবারের সাথে শেয়ার", "Family sharing")}</h1>
      </div>

      {message && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Patient View: Invite & Manage Family */}
      {(role === 'PATIENT' || role === 'ADMIN') && (
        <div className="space-y-6">
          {/* Invite Form */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <h3 className="font-bold text-slate-900 text-base mb-1 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-teal-600" />
              <span>{t("সদস্যকে অনুমতি দিন", "Grant access")}</span>
            </h3>
            <form onSubmit={handleGrantPermission} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t("সদস্যের ইউজারনেম বা ইমেইল", "Member’s username or email")}
                </label>
                <input
                  type="text"
                  required
                  value={emailOrUsername}
                  onChange={(e) => setEmailOrUsername(e.target.value)}
                  placeholder={t("যেমন: family_fatima", "e.g. family_fatima")}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t("সম্পর্ক", "Relationship")}</label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="মেয়ে">{t("মেয়ে", "Daughter")}</option>
                  <option value="ছেলে">{t("ছেলে", "Son")}</option>
                  <option value="স্বামী/স্ত্রী">{t("স্বামী / স্ত্রী", "Spouse")}</option>
                  <option value="ভাই/বোন">{t("ভাই / বোন", "Sibling")}</option>
                  <option value="কেয়ারগিভার">{t("কেয়ারগিভার / নার্স", "Caregiver or nurse")}</option>
                  <option value="অন্যান্য">{t("অন্যান্য আত্মীয়", "Other relative")}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t("অনুমোদনের স্তর", "Access level")}</label>
                <select
                  value={permissionLevel}
                  onChange={(e) => setPermissionLevel(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="CAN_UPDATE_TASKS">{t("টাস্ক দেখা ও আপডেট করা", "View and update tasks")}</option>
                  <option value="READ_ONLY">{t("শুধু দেখার অনুমতি", "View only")}</option>
                  <option value="FULL_ACCESS">{t("সম্পূর্ণ কেয়ার অ্যাক্সেস", "Full care access")}</option>
                </select>
              </div>

              <div className="sm:col-span-3 pt-2">
                <button
                  type="submit"
                  disabled={inviting || !emailOrUsername}
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{inviting ? t("অনুমোদন দেওয়া হচ্ছে...", "Granting access…") : t("সদস্য যুক্ত করুন", "Add member")}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Active Family Members Table */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">{t("অনুমোদিত সদস্য", "Approved members")}</h3>
            {permissions.length === 0 ? (
              <p className="text-xs text-slate-400">{t("বর্তমানে কোনো সদস্যকে অনুমতি দেওয়া হয়নি।", "No family members have access yet.")}</p>
            ) : (
              <div className="space-y-3">
                {permissions.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
                        {p.familyUser?.fullName?.charAt(0) || 'F'}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{p.familyUser?.fullName}</span>
                        <span className="text-slate-500">
                          {displayLabel(t, p.relationship)} • {p.familyUser?.email}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="text-[10px] font-bold bg-teal-100 text-teal-800 px-2.5 py-1 rounded-full">
                        {p.permissionLevel === 'CAN_UPDATE_TASKS' ? t("টাস্ক আপডেট সুবিধা", "Can update tasks") : t("শুধুমাত্র দর্শন", "View only")}
                      </span>
                      <button
                        onClick={() => handleRevoke(p.id)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                        title={t("অনুমতি প্রত্যাহার করুন", "Revoke access")}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Family Member View: Accessible Care Plans */}
      {(role === 'FAMILY_MEMBER' || role === 'ADMIN') && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-base">{t("শেয়ার করা প্ল্যান", "Shared plans")}</h3>

          {accessiblePlans.length === 0 ? (
            <p className="text-xs text-slate-400">{t("এখনো কোনো রোগীর প্ল্যান শেয়ার করা হয়নি।", "No care plans have been shared with you.")}</p>
          ) : (
            <div className="space-y-3">
              {accessiblePlans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">{displayPlanTitle(t, plan)}</span>
                    <span className="text-slate-500">
                      {t("রোগী:", "Patient:")}{" "}{plan.patient?.fullName}{" "}{t("• মোট আনুমানিক খরচ: ৳", "• Estimated total cost: ৳")}{Number(plan.totalEstimatedCost).toLocaleString(t("bn-BD", "en-BD"))}
                    </span>
                  </div>
                  <Link
                    to="/tasks"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 shadow-xs"
                  >
                    <span>{t("টাস্ক দেখুন ও আপডেট করুন", "View tasks")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
