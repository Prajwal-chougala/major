import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../services/api";

function ProfilePage() {
  const getStoredUser = () => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  };

  const storedUser = getStoredUser();
  const [profile, setProfile] = useState({ 
    name: storedUser.name || "", 
    email: storedUser.email || "", 
    mobile: storedUser.mobile || storedUser.mobileNumber || "",
    role: storedUser.role || "user",
    ratePerKWh: storedUser.ratePerKWh || 8,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    API.get("/settings")
      .then((res) => {
        if (!active) return;
        const u = res.data?.user || {};
        setProfile({
          name: u.name || storedUser.name || "",
          email: u.email || storedUser.email || "",
          mobile: u.mobile || storedUser.mobile || storedUser.mobileNumber || "",
          role: u.role || storedUser.role || "user",
          ratePerKWh: u.ratePerKWh ?? res.data?.ratePerKWh ?? storedUser.ratePerKWh ?? 8,
        });
      })
      .catch((err) => {
        console.error("Could not fetch user profile:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await API.put("/settings/profile", {
        name: profile.name.trim(),
        mobile: profile.mobile.trim(),
      });
      const updatedUser = res.data?.user || {};
      setProfile(prev => ({ ...prev, ...updatedUser }));
      
      try {
        const cached = JSON.parse(localStorage.getItem("user") || "{}");
        localStorage.setItem("user", JSON.stringify({ ...cached, ...updatedUser }));
      } catch (err) {
        console.error("Error updating cached user:", err);
      }

      setFeedback({ type: "success", message: res.data?.message || "Profile updated successfully." });
    } catch (err) {
      console.error("Error saving profile:", err);
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Failed to update profile settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="relative bg-slate-50 dark:bg-slate-900/50 min-h-screen p-4 sm:p-6 lg:p-8 font-inter transition-colors">
        <div className="flex flex-col w-full max-w-4xl mx-auto space-y-6 sm:space-y-8">
          
          <header>
            <span className="font-label-caps text-[#0EA5E9] font-bold text-[10px] tracking-widest uppercase flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse"></span>
              ACCOUNT IDENTITY
            </span>
            <h1 className="font-display-lg text-slate-900 dark:text-white font-extrabold text-3xl sm:text-4xl">
              User Profile
            </h1>
            <p className="font-body-md text-slate-500 dark:text-slate-400 font-medium text-xs sm:text-sm mt-1">
              Manage personal details, notification mobile number, and system role
            </p>
          </header>

          {feedback && (
            <div
              role="status"
              className={`rounded-2xl border p-4 text-sm flex items-center gap-3 ${
                feedback.type === "error"
                  ? "border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400"
                  : "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
              }`}
            >
              <span className="material-symbols-outlined text-lg">
                {feedback.type === "error" ? "error" : "check_circle"}
              </span>
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* User Profile Card */}
            <div className="md:col-span-12 flex flex-col gap-6">
              <div className="bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col">
                
                {/* Avatar and user header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-100 dark:border-slate-700/60">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#35259B] to-[#0EA5E9] text-white flex items-center justify-center text-2xl font-extrabold shadow-md shadow-sky-500/10">
                      {profile?.name ? profile.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                        {profile?.name || 'Authorized User'}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="px-2.5 py-0.5 inline-block bg-sky-50 dark:bg-sky-950/40 text-[#0EA5E9] border border-sky-100 dark:border-sky-900/50 rounded font-bold text-[10px] uppercase tracking-wider">
                          {profile.role === "admin" ? "ADMINISTRATOR" : "STANDARD OPERATOR"}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{profile.email}</span>
                      </div>
                    </div>
                  </div>

                  <Link 
                    to="/settings"
                    className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">settings</span>
                    <span>System Settings</span>
                  </Link>
                </div>

                <form onSubmit={handleSave} className="flex flex-col gap-5">
                  <h3 className="font-headline-md text-slate-900 dark:text-white font-bold text-base sm:text-lg flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#0EA5E9]">manage_accounts</span>
                    Edit Profile Credentials
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">
                        FULL NAME *
                      </label>
                      <input 
                        type="text" 
                        required 
                        minLength={2} 
                        value={profile.name} 
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })} 
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all text-sm"
                        placeholder="Your full name"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">
                        EMAIL ADDRESS (FIXED)
                      </label>
                      <input 
                        type="email" 
                        disabled 
                        value={profile.email} 
                        className="w-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-500 dark:text-slate-400 outline-none text-sm cursor-not-allowed font-mono"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">
                        MOBILE NUMBER (FOR FAST2SMS ALERTS)
                      </label>
                      <input 
                        type="tel" 
                        value={profile.mobile} 
                        onChange={(e) => setProfile({ ...profile, mobile: e.target.value })} 
                        placeholder="10 digits (e.g. 9876543210) or +91" 
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all text-sm font-mono"
                      />
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                        Used for urgent power spike alerts and critical load threshold warnings dispatched via Fast2SMS.
                      </p>
                    </div>

                    <div className="sm:col-span-2 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 flex items-center justify-center text-[#0EA5E9]">
                          <span className="material-symbols-outlined text-[20px]">currency_rupee</span>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-white">
                            Electricity Tariff Rate
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Active rate used across Dashboard, Analytics, and Billing: <strong className="text-[#0EA5E9] font-mono">₹{profile.ratePerKWh || 8} / kWh</strong>
                          </div>
                        </div>
                      </div>
                      <Link
                        to="/settings"
                        className="self-start sm:self-auto px-3.5 py-1.5 rounded-lg border border-[#0EA5E9]/40 text-[#0EA5E9] font-bold text-xs hover:bg-sky-50 dark:hover:bg-sky-950/30 transition-colors"
                      >
                        Change Rate
                      </Link>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-6 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-xs text-slate-400">
                      Changes update immediately across the current session.
                    </span>
                    <button
                      type="submit"
                      disabled={saving || loading}
                      className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#35259B] to-[#0EA5E9] text-white font-bold text-xs tracking-wider uppercase shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all duration-300 active:scale-95 disabled:opacity-60 flex items-center gap-2"
                    >
                      {saving ? (
                        <>
                          <span className="material-symbols-outlined animate-spin text-[16px]">sync</span>
                          <span>SAVING...</span>
                        </>
                      ) : (
                        <span>SAVE PROFILE</span>
                      )}
                    </button>
                  </div>
                </form>

              </div>
            </div>
            
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default ProfilePage;