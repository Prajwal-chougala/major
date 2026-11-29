import React, { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import API from "../services/api";
import copyDeviceApiKey from "../utils/copyDeviceApiKey.mjs";

function Devices() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDevice, setNewDevice] = useState({
    name: "",
    powerLimit: 2.5,
    powerThresholdW: "",
    autoOffMinutes: 5,
    alertPhone: "",
  });
  const [editingDevice, setEditingDevice] = useState(null);
  const [editThreshold, setEditThreshold] = useState('');
  const [actionFeedback, setActionFeedback] = useState({});
  const [copyFeedback, setCopyFeedback] = useState({});
  const [togglingIds, setTogglingIds] = useState({});
  const togglingRef = useRef({});

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchDevices = async () => {
    try {
      const res = await API.get("/devices");
      const fetched = res.data.devices || [];
      setDevices(prevDevices => {
        return fetched.map(d => {
          if (togglingRef.current[d.deviceId]) {
            const existing = prevDevices.find(p => p.deviceId === d.deviceId);
            return existing ? { ...d, powerState: existing.powerState } : d;
          }
          return d;
        });
      });
      setLoading(false);
    } catch (error) {
      console.error("Error fetching devices:", error);
      setLoading(false);
    }
  };

  const toggleDevice = async (id, currentState) => {
    if (togglingRef.current[id]) return;
    togglingRef.current[id] = true;
    setTogglingIds(prev => ({ ...prev, [id]: true }));

    const targetState = currentState === 'ON' ? 'OFF' : 'ON';

    setDevices(prevDevices => prevDevices.map(d => 
      d.deviceId === id 
        ? { ...d, powerState: targetState, currentPowerW: 0, current: 0 } 
        : d
    ));

    try {
      let res;
      if (currentState === "ON") {
        res = await API.post(`/devices/${id}/turn-off`);
      } else {
        res = await API.post(`/devices/${id}/turn-on`);
      }

      if (res?.data?.device) {
        setDevices(prev => prev.map(d => d.deviceId === id ? { ...d, ...res.data.device, powerState: res.data.device.powerState, currentPowerW: res.data.device.currentPowerW ?? 0, current: res.data.device.current ?? 0 } : d));
      }
    } catch (error) {
      console.error("Error toggling device:", error);
      setDevices(prevDevices => prevDevices.map(d => 
        d.deviceId === id ? { ...d, powerState: currentState } : d
      ));
    } finally {
      delete togglingRef.current[id];
      setTogglingIds(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const deleteDevice = async (id) => {
    if (!window.confirm("Are you sure you want to delete this device?")) return;
    try {
      await API.delete(`/devices/${id}`);
      setDevices((current) => current.filter((device) => device.deviceId !== id));
    } catch (error) {
      console.error("Error deleting device:", error);
      setActionFeedback((current) => ({
        ...current,
        [id]: { type: "error", message: "Could not delete the device." },
      }));
    }
  };

  const copyDeviceKey = async (device) => {
    try {
      await copyDeviceApiKey(device.apiKey, navigator.clipboard);
      setCopyFeedback((current) => ({
        ...current,
        [device.deviceId]: { type: "success", message: "Copied" },
      }));
    } catch (error) {
      console.error("Error copying device API key:", error);
      setCopyFeedback((current) => ({
        ...current,
        [device.deviceId]: {
          type: "error",
          message: "Copy failed. Select and copy the key manually.",
        },
      }));
    }
  };

  const addDevice = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newDevice,
        powerThresholdW:
          newDevice.powerThresholdW === ""
            ? null
            : Number(newDevice.powerThresholdW),
        autoOffMinutes:
          newDevice.autoOffMinutes === ""
            ? null
            : Number(newDevice.autoOffMinutes),
        alertPhone: newDevice.alertPhone.trim(),
        deviceId: 'dev-' + Date.now() + '-' + Math.floor(Math.random() * 1000)
      };
      const res = await API.post('/devices', payload);
      setDevices((current) => [...current, res.data.device]);
      setShowAddModal(false);
      setNewDevice({
        name: "",
        powerLimit: 2.5,
        powerThresholdW: "",
        autoOffMinutes: 5,
        alertPhone: "",
      });
    } catch (error) {
      console.error("Error adding device:", error);
      alert("Failed to add device. Please try again.");
    }
  };

  const updateThreshold = async (e) => {
    e.preventDefault();
    if (!editingDevice) return;
    try {
      const parsedLimit =
        editThreshold === "" || editThreshold === null
          ? null
          : parseFloat(editThreshold);

      if (parsedLimit !== null && (isNaN(parsedLimit) || parsedLimit < 0)) {
        setActionFeedback((current) => ({
          ...current,
          [editingDevice.deviceId]: {
            type: "error",
            message: "Threshold must be a non-negative number.",
          },
        }));
        return;
      }

      const payload = {
        powerLimit: parsedLimit,
      };

      const response = await API.put(
        `/devices/${editingDevice.deviceId}`,
        payload
      );
      setDevices((current) =>
        current.map((device) =>
          device.deviceId === editingDevice.deviceId
            ? { ...device, ...response.data.device }
            : device
        )
      );
      setActionFeedback((current) => ({
        ...current,
        [editingDevice.deviceId]: {
          type: "success",
          message:
            parsedLimit !== null
              ? `Daily threshold set to ${parsedLimit} kWh.`
              : "Daily energy threshold removed.",
        },
      }));
      setEditingDevice(null);
    } catch (error) {
      console.error("Error updating threshold:", error);
      setActionFeedback((current) => ({
        ...current,
        [editingDevice.deviceId]: {
          type: "error",
          message:
            error.response?.data?.message || "Failed to update energy threshold.",
        },
      }));
    }
  };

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
      <div className="min-h-screen px-4 sm:px-6 lg:px-8 py-6 sm:py-10 mx-auto bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 font-inter transition-colors">
        <div className="flex flex-col w-full gap-6 sm:gap-8 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between w-full gap-4">
            <div className="flex flex-col gap-1">
              <span className="font-label-caps text-[#0EA5E9] font-bold text-[10px] tracking-widest uppercase flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.8)]"></span>
                LIVE HARDWARE TELEMETRY (SYNCED)
              </span>
              <h1 className="font-display-lg text-slate-900 dark:text-white font-extrabold text-3xl sm:text-4xl">
                Connected Devices
              </h1>
            </div>
            <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 bg-gradient-to-r from-[#35259B] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all duration-300 active:scale-95 group w-fit">
              <span className="material-symbols-outlined text-[20px]">
                add
              </span>
              <span className="font-label-caps tracking-wider text-xs font-bold">
                ADD DEVICE
              </span>
            </button>
          </div>

          {/* Add Device Modal */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-8 rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Register New Node</h2>
                  <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
                <form onSubmit={addDevice} className="flex flex-col gap-4 sm:gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">DEVICE NAME</label>
                    <input type="text" required value={newDevice.name} onChange={e => setNewDevice({...newDevice, name: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all placeholder:text-slate-400 text-sm" placeholder="e.g. Nexus HVAC Core" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">DAILY ENERGY THRESHOLD (kWh)</label>
                    <input type="number" step="any" min="0" required value={newDevice.powerLimit} onChange={e => setNewDevice({...newDevice, powerLimit: Number(e.target.value)})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all font-mono text-sm" placeholder="e.g. 0.02 or 2.5" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">INSTANTANEOUS POWER ALERT (W, OPTIONAL)</label>
                    <input type="number" step="any" min="0" value={newDevice.powerThresholdW} onChange={e => setNewDevice({...newDevice, powerThresholdW: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all font-mono text-sm" placeholder="e.g. 1500" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">AUTO-OFF DELAY (MIN)</label>
                      <input type="number" min="1" step="1" value={newDevice.autoOffMinutes} onChange={e => setNewDevice({...newDevice, autoOffMinutes: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-800 dark:text-slate-100 outline-none font-mono text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 tracking-wider">SMS RECIPIENT (OPTIONAL)</label>
                      <input type="tel" value={newDevice.alertPhone} onChange={e => setNewDevice({...newDevice, alertPhone: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-800 dark:text-slate-100 outline-none text-sm" placeholder="10 digits or +91" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">The daily energy limit remains separate from the watt alert. SMS uses this number when set, otherwise your profile number.</p>

                  <div className="flex justify-end gap-3 mt-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button type="button" onClick={() => setShowAddModal(false)} className="px-5 py-2.5 rounded-full text-slate-400 font-bold tracking-wider hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs">CANCEL</button>
                    <button type="submit" className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#35259B] to-[#0EA5E9] text-white font-bold tracking-wider hover:opacity-90 transition-all shadow-md shadow-sky-500/10 text-xs">REGISTER</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Energy Threshold Modal */}
          {editingDevice && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 flex items-center justify-center text-[#0EA5E9]">
                      <span className="material-symbols-outlined text-[22px]">tune</span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Edit Energy Threshold</h2>
                      <p className="text-xs text-slate-400 mt-0.5 font-medium">{editingDevice.name} • <span className="font-mono text-slate-500">{editingDevice.deviceId}</span></p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setEditingDevice(null)} 
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>

                <form onSubmit={updateThreshold} className="flex flex-col gap-5">
                  {/* Current Active Info */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Limit</div>
                      <div className="font-mono font-bold text-slate-800 dark:text-white text-sm mt-0.5">
                        {editingDevice.powerLimit ? `${editingDevice.powerLimit} kWh / day` : 'No Limit (Unlimited)'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consumed Today</div>
                      <div className="font-mono font-bold text-[#0EA5E9] text-sm mt-0.5">
                        {(editingDevice.energyKWh !== undefined ? Number(editingDevice.energyKWh) : Number(editingDevice.dailyEnergyKWh || 0)).toFixed(4)} kWh
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 tracking-wider uppercase">
                      Daily Energy Limit (kWh)
                    </label>
                    <div className="relative">
                      <input 
                        type="number" 
                        step="any" 
                        min="0" 
                        max="1000"
                        value={editThreshold} 
                        onChange={e => setEditThreshold(e.target.value)} 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 pr-14 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none transition-all font-mono text-sm" 
                        placeholder="e.g. 2.5 (leave blank for unlimited)" 
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-400 font-mono">
                        kWh
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 leading-relaxed">
                      Reaching this daily target automatically turns off the device relay to prevent excess electricity consumption.
                    </p>
                  </div>

                  {/* Quick Select Presets */}
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                      Quick Presets
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {[1.0, 2.0, 2.5, 5.0, 10.0].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setEditThreshold(preset)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all border ${
                            Number(editThreshold) === preset
                              ? "bg-[#0EA5E9] text-white border-[#0EA5E9] shadow-sm shadow-sky-500/20"
                              : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9]"
                          }`}
                        >
                          {preset} kWh
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setEditThreshold("")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                          editThreshold === ""
                            ? "bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:text-slate-800"
                        }`}
                      >
                        Unlimited (None)
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-2 pt-5 border-t border-slate-100 dark:border-slate-800">
                    <button 
                      type="button" 
                      onClick={() => setEditingDevice(null)} 
                      className="px-5 py-2.5 rounded-xl text-slate-500 dark:text-slate-400 font-bold tracking-wider hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs"
                    >
                      CANCEL
                    </button>
                    <button 
                      type="submit" 
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#35259B] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] text-white font-bold tracking-wider transition-all shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 active:scale-95 text-xs flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">save</span>
                      <span>SAVE THRESHOLD</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ESP32 Hardware Connection Status Banner */}
          {Array.isArray(devices) && devices.length > 0 && !devices.some(d => d.isOnline) && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-4 sm:p-5 text-amber-800 dark:text-amber-300 flex items-start sm:items-center gap-3.5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <span className="material-symbols-outlined text-[24px]">sensors_off</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-sm sm:text-base text-amber-900 dark:text-amber-200">
                    ESP32 Hardware Disconnected
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                    All Nodes Offline
                  </span>
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5 leading-relaxed">
                  Your ESP32 microcontroller has not sent telemetry in the last 2 minutes. Ensure the ESP32 board is powered, connected to Wi-Fi, and configured with the matching device API Key below.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-12 gap-6 relative">
            <div className="col-span-12 flex flex-col gap-6">
              {Array.isArray(devices) && devices.map((device) => {
                const consumedEnergy = Number(device.energyKWh !== undefined ? device.energyKWh : (device.dailyEnergyKWh || 0));
                const isOnline = !!(device.isOnline || device.status === 'online');
                const currentPower = (device.powerState === 'ON' && isOnline) ? Number(device.currentPowerW || 0) : 0;
                const ratePerKWh = Number(device.ratePerKWh) || 8;
                const hasThreshold = device.powerLimit !== null && device.powerLimit !== undefined && device.powerLimit > 0;
                const percentConsumed = hasThreshold ? Math.min(100, Math.round((consumedEnergy / device.powerLimit) * 100)) : 0;
                const isLimitNear = hasThreshold && percentConsumed >= 85;

                return (
                  <div key={device.deviceId} className="group relative z-10">
                    <div className="bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-3xl p-5 sm:p-8 h-full flex flex-col justify-between overflow-hidden relative shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 relative z-10">
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center relative overflow-hidden shrink-0 transition-all ${
                            device.powerState === 'ON' 
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-[#35259B] dark:text-sky-300 shadow-[0_0_20px_rgba(53,37,155,0.15)]' 
                              : 'bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-400'
                          }`}>
                            <span
                              className="material-symbols-outlined text-2xl sm:text-3xl"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              settings_input_component
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                                {device.name}
                              </h2>
                              {isOnline ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                  ESP32 CONNECTED
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                  ESP32 DISCONNECTED
                                </span>
                              )}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">API Key</span>
                              <code className="max-w-full break-all rounded bg-slate-100 dark:bg-slate-900 px-2 py-0.5 font-mono text-xs text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                                {device.apiKey || "Unavailable"}
                              </code>
                              {device.apiKey && (
                                <button
                                  type="button"
                                  onClick={() => copyDeviceKey(device)}
                                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                >
                                  COPY
                                </button>
                              )}
                              {copyFeedback[device.deviceId] && (
                                <span className={`text-[10px] font-semibold ${copyFeedback[device.deviceId].type === "error" ? "text-red-600" : "text-emerald-600"}`}>
                                  {copyFeedback[device.deviceId].message}
                                </span>
                              )}
                            </div>
                            {device.powerThresholdW > 0 && (
                              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                                Watt alert: {device.powerThresholdW} W · auto-off after {device.autoOffMinutes || 5} min
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 self-end sm:self-auto">
                          {device.powerState === 'ON' && currentPower > 0 && (
                            <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 rounded-full font-bold text-xs flex items-center gap-1.5 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              DRAWING POWER
                            </span>
                          )}
                          <span className={`px-3 sm:px-4 py-1.5 rounded-full font-label-caps text-[11px] font-bold flex items-center gap-1.5 border ${
                            device.powerState === 'ON' 
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' 
                              : 'bg-slate-50 dark:bg-slate-700/40 text-slate-400 border-slate-200 dark:border-slate-700'
                          }`}>
                            <span className="material-symbols-outlined text-sm">
                              power_settings_new
                            </span>{" "}
                            {device.powerState === 'ON' ? 'ON' : 'OFF'}
                          </span>
                        </div>
                      </div>

                      {/* 3 Metric Display Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 relative z-10">
                        {/* Currently Consuming Power Draw */}
                        <div className="bg-gradient-to-br from-slate-50 to-indigo-50/20 dark:from-slate-800/90 dark:to-indigo-950/20 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-4 sm:p-5 flex flex-col justify-between hover:border-indigo-200 dark:hover:border-indigo-800 transition-all shadow-sm">
                          <div className="flex justify-between items-center">
                            <span className="font-label-caps text-slate-500 dark:text-slate-400 font-bold text-[10px] tracking-wider uppercase flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm text-[#0EA5E9]">bolt</span>
                              CURRENTLY CONSUMING
                            </span>
                            <span className={`w-2 h-2 rounded-full ${device.powerState === 'ON' && currentPower > 0 ? 'bg-emerald-500 animate-ping' : 'bg-slate-300 dark:bg-slate-600'}`}></span>
                          </div>
                          <div className="flex items-baseline gap-1.5 mt-2">
                            <span className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight ${device.powerState === 'ON' ? 'text-[#0EA5E9]' : 'text-slate-400 dark:text-slate-500'}`}>
                              {currentPower.toFixed(1)}
                            </span>
                            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                              W
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mt-1">
                            {device.powerState === 'ON' && isOnline && currentPower > 0 
                              ? `≈ ${(currentPower / 1000).toFixed(3)} kW active draw` 
                              : device.powerState === 'ON' && isOnline
                              ? 'Device is ON • Idle (0 W)'
                              : device.powerState === 'ON'
                              ? 'Hardware offline'
                              : 'Device is inactive'}
                          </span>
                        </div>

                        {/* Consumed Today (Continuous Energy) */}
                        <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 dark:from-slate-800/90 dark:to-indigo-950/30 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-4 sm:p-5 flex flex-col justify-between hover:border-indigo-200 dark:hover:border-indigo-800 transition-all shadow-sm">
                          <div className="flex justify-between items-center">
                            <span className="font-label-caps text-slate-500 dark:text-slate-400 font-bold text-[10px] tracking-wider uppercase flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm text-[#35259B] dark:text-sky-400">electric_meter</span>
                              TODAY'S ENERGY CONSUMED
                            </span>
                            <span className="text-[10px] font-bold text-[#35259B] dark:text-sky-300 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded">
                              REAL-TIME
                            </span>
                          </div>
                          <div className="flex items-baseline gap-1.5 mt-2">
                            <span className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight ${device.powerState === 'ON' ? 'text-[#35259B] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`}>
                              {consumedEnergy.toFixed(4)}
                            </span>
                            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                              kWh
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mt-1">
                            {consumedEnergy > 0 ? `Cost: ≈ ₹${(consumedEnergy * ratePerKWh).toFixed(2)}` : 'Accumulating live sensor energy'}
                          </span>
                        </div>

                        {/* Energy Threshold Limit */}
                        <div className="bg-gradient-to-br from-slate-50 to-slate-100/40 dark:from-slate-800/90 dark:to-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-4 sm:p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-600 transition-all shadow-sm">
                          <div className="flex justify-between items-center">
                            <span className="font-label-caps text-slate-500 dark:text-slate-400 font-bold text-[10px] tracking-wider uppercase flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm text-slate-500">crisis_alert</span>
                              DAILY THRESHOLD
                            </span>
                            {hasThreshold && (
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isLimitNear ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                {percentConsumed}%
                              </span>
                            )}
                          </div>
                          <div className="flex items-baseline gap-1.5 mt-2">
                            <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-slate-800 dark:text-white">
                              {hasThreshold ? device.powerLimit : 'None'}
                            </span>
                            {hasThreshold && (
                              <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                                kWh
                              </span>
                            )}
                          </div>
                          {hasThreshold ? (
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-2">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${isLimitNear ? 'bg-red-500' : 'bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9]'}`}
                                style={{ width: `${percentConsumed}%` }}
                              ></div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mt-1">
                              Auto-turnoff disabled
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Real-Time Sensor Telemetry Ribbon */}
                      {device.powerState === 'ON' && isOnline && (
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60 rounded-xl px-3 sm:px-4 py-2.5 mb-6 text-xs text-slate-600 dark:text-slate-300 relative z-10">
                          <span className="font-bold text-slate-400 dark:text-slate-500 tracking-wider text-[10px] uppercase flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">sensors</span>
                            SENSOR TELEMETRY:
                          </span>
                          <span className="font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200">
                            ⚡ {device.voltage !== null && device.voltage !== undefined ? Number(device.voltage).toFixed(1) : '0.0'} V
                          </span>
                          <span className="font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200">
                            🔌 {currentPower > 0 && device.current ? Number(device.current).toFixed(2) : '0.00'} A
                          </span>
                          <span className="font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200">
                            🌊 {device.frequency !== null && device.frequency !== undefined ? Number(device.frequency).toFixed(1) : '0.0'} Hz
                          </span>
                          <span className="font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200">
                            🎯 PF: {device.powerFactor !== null && device.powerFactor !== undefined ? Number(device.powerFactor).toFixed(2) : '0.00'}
                          </span>
                        </div>
                      )}

                      {/* Card Footer Actions */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-slate-100 dark:border-slate-700/60 pt-5 sm:pt-6 relative z-10 gap-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <button onClick={() => {
                            setEditingDevice(device);
                            setEditThreshold(device.powerLimit !== null && device.powerLimit !== undefined ? device.powerLimit : "");
                          }} className="px-3.5 py-2 rounded-xl border border-sky-200 dark:border-sky-800 text-[#0EA5E9] font-label-caps text-xs font-bold hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors flex items-center gap-1.5 shadow-sm">
                            <span className="material-symbols-outlined text-sm">
                              tune
                            </span>{" "}
                            EDIT THRESHOLD
                          </button>
                          <button onClick={() => deleteDevice(device.deviceId)} className="px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-red-500 dark:text-red-400 font-label-caps text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 transition-colors flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm">
                              delete
                            </span>{" "}
                            DELETE
                          </button>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">Power Relay:</span>
                          <label className={`relative inline-flex items-center ${togglingIds[device.deviceId] ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                            <input
                              checked={device.powerState === 'ON'}
                              disabled={!!togglingIds[device.deviceId]}
                              onChange={() => toggleDevice(device.deviceId, device.powerState)}
                              className="sr-only peer"
                              type="checkbox"
                            />
                            <div className="w-14 h-7 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-7 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#35259B] shadow-inner border border-slate-300 dark:border-slate-600"></div>
                          </label>
                        </div>
                      </div>
                      {actionFeedback[device.deviceId] && (
                        <p className={`mt-3 text-xs ${actionFeedback[device.deviceId].type === "error" ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                          {actionFeedback[device.deviceId].message}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              
              {(!devices || devices.length === 0) && (
                <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center text-center shadow-sm">
                   <h3 className="font-title-md text-slate-900 dark:text-white font-bold mb-2">No Devices Registered</h3>
                   <p className="font-body-md text-slate-500 dark:text-slate-400">Click 'Add Device' to get started.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Devices;