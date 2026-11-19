import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../services/api";
import Graph from "../components/Graph";

// Full gauge circumference for r=54: 2π×54 ≈ 339.29
// Visible arc is 3/4 of that: 251
const GAUGE_ARC = 251;
const GAUGE_TOTAL = 339.29;
// Max capacity scale for residential load visualization
const MAX_CAPACITY_KW = 20;

function Dashboard() {
  const navigate = useNavigate();
  const [insights, setInsights] = useState(null);
  const [cost, setCost] = useState(null);
  const [chartHistory, setChartHistory] = useState([]);
  const [devices, setDevices] = useState([]);
  const [deviceCounts, setDeviceCounts] = useState({ active: 0, offline: 0, total: 0, hardware: 0 });
  const [togglingIds, setTogglingIds] = useState({});
  const togglingRef = useRef({});
  const [loading, setLoading] = useState(true);
  const [editingThresholdDevice, setEditingThresholdDevice] = useState(null);
  const [thresholdInput, setThresholdInput] = useState('');

  useEffect(() => {
    // Initial load: fetch real chart history
    const initChart = async () => {
      try {
        const chartRes = await API.get('/power/chart');
        if (chartRes.data?.data?.length > 0) {
          const chartData = chartRes.data.data.map(item => ({
            timestamp: new Date(item.timestamp).getTime(),
            power: item.powerW !== undefined ? Number(item.powerW) : Number(item.power || 0) * 1000,
            energy: Number(item.energyKWh || 0),
          }));
          setChartHistory(chartData.slice(-30));
        }
      } catch (e) {
        // will build chart from live polling
      }
    };

    initChart();
    fetchAll();
    const interval = setInterval(fetchAll, 4000);
    return () => clearInterval(interval);
  }, []);

  const fetchAll = async () => {
    try {
      const dashboardRes = await API.get('/dashboard').catch(() => ({
        data: { totalEnergyKWh: 0, currentPowerKW: 0, estimatedCost: 0, peakPowerKW: 0, devices: [], activeDevices: 0, totalDevices: 0, offlineDevices: 0 }
      }));

      const data = dashboardRes.data;

      setInsights({
        totalPower: (data?.currentPowerKW || 0) * 1000,
        highestPower: (data?.peakPowerKW || 0) * 1000,
        totalEnergyKWh: data?.totalEnergyKWh || 0,
        ratePerKWh: data?.ratePerKWh || 8,
      });

      setCost({ estimatedCost: data?.estimatedCost || 0 });

      setDeviceCounts({
        active: data?.activeDevices || 0,
        offline: data?.offlineDevices || 0,
        total: data?.totalDevices || 0,
        hardware: data?.hardwareOnline || 0,
      });

      const fetchedDevices = data?.devices || [];
      setDevices(prevDevices => {
        return fetchedDevices.map(d => {
          if (togglingRef.current[d.deviceId]) {
            const existing = prevDevices.find(p => p.deviceId === d.deviceId);
            return existing ? { ...d, powerState: existing.powerState } : d;
          }
          return d;
        });
      });

      // Append live telemetry point (power in W, energy in kWh)
      const now = Date.now();
      const latestPowerW = (data?.currentPowerKW || 0) * 1000;
      const latestEnergyKWh = data?.totalEnergyKWh || 0;
      setChartHistory(prev => {
        const point = { timestamp: now, power: latestPowerW, energy: latestEnergyKWh };
        if (prev.length === 0) return [point];
        const newHistory = [...prev, point];
        if (newHistory.length > 60) newHistory.shift();
        return newHistory;
      });

      setLoading(false);
    } catch (error) {
      console.error("Dashboard error:", error);
      setLoading(false);
    }
  };

  const handleSaveThreshold = async (e) => {
    e.preventDefault();
    if (!editingThresholdDevice) return;
    try {
      const val = Number(thresholdInput);
      await API.put(`/devices/${editingThresholdDevice.deviceId}`, { powerLimit: val });
      setDevices(prev => prev.map(d => d.deviceId === editingThresholdDevice.deviceId ? { ...d, powerLimit: val } : d));
      setEditingThresholdDevice(null);
    } catch (err) {
      console.error("Failed to update threshold", err);
      alert("Failed to update energy threshold.");
    }
  };

  const toggleDevice = async (deviceId, currentStatus) => {
    if (togglingRef.current[deviceId]) return;
    togglingRef.current[deviceId] = true;
    setTogglingIds(prev => ({ ...prev, [deviceId]: true }));

    const targetState = currentStatus === 'ON' ? 'OFF' : 'ON';

    setDevices(prev => prev.map(d =>
      d.deviceId === deviceId
        ? { ...d, powerState: targetState, currentPowerW: 0 }
        : d
    ));

    try {
      let res;
      if (currentStatus === 'ON') {
        res = await API.post(`/devices/${deviceId}/turn-off`);
      } else {
        res = await API.post(`/devices/${deviceId}/turn-on`);
      }

      if (res?.data?.device) {
        setDevices(prev => prev.map(d => d.deviceId === deviceId ? { ...d, ...res.data.device, powerState: res.data.device.powerState, currentPowerW: res.data.device.currentPowerW ?? 0 } : d));
      }
    } catch (e) {
      console.error("Failed to toggle device", e);
      setDevices(prev => prev.map(d =>
        d.deviceId === deviceId ? { ...d, powerState: currentStatus } : d
      ));
    } finally {
      delete togglingRef.current[deviceId];
      setTogglingIds(prev => {
        const next = { ...prev };
        delete next[deviceId];
        return next;
      });
    }
  };

  // Compute dynamic gauge arc fill
  const currentKW = insights?.totalPower ? insights.totalPower / 1000 : 0;
  const gaugeFill = Math.min((currentKW / MAX_CAPACITY_KW) * GAUGE_ARC, GAUGE_ARC);
  const gaugeEmpty = GAUGE_TOTAL - gaugeFill;
  const peakKW = insights?.highestPower ? insights.highestPower / 1000 : 0;

  const vsAvgPct = peakKW > 0 && currentKW > 0
    ? Math.round(((currentKW - peakKW * 0.75) / (peakKW * 0.75)) * 100)
    : null;

  const deviceIcons = ['mode_fan', 'ev_station', 'kitchen', 'ac_unit', 'water_heater', 'computer'];

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 text-[#0EA5E9]">
          <div className="flex flex-col items-center gap-3">
            <span className="material-symbols-outlined animate-spin text-4xl">sync</span>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Loading Telemetry...</span>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="bg-slate-50 dark:bg-slate-950 font-body-md text-slate-800 dark:text-slate-100 min-h-screen p-4 sm:p-6 lg:p-8 transition-colors duration-200">
        <div className="flex flex-col w-full gap-6 sm:gap-8 max-w-7xl mx-auto">

          {/* ── ESP32 Hardware Status Banner (when disconnected) ── */}
          {devices.length > 0 && deviceCounts.hardware === 0 && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-4 sm:p-5 text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <span className="material-symbols-outlined text-[24px]">sensors_off</span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-amber-900 dark:text-amber-200">
                      ESP32 Microcontroller Disconnected
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                      Hardware Offline
                    </span>
                  </div>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5 leading-relaxed">
                    No active telemetry received from the ESP32 hardware in the last 2 minutes. Live watts and PZEM-004T sensor streams are paused until the board reconnects to Wi-Fi.
                  </p>
                </div>
              </div>
              <Link
                to="/devices"
                className="self-start sm:self-auto px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shrink-0 flex items-center gap-1.5 shadow-sm"
              >
                <span>View Hardware Nodes</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>
          )}

          {/* ── Device Summary Bar ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* ESP32 Hardware Status */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm hover:shadow transition-all">
              <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                deviceCounts.hardware > 0 
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400' 
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400'
              }`}>
                <span className="material-symbols-outlined text-[22px]">
                  {deviceCounts.hardware > 0 ? 'sensors' : 'sensors_off'}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">ESP32 Hardware</div>
                <div className={`text-xl sm:text-2xl font-extrabold font-mono flex items-center gap-1.5 ${
                  deviceCounts.hardware > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                }`}>
                  {deviceCounts.hardware > 0 ? 'ONLINE' : 'OFFLINE'}
                </div>
                <div className="text-[10px] text-slate-400 font-medium">
                  {deviceCounts.hardware} of {deviceCounts.total} transmitting
                </div>
              </div>
            </div>

            {/* Active Loads (Powered ON in app) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm hover:shadow transition-all">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-800 flex items-center justify-center text-[#0EA5E9] flex-shrink-0">
                <span className="material-symbols-outlined text-[22px]">power</span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Active Loads</div>
                <div className="text-xl sm:text-2xl text-slate-900 dark:text-white font-extrabold font-mono">{deviceCounts.active}</div>
                <div className="text-[10px] text-slate-400 font-medium">Switched ON in app</div>
              </div>
            </div>

            {/* Standby Nodes */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm hover:shadow transition-all">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 flex-shrink-0">
                <span className="material-symbols-outlined text-[22px]">power_off</span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Standby Loads</div>
                <div className="text-xl sm:text-2xl text-slate-900 dark:text-white font-extrabold font-mono">{deviceCounts.offline}</div>
                <div className="text-[10px] text-slate-400 font-medium">Relay off in standby</div>
              </div>
            </div>

            {/* Total Registered */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm hover:shadow transition-all">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800 flex items-center justify-center text-[#35259B] dark:text-[#87CEEB] flex-shrink-0">
                <span className="material-symbols-outlined text-[22px]">devices</span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Total Registered</div>
                <div className="text-xl sm:text-2xl text-slate-900 dark:text-white font-extrabold font-mono">{deviceCounts.total}</div>
                <div className="text-[10px] text-slate-400 font-medium">Configured appliances</div>
              </div>
            </div>
          </div>

          {/* ── Top Row: Main Stats & Vis ── */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Col: Primary Energy Load */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-br from-[#35259B]/5 via-transparent to-[#0EA5E9]/5 opacity-60"></div>
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Current Grid Load
                      </h2>
                      <p className="font-mono text-xs text-slate-400 dark:text-slate-500 mt-0.5 uppercase tracking-wider font-semibold">
                        {deviceCounts.total > 0 ? `${deviceCounts.total} appliance${deviceCounts.total !== 1 ? 's' : ''} monitored` : 'No devices configured'}
                      </p>
                    </div>
                    <span className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-[#0EA5E9] border border-sky-100 dark:border-sky-800">
                      <span className="material-symbols-outlined text-[20px] animate-pulse">
                        sensors
                      </span>
                    </span>
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center relative py-2">
                    {/* Dynamic SVG Gauge */}
                    <svg className="w-44 h-44 sm:w-48 sm:h-48 transform -rotate-90" viewBox="0 0 120 120">
                      <defs>
                        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#35259B" />
                          <stop offset="50%" stopColor="#2143B8" />
                          <stop offset="100%" stopColor="#0EA5E9" />
                        </linearGradient>
                      </defs>
                      {/* Track */}
                      <circle
                        cx="60" cy="60" fill="none" r="54"
                        stroke="currentColor"
                        className="text-slate-100 dark:text-slate-800"
                        strokeDasharray={`${GAUGE_ARC} ${GAUGE_TOTAL}`}
                        strokeWidth="8.5"
                      />
                      {/* Fill - dynamic */}
                      <circle
                        cx="60" cy="60" fill="none" r="54"
                        stroke="url(#gaugeGrad)"
                        strokeDasharray={`${gaugeFill} ${gaugeEmpty}`}
                        strokeLinecap="round"
                        strokeWidth="8.5"
                        className="drop-shadow-[0_0_12px_rgba(14,165,233,0.35)] transition-all duration-1000"
                      />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <div className="text-3xl sm:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] font-mono">
                        {currentKW.toFixed(2)}
                        <span className="text-lg ml-1 font-bold text-slate-500 dark:text-slate-400 font-sans">kW</span>
                      </div>
                      {vsAvgPct !== null ? (
                        <div className={`mt-2 font-mono ${vsAvgPct >= 0 ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'} border px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider flex items-center gap-1 font-bold`}>
                          <span className="material-symbols-outlined text-[13px]">
                            {vsAvgPct >= 0 ? 'arrow_upward' : 'arrow_downward'}
                          </span>
                          {Math.abs(vsAvgPct)}% vs avg
                        </div>
                      ) : (
                        <div className="mt-2 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-mono font-bold">
                          {insights?.totalEnergyKWh?.toFixed(3) || '0.000'} kWh today
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Daily Peak & Cost Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-[#35259B]/30 transition-all">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">Daily Peak Draw</div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono flex items-baseline gap-1">
                    {peakKW.toFixed(2)}
                    <span className="text-xs text-slate-400 font-bold font-sans">kW</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Tariff: ₹{insights?.ratePerKWh || 8}/kWh
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-[#0EA5E9]/30 transition-all flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">Today's Cost</div>
                    <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                      ₹{Number(cost?.estimatedCost || 0).toFixed(2)}
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Est. 30 Days</span>
                    <span className="font-mono font-bold text-[#0EA5E9]">
                      ₹{((cost?.estimatedCost || 0) * 30).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Col: Visual Centerpiece & Interactive Live Chart */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* Spatial Holographic Hero Banner */}
              <div className="relative w-full h-56 sm:h-64 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm bg-slate-900">
                <img
                  alt="Smart Home Holographic Visualization"
                  className="w-full h-full object-cover opacity-80"
                  src="/smart-home-hologram.jpg"
                  onError={(e) => {
                    if (!e.target.dataset.triedFallback) {
                      e.target.dataset.triedFallback = 'true';
                      e.target.src = '/dashboard-hologram.jpg';
                    }
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"></div>
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-col sm:flex-row justify-between sm:items-end gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-sky-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span>
                      Real-time Spatial Mapping
                    </div>
                    <h3 className="text-lg sm:text-2xl font-extrabold text-white leading-tight">
                      Appliance Telemetry Stream
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 hidden sm:block">
                      Continuous hardware ingestion over encrypted REST and Wi-Fi
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/monitoring')}
                    className="px-4 py-2 bg-white/20 hover:bg-white text-white hover:text-slate-950 rounded-full backdrop-blur-md border border-white/30 transition-all text-xs font-bold uppercase tracking-wider flex items-center gap-2 w-fit shadow-lg active:scale-95"
                  >
                    <span>Full Telemetry</span>
                    <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                  </button>
                </div>
              </div>

              {/* Interactive Live Consumption Chart */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-sm flex-1">
                <Graph
                  data={chartHistory}
                  title="Live Grid Power Profile"
                  colorHex="#0EA5E9"
                  defaultMetric="power"
                />
              </div>
            </div>
          </section>

          {/* ── Bottom Row: Active Devices / Nodes ── */}
          <section className="flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-end border-b border-slate-200/80 dark:border-slate-800 pb-4 gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Connected Appliance Nodes
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Granular per-device relay control and real-time energy consumption
                </p>
              </div>
              <Link 
                to="/devices" 
                className="text-[#0EA5E9] hover:text-[#2143B8] dark:hover:text-sky-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1 transition-colors w-fit"
              >
                <span>Manage All Devices</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {devices.map((device, index) => {
                const energyThresholdKWh = device.powerLimit ? Number(device.powerLimit) : 0;
                const isOnline = !!(device.isOnline || device.status === 'online');
                const isRunning = device.powerState === 'ON';
                const currentWatts = isRunning && isOnline ? Number(device.currentPowerW || 0) : 0;
                const energyKWh = device.energyKWh || 0;
                const icon = deviceIcons[index % deviceIcons.length];
                const usagePct = energyThresholdKWh > 0 ? Math.min((energyKWh / energyThresholdKWh) * 100, 100) : 0;

                return (
                  <div 
                    key={device.deviceId} 
                    className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                          isRunning 
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-800 text-[#35259B] dark:text-[#87CEEB] shadow-sm' 
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}>
                          <span className="material-symbols-outlined text-[20px]">{icon}</span>
                        </div>

                        {/* Relay Switch */}
                        <label 
                          className={`relative inline-flex items-center ${
                            togglingIds[device.deviceId] ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                          }`}
                          title={`Click to turn ${isRunning ? 'OFF' : 'ON'}`}
                        >
                          <input
                            checked={isRunning}
                            disabled={!!togglingIds[device.deviceId]}
                            onChange={() => toggleDevice(device.deviceId, device.powerState)}
                            className="sr-only peer"
                            type="checkbox"
                            aria-label={`Toggle power for ${device.name}`}
                          />
                          <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-[#35259B] peer-checked:to-[#0EA5E9] shadow-inner border border-slate-300 dark:border-slate-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-base text-slate-900 dark:text-white truncate" title={device.name}>
                          {device.name}
                        </h4>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border flex items-center gap-1 shrink-0 ${
                          device.isOnline
                            ? 'border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                            : 'border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${device.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                          {device.isOnline ? 'ESP32 Live' : 'ESP32 Offline'}
                        </span>
                      </div>

                      {/* Real-time watts */}
                      <div className="flex items-baseline gap-1.5 mt-1 mb-1">
                        <span className={`font-mono text-xl font-extrabold ${isRunning ? 'text-[#0EA5E9]' : 'text-slate-400 dark:text-slate-600'}`}>
                          {isRunning ? currentWatts.toFixed(1) : '0.0'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">W</span>
                      </div>

                      {/* Offline notice when relay is turned on but hardware is disconnected */}
                      {device.powerState === "ON" && !device.isOnline && (
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1 mb-2">
                          <span className="material-symbols-outlined text-[13px]">sensors_off</span>
                          <span>ESP32 disconnected — live watts paused</span>
                        </p>
                      )}

                      {/* Energy + status row */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase">Today's Energy</div>
                          <div className="font-mono text-xs text-[#35259B] dark:text-[#87CEEB] font-bold">{energyKWh.toFixed(4)} kWh</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                          isRunning 
                            ? 'border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' 
                            : 'border-slate-200 dark:border-slate-700 text-slate-400 bg-slate-50 dark:bg-slate-800/40'
                        }`}>
                          {isRunning ? 'Active' : 'Standby'}
                        </span>
                      </div>
                    </div>

                    {/* Energy threshold bar */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 dark:text-slate-500 mb-1.5">
                        <span className="flex items-center gap-1 uppercase">
                          Limit
                          <button
                            type="button"
                            onClick={() => {
                              setEditingThresholdDevice(device);
                              setThresholdInput(device.powerLimit || 2.5);
                            }}
                            className="text-slate-400 hover:text-[#0EA5E9] transition-colors p-0.5 rounded"
                            title="Edit Energy Threshold"
                          >
                            <span className="material-symbols-outlined text-[13px]">tune</span>
                          </button>
                        </span>
                        {energyThresholdKWh > 0 ? (
                          <span className={usagePct >= 100 ? "text-red-500 font-bold font-mono" : "font-mono"}>
                            {energyKWh.toFixed(2)} / {energyThresholdKWh} kWh ({usagePct.toFixed(0)}%)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingThresholdDevice(device);
                              setThresholdInput(2.5);
                            }}
                            className="text-[#0EA5E9] hover:underline cursor-pointer"
                          >
                            Set Limit
                          </button>
                        )}
                      </div>
                      {energyThresholdKWh > 0 && (
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              usagePct >= 100 ? 'bg-red-500' : usagePct > 80 ? 'bg-amber-500' : 'bg-gradient-to-r from-[#35259B] to-[#0EA5E9]'
                            }`}
                            style={{ width: `${usagePct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add Device Card */}
              <Link 
                to="/devices" 
                className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-[#0EA5E9]/50 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all group flex flex-col justify-center items-center cursor-pointer shadow-xs min-h-[160px]"
              >
                <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:text-[#0EA5E9] group-hover:border-[#0EA5E9] group-hover:scale-105 transition-all mb-2.5">
                  <span className="material-symbols-outlined text-[24px]">add</span>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-hover:text-[#0EA5E9] transition-colors">
                  Add Appliance Node
                </span>
              </Link>
            </div>
          </section>

          {/* Edit Threshold Modal */}
          {editingThresholdDevice && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">Set Energy Threshold</h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{editingThresholdDevice.name}</p>
                  </div>
                  <button 
                    onClick={() => setEditingThresholdDevice(null)} 
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>
                <form onSubmit={handleSaveThreshold} className="flex flex-col gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2 tracking-wider uppercase">
                      Daily Energy Limit (kWh)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={thresholdInput}
                      onChange={e => setThresholdInput(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-900 dark:text-white focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all font-mono text-sm"
                      placeholder="e.g. 1.5 or 5.0"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                      When this appliance reaches its threshold, the server automatically triggers the relay to disconnect and delivers an instant alert notification.
                    </p>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button 
                      type="button" 
                      onClick={() => setEditingThresholdDevice(null)} 
                      className="px-5 py-2.5 rounded-xl text-slate-500 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs uppercase"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] text-white font-bold tracking-wider hover:opacity-95 transition-all shadow-md shadow-sky-500/20 text-xs uppercase"
                    >
                      Save Limit
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

export default Dashboard;
