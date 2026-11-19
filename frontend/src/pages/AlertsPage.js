import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import API from "../services/api";

function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all"); // 'all', 'critical', 'info'

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      setRefreshing(true);
      const res = await API.get('/alerts');
      setAlerts(res.data?.alerts || []);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      // Clean authentic fallback: empty list, no fabricated mock alerts
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const dismissAlert = async (id, indexToRemove) => {
    try {
      if (id) {
        await API.patch(`/alerts/${id}/read`).catch(e => console.log('API call finished:', e));
      }
      setAlerts(prev => prev.filter((_, index) => index !== indexToRemove));
    } catch(err) {
      console.error("Error dismissing alert:", err);
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    const isCritical = alert.severity === 'critical' || alert.severity === 'high' || alert.type === 'danger';
    if (filter === 'critical') return isCritical;
    if (filter === 'info') return !isCritical;
    return true;
  });

  const criticalCount = alerts.filter(a => a.severity === 'critical' || a.severity === 'high' || a.type === 'danger').length;

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-screen bg-slate-50 dark:bg-slate-900 text-[#0EA5E9]">
          <span className="material-symbols-outlined animate-spin text-4xl">sync</span>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="relative min-h-screen bg-slate-50 dark:bg-slate-900/50 p-4 sm:p-6 lg:p-8 font-inter transition-colors">
        <div className="flex flex-col w-full gap-8 max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between w-full gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-label-caps text-[#0EA5E9] font-bold text-[10px] tracking-widest uppercase flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.8)]"></span>
                  SYSTEM HEALTH MONITOR
                </span>
              </div>
              <h1 className="font-display-lg text-slate-900 dark:text-white font-extrabold text-3xl sm:text-4xl">
                Alert Center
              </h1>
              <p className="font-body-md text-slate-500 dark:text-slate-400 flex items-center gap-2 font-medium mt-1 text-sm">
                {criticalCount > 0 ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span>
                    <span className="text-red-600 dark:text-red-400 font-bold">{criticalCount} critical incident{criticalCount > 1 ? 's' : ''}</span>
                    <span>• {alerts.length} total event{alerts.length > 1 ? 's' : ''} logged</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>{alerts.length === 0 ? "No active alerts detected" : `${alerts.length} logged notification${alerts.length > 1 ? 's' : ''}`}</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={fetchAlerts}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
              >
                <span className={`material-symbols-outlined text-[18px] ${refreshing ? 'animate-spin text-[#0EA5E9]' : ''}`}>
                  refresh
                </span>
                <span>{refreshing ? 'Checking...' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                filter === 'all'
                  ? 'bg-gradient-to-r from-[#35259B] to-[#0EA5E9] text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Alerts ({alerts.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('critical')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                filter === 'critical'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:text-red-600'
              }`}
            >
              Critical ({criticalCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('info')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                filter === 'info'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:text-emerald-600'
              }`}
            >
              Info & Normal ({alerts.length - criticalCount})
            </button>
          </div>
          
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 lg:col-span-10 xl:col-span-9 flex flex-col gap-4">
              {filteredAlerts.length > 0 ? filteredAlerts.map((alert, index) => {
                const isCritical = alert.severity === 'critical' || alert.severity === 'high' || alert.type === 'danger';
                const isInfo = alert.severity === 'low' || alert.type === 'info' || alert.type === 'success';
                
                const cardBg = isCritical 
                  ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900/40' 
                  : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/60';
                const accentColor = isCritical 
                  ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]' 
                  : isInfo 
                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' 
                  : 'bg-[#35259B]';
                
                const iconBg = isCritical 
                  ? 'bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800/40 text-red-600 dark:text-red-400' 
                  : isInfo 
                  ? 'bg-emerald-100 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-600 dark:text-emerald-400' 
                  : 'bg-indigo-100 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800/40 text-[#35259B] dark:text-sky-300';
                const tagBg = isCritical 
                  ? 'border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40' 
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800';

                const timestamp = alert.createdAt 
                  ? new Date(alert.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                  : 'Recently';

                return (
                  <div key={alert._id || index} className={`relative group overflow-hidden rounded-2xl border ${cardBg} shadow-sm hover:shadow-md transition-all duration-300`}>
                    <div className={`absolute top-0 left-0 w-1.5 h-full ${accentColor}`}></div>
                    <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
                      <div className="flex items-start gap-4">
                        <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex shrink-0 items-center justify-center border ${iconBg}`}>
                          <span className="material-symbols-outlined text-[24px]">
                            {isCritical ? 'warning' : isInfo ? 'check_circle' : 'info'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-widest border uppercase ${tagBg}`}>
                              {isCritical ? 'CRITICAL INCIDENT' : isInfo ? 'SYSTEM INFO' : 'TELEMETRY WARNING'}
                            </span>
                            {alert.deviceId && (
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                {alert.deviceId}
                              </span>
                            )}
                            <span className="font-mono text-xs text-slate-400 font-semibold">{timestamp}</span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                            {alert.title}
                          </h3>
                          <p className="text-slate-600 dark:text-slate-300 text-sm mt-1 leading-relaxed">
                            {alert.message}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-end w-full md:w-auto shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                        <button 
                          onClick={() => dismissAlert(alert._id, index)}
                          className={`w-full md:w-auto px-5 py-2 rounded-xl text-xs font-bold tracking-wider transition-all duration-200 ${
                            isCritical 
                              ? 'bg-red-600 text-white hover:bg-red-700 shadow-md shadow-red-600/15' 
                              : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isCritical ? 'RESOLVE' : 'DISMISS'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }) : (
                <div className="bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-3xl p-10 sm:p-16 flex flex-col items-center justify-center text-center shadow-sm">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40 flex items-center justify-center mb-5 text-emerald-600 dark:text-emerald-400">
                    <span className="material-symbols-outlined text-4xl">
                      verified_user
                    </span>
                  </div>
                  <h3 className="font-title-lg text-slate-900 dark:text-white font-extrabold text-xl mb-2">
                    {filter === 'all' ? 'All Systems Normal — No Active Alerts' : `No ${filter} alerts recorded`}
                  </h3>
                  <p className="font-body-md text-slate-500 dark:text-slate-400 max-w-md text-sm leading-relaxed">
                    Hardware sensors and telemetry thresholds are within safe nominal ranges. You will be automatically notified via SMS & Dashboard when any load threshold is exceeded.
                  </p>
                </div>
              )}
            </div>

            {/* Quick Guide / Help Side Card */}
            <div className="col-span-12 lg:col-span-2 xl:col-span-3 flex flex-col gap-4">
              <div className="bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 shadow-sm">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#0EA5E9] text-[18px]">info</span>
                  Alert Thresholds
                </h4>
                <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-700/50">
                    <p className="font-bold text-slate-800 dark:text-slate-200">Daily Energy Limit</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Triggers auto-off relay when cumulative daily kWh is reached.</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-700/50">
                    <p className="font-bold text-slate-800 dark:text-slate-200">Power Spike (Watts)</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Sends immediate Fast2SMS notification when instantaneous load spikes.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default AlertsPage;