import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../services/api";
import Graph from "../components/Graph";

function MonitoringPage() {
  const [insights, setInsights] = useState(null);
  const [devices, setDevices] = useState([]);
  const [deviceHistory, setDeviceHistory] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboardRes = await API.get('/dashboard');
        const data = dashboardRes.data || {};
        
        setInsights({
          totalEnergyKWh: data.totalEnergyKWh || 0,
          totalPower: data.currentPowerKW || 0,
          currentPowerW: data.currentPowerW !== undefined ? data.currentPowerW : ((data.currentPowerKW || 0) * 1000),
          voltage: data.latestVoltage,
          frequency: data.latestFrequency,
          current: data.latestCurrent,
          powerFactor: data.latestPowerFactor,
        });
        
        const fetchedDevices = data.devices || [];
        setDevices(fetchedDevices);
        setLoading(false);

        // Fetch real-time history for each device
        const historyPromises = fetchedDevices.map(device => 
            API.get(`/readings/${device.deviceId}`)
              .then(res => ({
                deviceId: device.deviceId,
                readings: res.data.readings
              }))
              .catch(() => ({ deviceId: device.deviceId, readings: [] }))
        );
        
        const historyResults = await Promise.all(historyPromises);
        
        const newHistory = {};
        historyResults.forEach(result => {
             newHistory[result.deviceId] = (result.readings || [])
                 .slice(0, 30)
                 .reverse()
                 .map(r => ({
                     timestamp: new Date(r.timestamp).getTime(),
                     power: Number(r.power) || 0,
                     energy: Number(r.energy !== undefined ? r.energy : (r.energyKWh || 0)),
                     voltage: Number(r.voltage) || 0,
                     current: Number(r.current) || 0,
                     frequency: Number(r.frequency) || 0,
                     powerFactor: Number(r.powerFactor) || 0,
                 }));
        });
        
        setDeviceHistory(newHistory);

      } catch (error) {
        console.error(error);
        setLoading(false);
      }
    };
    
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-screen bg-slate-50 dark:bg-slate-900 text-[#0EA5E9]">
          <span className="material-symbols-outlined animate-spin text-4xl">sync</span>
        </div>
      </Layout>
    );
  }

  const hasVoltage = insights?.voltage !== undefined && insights?.voltage !== null && !isNaN(insights?.voltage);
  const hasFrequency = insights?.frequency !== undefined && insights?.frequency !== null && !isNaN(insights?.frequency);
  const hasCurrent = insights?.current !== undefined && insights?.current !== null && !isNaN(insights?.current);
  const hasPowerFactor = insights?.powerFactor !== undefined && insights?.powerFactor !== null && !isNaN(insights?.powerFactor);
  const isHardwareOnline = devices.some(d => d.isOnline);

  return (
    <Layout>
      <div className="relative bg-slate-50 dark:bg-slate-900/50 min-h-screen p-4 sm:p-6 lg:p-8 font-inter transition-colors">
        <div className="flex flex-col w-full space-y-6 sm:space-y-8 max-w-7xl mx-auto">
          {/* Header Section */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div>
              <span className="font-label-caps text-[#0EA5E9] font-bold text-[10px] tracking-widest uppercase flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.8)]"></span>
                PZEM-004T SENSOR TELEMETRY
              </span>
              <h1 className="font-display-lg text-slate-900 dark:text-white font-extrabold text-3xl sm:text-4xl mt-1">
                Real-Time Telemetry
              </h1>
              <p className="font-body-md text-slate-500 dark:text-slate-400 font-semibold mt-1 tracking-wider text-xs">
                {isHardwareOnline ? 'Live Sensor Ingestion Active • Auto-Refresh (3s)' : 'ESP32 Ingestion Paused • Waiting for hardware reconnection'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full flex items-center gap-2 border shadow-sm ${
                isHardwareOnline 
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300' 
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-300'
              }`}>
                <span className={`w-2.5 h-2.5 rounded-full ${isHardwareOnline ? 'bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]' : 'bg-amber-500'}`}></span>
                <span className="font-label-caps text-[11px] sm:text-xs font-bold tracking-wider">
                  {isHardwareOnline ? 'ESP32 CONNECTED' : 'ESP32 DISCONNECTED'}
                </span>
              </div>
            </div>
          </header>

          {/* ESP32 Disconnected Banner */}
          {devices.length > 0 && !isHardwareOnline && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-4 text-amber-800 dark:text-amber-300 flex items-center gap-3 text-xs sm:text-sm shadow-sm">
              <span className="material-symbols-outlined text-[20px] text-amber-600 dark:text-amber-400 shrink-0">sensors_off</span>
              <div>
                <strong>ESP32 Microcontroller Disconnected:</strong> No sensor readings received in the last 2 minutes. Live voltage, current, and wattage streaming will resume automatically when the ESP32 reconnects.
              </div>
            </div>
          )}

          {/* 4 Instant Real-Time Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {/* Metric 1: Today's Energy Consumed (Real-time from Sensor) */}
            <div className="relative overflow-hidden bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all group">
              <div className="absolute -right-8 -top-8 w-28 h-28 bg-[#35259B]/10 rounded-full blur-2xl group-hover:bg-[#35259B]/15 transition-all duration-500"></div>
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-[20px] text-[#35259B] dark:text-sky-400">
                    electric_meter
                  </span>
                  <span className="font-label-caps text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-300">
                    TODAY'S ENERGY
                  </span>
                </div>
                <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-[#35259B] dark:text-sky-300 rounded-full text-[10px] font-bold border border-indigo-100 dark:border-indigo-900/50">
                  SENSOR
                </span>
              </div>
              <div className="relative z-10 flex items-baseline gap-2">
                <span
                  className="text-3xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight"
                  id="today-energy"
                >
                  {(insights?.totalEnergyKWh || 0).toFixed(4)}
                </span>
                <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                  kWh
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 relative z-10 font-medium">
                <span className="material-symbols-outlined text-[#35259B] dark:text-sky-400 text-[16px] font-bold">
                  bolt
                </span>
                <span>Cumulative energy today</span>
              </div>
            </div>

            {/* Metric 2: Line Voltage */}
            <div className="relative overflow-hidden bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all group">
              <div className="absolute -right-8 -top-8 w-28 h-28 bg-[#0EA5E9]/10 rounded-full blur-2xl group-hover:bg-[#0EA5E9]/15 transition-all duration-500"></div>
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-[20px] text-[#0EA5E9]">
                    speed
                  </span>
                  <span className="font-label-caps text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-300">
                    LINE VOLTAGE
                  </span>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${hasVoltage ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-slate-300'}`}></span>
              </div>
              <div className="relative z-10 flex items-baseline gap-2">
                <span
                  className="text-3xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight"
                  id="voltage"
                >
                  {hasVoltage ? Number(insights.voltage).toFixed(1) : '230.0'}
                </span>
                <span className="text-sm font-bold text-[#0EA5E9]">
                  V
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 relative z-10 font-medium">
                <span className="material-symbols-outlined text-emerald-500 text-[16px]">
                  check_circle
                </span>
                <span>{hasVoltage ? "RMS AC mains voltage" : "Nominal standard voltage"}</span>
              </div>
            </div>

            {/* Metric 3: Grid Frequency */}
            <div className="relative overflow-hidden bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all group">
              <div className="absolute -right-8 -top-8 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/15 transition-all duration-500"></div>
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-[20px] text-emerald-600 dark:text-emerald-400">
                    waves
                  </span>
                  <span className="font-label-caps text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-300">
                    GRID FREQUENCY
                  </span>
                </div>
                <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-full text-[10px] font-bold border border-emerald-100 dark:border-emerald-900/50">
                  STABLE
                </span>
              </div>
              <div className="relative z-10 flex items-baseline gap-2">
                <span
                  className="text-3xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight"
                  id="frequency"
                >
                  {hasFrequency ? Number(insights.frequency).toFixed(2) : '50.00'}
                </span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  Hz
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 relative z-10 font-medium">
                <span className="material-symbols-outlined text-emerald-500 text-[16px]">
                  sync
                </span>
                <span>Standard grid synchronized</span>
              </div>
            </div>

            {/* Metric 4: Active Power Load */}
            <div className="relative overflow-hidden bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all group">
              <div className="absolute -right-8 -top-8 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/15 transition-all duration-500"></div>
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span className="material-symbols-outlined text-[20px] text-amber-500">
                    bolt
                  </span>
                  <span className="font-label-caps text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-300">
                    ACTIVE LOAD
                  </span>
                </div>
                <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-full text-[10px] font-bold border border-amber-200 dark:border-amber-900/50">
                  LIVE
                </span>
              </div>
              <div className="relative z-10 flex items-baseline gap-2">
                <span
                  className="text-3xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight"
                  id="total-load"
                >
                  {insights?.currentPowerW !== undefined ? Number(insights.currentPowerW).toFixed(1) : ((insights?.totalPower || 0) * 1000).toFixed(1)}
                </span>
                <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                  W
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 relative z-10 font-medium">
                <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                  ≈ {(insights?.totalPower || 0).toFixed(3)} kW
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>{hasCurrent ? Number(insights.current).toFixed(2) + ' A' : '0.00 A'}</span>
              </div>
            </div>
          </div>

          {/* Secondary Telemetry Ribbon */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-4 sm:px-6 sm:py-4 shadow-sm text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#35259B] dark:text-sky-400">tune</span>
              <span className="font-bold text-slate-800 dark:text-white">Grid Telemetry Diagnostics:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs font-mono">
              <span className="bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                Current Draw: <strong className="text-slate-900 dark:text-white">{hasCurrent ? Number(insights.current).toFixed(2) : '0.00'} A</strong>
              </span>
              <span className="bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                Power Factor: <strong className="text-slate-900 dark:text-white">{hasPowerFactor ? Number(insights.powerFactor).toFixed(2) : '1.00'} PF</strong>
              </span>
              <span className="bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                Telemetry Period: <strong className="text-slate-900 dark:text-white">7s Ingest / 3s Poll</strong>
              </span>
            </div>
          </div>

          {/* Individual Device Streams */}
          <div>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 border-b border-slate-200 dark:border-slate-700/60 pb-4 gap-2">
              <div>
                <h2 className="font-headline-lg text-slate-900 dark:text-white font-extrabold text-2xl">
                  Device Telemetry Streams
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Dynamic visual graphs with live switching between Energy (kWh) and Power (W)
                </p>
              </div>
            </div>
            
            {devices.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {devices.map((device, index) => {
                  const icon = index % 4 === 0 ? 'ac_unit' : index % 4 === 1 ? 'ev_charger' : index % 4 === 2 ? 'water_drop' : 'dns';
                  const consumedEnergy = Number(device.energyKWh !== undefined ? device.energyKWh : (device.dailyEnergyKWh || 0));
                  const isOnline = !!(device.isOnline || device.status === 'online');
                  const currentPowerW = (device.powerState === 'ON' && isOnline) ? Number(device.currentPowerW || 0) : 0;
                  
                  return (
                    <div key={device.deviceId} className="bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col group">
                      <div className="absolute inset-0 bg-gradient-to-br from-slate-50/20 dark:from-slate-700/10 via-transparent to-transparent opacity-50 pointer-events-none"></div>
                      
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4 relative z-10">
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-sm shrink-0 transition-all ${
                            device.powerState === 'ON' 
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/50 text-[#35259B] dark:text-sky-300 shadow-[0_0_15px_rgba(53,37,155,0.15)]' 
                              : 'bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-400'
                          }`}>
                            <span className="material-symbols-outlined text-[24px]">
                              {icon}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-tight">
                                {device.name}
                              </h3>
                              <span className={`w-2 h-2 rounded-full shrink-0 ${device.powerState === 'ON' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`}></span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 text-xs">
                              <span className="font-mono font-bold text-[#35259B] dark:text-sky-400">
                                {consumedEnergy.toFixed(4)} kWh
                              </span>
                              <span className="text-slate-300 dark:text-slate-600">•</span>
                              <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                                {currentPowerW.toFixed(1)} W
                              </span>
                              {device.powerLimit && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-600">•</span>
                                  <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                    LIMIT: {device.powerLimit} kWh
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className={`self-start sm:self-auto px-3 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                          device.powerState === 'ON' 
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40' 
                            : 'bg-slate-50 dark:bg-slate-700/40 text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}>
                          {device.powerState === 'ON' ? 'ACTIVE' : 'OFF'}
                        </span>
                      </div>

                      {/* Telemetry quick chips */}
                      {device.powerState === 'ON' && (
                        <div className="flex flex-wrap items-center gap-2 mb-4 text-[11px] font-mono text-slate-600 dark:text-slate-300 relative z-10">
                          <span className="bg-slate-50 dark:bg-slate-900/60 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {device.voltage ? Number(device.voltage).toFixed(1) : '230.0'} V
                          </span>
                          <span className="bg-slate-50 dark:bg-slate-900/60 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {device.current ? Number(device.current).toFixed(2) : '0.00'} A
                          </span>
                          <span className="bg-slate-50 dark:bg-slate-900/60 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {device.frequency ? Number(device.frequency).toFixed(1) : '50.0'} Hz
                          </span>
                          <span className="bg-slate-50 dark:bg-slate-900/60 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            PF {device.powerFactor !== null && device.powerFactor !== undefined ? Number(device.powerFactor).toFixed(2) : '1.00'}
                          </span>
                        </div>
                      )}

                      <div className="min-h-[190px] h-52 w-full relative z-10 flex flex-1 items-end mt-2">
                        {device.powerState === 'ON' ? (
                          <Graph 
                            data={deviceHistory[device.deviceId] || []} 
                            title="" 
                            colorHex={index % 4 === 0 ? '#0EA5E9' : index % 4 === 1 ? '#35259B' : index % 4 === 2 ? '#10B981' : '#F59E0B'} 
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 border border-slate-100 dark:border-slate-700/50 border-dashed rounded-2xl">
                            <span className="material-symbols-outlined text-3xl mb-1">power_off</span>
                            <span className="text-xs font-semibold">Device is powered OFF</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center text-center shadow-sm">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-center mb-4 text-[#35259B] dark:text-sky-300">
                  <span className="material-symbols-outlined text-3xl">developer_board</span>
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-1">No Devices Connected</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm mb-6">
                  Add a device node to monitor real-time power streams and set auto-off limits.
                </p>
                <Link
                  to="/devices"
                  className="px-6 py-2.5 bg-gradient-to-r from-[#35259B] to-[#0EA5E9] text-white text-xs font-bold tracking-wider rounded-full shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all"
                >
                  ADD DEVICE
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default MonitoringPage;