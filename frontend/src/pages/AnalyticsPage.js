import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import API from '../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import Graph from '../components/Graph';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const getDeviceIcon = (name = '', location = '') => {
  const text = `${name} ${location}`.toLowerCase();
  if (text.includes('ac') || text.includes('air') || text.includes('cool')) return 'ac_unit';
  if (text.includes('fan')) return 'mode_fan';
  if (text.includes('fridge') || text.includes('refrigerator')) return 'kitchen';
  if (text.includes('tv') || text.includes('screen') || text.includes('monitor')) return 'tv';
  if (text.includes('light') || text.includes('lamp') || text.includes('bulb')) return 'light';
  if (text.includes('ev') || text.includes('charger') || text.includes('car')) return 'ev_station';
  if (text.includes('pump') || text.includes('water')) return 'water_drop';
  if (text.includes('heater') || text.includes('geyser')) return 'thermostat';
  return 'bolt';
};

function AnalyticsPage() {
  const [period, setPeriod] = useState('week');
  const [offset, setOffset] = useState(0);
  const [dateRangeLabel, setDateRangeLabel] = useState('');
  const [chartData, setChartData] = useState([]);
  const [totalEnergy, setTotalEnergy] = useState(0);
  const [totalCost, setTotalCost] = useState(0);
  const [ratePerKWh, setRatePerKWh] = useState(8);
  const [deviceBreakdown, setDeviceBreakdown] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [selectedDeviceChart, setSelectedDeviceChart] = useState([]);

  useEffect(() => {
    fetchData();
  }, [period, offset]);

  useEffect(() => {
    if (selectedDevice) {
      API.get(`/power/chart?deviceId=${selectedDevice.deviceId}`)
        .then(res => {
          const mappedData = (res.data.data || []).map(d => ({
            ...d,
            power: d.powerW !== undefined ? d.powerW : Number(d.power || 0) * 1000,
            energy: d.energyKWh !== undefined ? d.energyKWh : 0
          }));
          setSelectedDeviceChart(mappedData);
        })
        .catch(err => console.error("Failed to load device chart", err));
    } else {
      setSelectedDeviceChart([]);
    }
  }, [selectedDevice]);

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    setOffset(0);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Energy Chart Data with period and historical offset
      const chartRes = await API.get(`/energy/chart?period=${period}&offset=${offset}`);
      const overallEnergy = Number(chartRes.data.totalEnergyKWh || 0);
      setChartData(chartRes.data.data || []);
      setTotalEnergy(overallEnergy);
      setDateRangeLabel(chartRes.data.dateRangeLabel || '');

      // Fetch Dashboard Data for devices and current telemetry
      const dashboardRes = await API.get('/dashboard');
      const devices = dashboardRes.data.devices || [];
      const rate = Number(dashboardRes.data.ratePerKWh || 8);
      setRatePerKWh(rate);
      setTotalCost(overallEnergy * rate);

      const breakdownPromises = devices.map(async (device) => {
        try {
          const res = await API.get(`/energy/device/${device.deviceId}`);
          const energyKWh = Math.max(Number(device.energyKWh || device.dailyEnergyKWh || 0), Number(res.data.totalEnergyKWh || 0));
          const cost = Number((energyKWh * rate).toFixed(2));
          return {
            ...device,
            energyKWh,
            cost,
            ratePerKWh: rate
          };
        } catch (err) {
          const energyKWh = Number(device.energyKWh || device.dailyEnergyKWh || 0);
          return {
            ...device,
            energyKWh,
            cost: Number((energyKWh * rate).toFixed(2)),
            ratePerKWh: rate
          };
        }
      });

      const breakdownResults = await Promise.all(breakdownPromises);
      breakdownResults.sort((a, b) => b.energyKWh - a.energyKWh);
      setDeviceBreakdown(breakdownResults);

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const barChartData = {
    labels: chartData.map(d => d.label),
    datasets: [
      {
        label: 'Energy (kWh)',
        data: chartData.map(d => d.energy),
        backgroundColor: (context) => {
          const ctx = context.chart.ctx;
          const chartArea = context.chart.chartArea;
          if (!chartArea) return '#0EA5E9';
          const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
          gradient.addColorStop(0, '#35259B');
          gradient.addColorStop(0.5, '#2143B8');
          gradient.addColorStop(1, '#0EA5E9');
          return gradient;
        },
        hoverBackgroundColor: '#0284C7',
        borderRadius: 8,
        borderSkipped: false,
        maxBarThickness: 42,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 500,
      easing: 'easeInOutQuad',
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderColor: 'rgba(255, 255, 255, 0.12)',
        borderWidth: 1,
        titleFont: { family: 'Inter, sans-serif', size: 12, weight: '600' },
        bodyFont: { family: 'JetBrains Mono, monospace', size: 13, weight: '700' },
        padding: { top: 10, bottom: 10, left: 14, right: 14 },
        cornerRadius: 10,
        displayColors: false,
        callbacks: {
          label: (context) => `⚡ Energy: ${Number(context.parsed.y).toFixed(4)} kWh (≈ ₹${(Number(context.parsed.y) * ratePerKWh).toFixed(2)})`,
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono, monospace', size: 11 } }
      },
      y: {
        grid: { color: 'rgba(148, 163, 184, 0.08)' },
        ticks: { 
          color: '#94a3b8', 
          font: { family: 'JetBrains Mono, monospace', size: 11 },
          callback: (value) => `${Number(value).toFixed(2)} kWh`,
        },
        beginAtZero: true
      }
    }
  };

  return (
    <Layout>
      <div className="relative bg-slate-50 dark:bg-slate-900/50 min-h-screen p-4 sm:p-6 lg:p-8 font-inter transition-colors">
        <div className="flex flex-col w-full gap-6 sm:gap-8 max-w-6xl mx-auto">
          
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between w-full gap-4">
            <div>
              <span className="font-label-caps text-[#0EA5E9] font-bold text-[10px] tracking-widest uppercase flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.8)]"></span>
                HISTORICAL INTELLIGENCE & TARIFFS
              </span>
              <h1 className="font-display-lg text-slate-900 dark:text-white font-extrabold text-3xl sm:text-4xl">
                Analytics & Insights
              </h1>
              <p className="font-body-md text-slate-500 dark:text-slate-400 font-medium text-xs sm:text-sm mt-1">
                Inspect live and previous historical periods in Indian Rupee (₹)
              </p>
            </div>

            {/* Period Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex bg-slate-200/60 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-fit justify-between sm:justify-start">
                <button 
                  onClick={() => handlePeriodChange('today')}
                  className={`flex-1 sm:flex-none px-4 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${period === 'today' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'}`}
                >
                  Day
                </button>
                <button 
                  onClick={() => handlePeriodChange('week')}
                  className={`flex-1 sm:flex-none px-4 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${period === 'week' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'}`}
                >
                  Week
                </button>
                <button 
                  onClick={() => handlePeriodChange('month')}
                  className={`flex-1 sm:flex-none px-4 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${period === 'month' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white'}`}
                >
                  Month
                </button>
              </div>
            </div>
          </div>
          
          {/* Chart Section */}
          <div className="bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-3xl p-5 sm:p-8 shadow-sm relative">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b border-slate-100 dark:border-slate-700/60 pb-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="font-headline-md text-slate-900 dark:text-white font-bold text-lg sm:text-xl">
                    Energy Consumption Profile
                  </h2>
                  {offset > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                      HISTORICAL
                    </span>
                  )}
                </div>

                {/* Timeline Range & Previous/Next Navigation Controls */}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <div className="inline-flex items-center bg-slate-100 dark:bg-slate-700/60 rounded-xl p-0.5 border border-slate-200/80 dark:border-slate-600">
                    <button
                      type="button"
                      onClick={() => setOffset(prev => prev + 1)}
                      className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 transition-colors flex items-center gap-1 text-xs font-bold"
                      title="View earlier historical data"
                    >
                      <span className="material-symbols-outlined text-sm">chevron_left</span>
                      <span>Previous</span>
                    </button>
                    
                    <span className="px-3 py-1 text-xs font-mono font-bold text-slate-800 dark:text-slate-100 border-x border-slate-200/60 dark:border-slate-600">
                      {dateRangeLabel || (period === 'today' ? 'Today' : period === 'week' ? 'Past 7 Days' : 'Past 30 Days')}
                    </span>

                    <button
                      type="button"
                      onClick={() => setOffset(prev => Math.max(0, prev - 1))}
                      disabled={offset === 0}
                      className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 transition-colors flex items-center gap-1 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
                      title="View newer data"
                    >
                      <span>Next</span>
                      <span className="material-symbols-outlined text-sm">chevron_right</span>
                    </button>
                  </div>

                  {offset > 0 && (
                    <button
                      type="button"
                      onClick={() => setOffset(0)}
                      className="px-3 py-1 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 text-[#35259B] dark:text-sky-300 border border-indigo-100 dark:border-indigo-900/50 hover:bg-indigo-100 transition-colors"
                    >
                      Reset to Present
                    </button>
                  )}
                </div>
              </div>

              {/* Total Metrics Display */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-6 w-full sm:w-auto">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">PERIOD ENERGY</p>
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold text-[#35259B] dark:text-sky-400">{totalEnergy.toFixed(2)}</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-400 ml-1">kWh</span>
                </div>
                <div className="h-8 sm:h-10 w-px bg-slate-200 dark:bg-slate-700"></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">PERIOD COST</p>
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">₹ {totalCost.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="h-64 sm:h-72 flex items-center justify-center">
                <span className="material-symbols-outlined animate-spin text-3xl text-[#0EA5E9]">sync</span>
              </div>
            ) : (
              <div className="h-64 sm:h-72 w-full">
                <Bar data={barChartData} options={chartOptions} />
              </div>
            )}
          </div>

          {/* Breakdown Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-2">
            <div>
              <h2 className="font-display-md text-slate-900 dark:text-white font-extrabold text-xl sm:text-2xl">Device Breakdown (Today)</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Click on any device card below to inspect live telemetry & power charts</p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-[#35259B] dark:text-sky-300 rounded-full border border-indigo-100 dark:border-indigo-900/50 w-fit">
              Rate: ₹ {ratePerKWh} / kWh
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {loading ? (
               <div className="col-span-full h-32 flex items-center justify-center">
                 <span className="material-symbols-outlined animate-spin text-3xl text-[#0EA5E9]">sync</span>
               </div>
            ) : deviceBreakdown.length > 0 ? deviceBreakdown.map((device) => {
              const icon = getDeviceIcon(device.name, device.location);
              const totalBreakdownEnergy = deviceBreakdown.reduce((sum, d) => sum + d.energyKWh, 0);
              const percentShare = totalBreakdownEnergy > 0 ? ((device.energyKWh / totalBreakdownEnergy) * 100).toFixed(1) : 0;
              const isRunning = device.powerState === 'ON';
              
              return (
                <div 
                  key={device.deviceId} 
                  className="bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md hover:border-[#0EA5E9]/50 transition-all flex flex-col justify-between cursor-pointer group relative overflow-hidden"
                  onClick={() => setSelectedDevice(device)}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-700">
                    <div className="h-full bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9]" style={{ width: `${percentShare}%` }}></div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center border transition-colors ${
                          isRunning 
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/50 text-[#35259B] dark:text-sky-300' 
                            : 'bg-slate-50 dark:bg-slate-700/60 border-slate-200/60 dark:border-slate-600 text-slate-400'
                        }`}>
                          <span className="material-symbols-outlined text-[24px]">{icon}</span>
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-[#0EA5E9] transition-colors leading-tight">{device.name}</h3>
                          <p className="text-xs font-semibold text-slate-400 mt-0.5 capitalize">{device.location || 'Unassigned'}</p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        isRunning 
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40' 
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-400 border-slate-200 dark:border-slate-600'
                      }`}>
                        {isRunning ? 'Running' : 'OFF'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-3">
                      <span>Energy Share</span>
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300">{percentShare}%</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-end border-t border-slate-100 dark:border-slate-700/60 pt-4 mt-2">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">ENERGY</p>
                      <p className="font-mono text-lg sm:text-xl font-extrabold text-slate-800 dark:text-slate-100">{device.energyKWh.toFixed(2)} <span className="text-xs font-semibold text-slate-400">kWh</span></p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">ESTIMATED COST</p>
                      <p className="font-mono text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400">₹ {device.cost.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="mt-3 text-right">
                    <span className="text-[11px] font-bold text-[#0EA5E9] opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                      Inspect Telemetry →
                    </span>
                  </div>
                </div>
              );
            }) : (
              <div className="col-span-full text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800/60 p-8 rounded-2xl text-center border border-slate-200 dark:border-slate-700 border-dashed">
                No registered devices found.
              </div>
            )}
          </div>
          
        </div>
      </div>

      {/* Device Details Modal */}
      {selectedDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedDevice(null)}></div>
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden flex flex-col max-h-[88vh] border border-slate-200 dark:border-slate-800">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center text-[#35259B] dark:text-sky-300">
                  <span className="material-symbols-outlined">{getDeviceIcon(selectedDevice.name, selectedDevice.location)}</span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg leading-tight">{selectedDevice.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${selectedDevice.isOnline || selectedDevice.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                      <span className={selectedDevice.isOnline || selectedDevice.status === 'online' ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400 font-bold'}>
                        {selectedDevice.isOnline || selectedDevice.status === 'online' ? 'ESP32 Connected' : 'ESP32 Disconnected'}
                      </span>
                    </p>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span className="text-xs font-mono font-bold text-slate-400 uppercase">{selectedDevice.deviceId}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedDevice(null)}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6">
              
              {/* Overview Cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Power State</div>
                  <div className={`font-bold flex items-center gap-1.5 text-sm ${selectedDevice.powerState === 'ON' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    <span className={`w-2 h-2 rounded-full ${selectedDevice.powerState === 'ON' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                    {selectedDevice.powerState === 'ON' ? 'Turned ON' : 'Turned OFF'}
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Location</div>
                  <div className="font-bold text-slate-700 dark:text-slate-200 capitalize text-sm">{selectedDevice.location || 'Unassigned'}</div>
                </div>
              </div>

              {/* Real Telemetry Metrics Grid */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Live Hardware Telemetry</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Power Draw</p>
                    <p className="font-mono font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                      {selectedDevice.currentPowerW !== undefined ? selectedDevice.currentPowerW : 0} <span className="text-xs text-slate-400">W</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Voltage</p>
                    <p className="font-mono font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                      {selectedDevice.voltage ? Number(selectedDevice.voltage).toFixed(1) : '230.0'} <span className="text-xs text-slate-400">V</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Current</p>
                    <p className="font-mono font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                      {selectedDevice.current ? Number(selectedDevice.current).toFixed(2) : '0.00'} <span className="text-xs text-slate-400">A</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Energy Limit</p>
                    <p className="font-mono font-extrabold text-indigo-600 dark:text-sky-400 text-sm sm:text-base">
                      {selectedDevice.powerLimit !== null && selectedDevice.powerLimit !== undefined ? `${selectedDevice.powerLimit} kWh` : 'None'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Power/Energy Chart */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Telemetry Power Trace</h4>
                <div className="h-48 sm:h-52 bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 flex flex-col justify-center">
                  {selectedDeviceChart.length > 0 ? (
                    <Graph 
                      data={selectedDeviceChart} 
                      title="" 
                      colorHex="#0EA5E9" 
                      defaultMetric="power"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 h-full">
                      <span className="material-symbols-outlined text-3xl mb-2 opacity-50">show_chart</span>
                      <p className="text-xs font-semibold">No real-time telemetry trace recorded yet.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Energy & Cost Breakdown in INR */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Energy & Cost Summary (Indian Rupee ₹)</h4>
                <div className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Daily Consumption</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedDevice.energyKWh.toFixed(3)} <span className="text-xs text-slate-400">kWh</span></span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Electricity Tariff Rate</span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-200">₹ {selectedDevice.ratePerKWh || ratePerKWh} / kWh</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-slate-200/60 dark:border-slate-700/60 pt-2 text-sm">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Estimated Today Cost</span>
                    <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-base sm:text-lg">₹ {selectedDevice.cost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200/60 dark:border-slate-700/60 border-dashed text-sm">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Projected 30-Day Cost</span>
                    <span className="font-mono font-extrabold text-[#35259B] dark:text-sky-400 text-base sm:text-lg">₹ {(selectedDevice.cost * 30).toFixed(2)}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-center">
              <p className="text-xs text-slate-400 font-semibold">
                Last Sensor Reading: {selectedDevice.lastSeen ? new Date(selectedDevice.lastSeen).toLocaleString('en-IN') : 'Recently'}
              </p>
            </div>

          </div>
        </div>
      )}
    </Layout>
  );
}

export default AnalyticsPage;