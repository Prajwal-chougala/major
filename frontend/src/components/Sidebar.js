import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";

function Sidebar({ isOpen, onClose, isHardwareOnline: propHardwareOnline }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [internalHardwareOnline, setInternalHardwareOnline] = useState(false);

  useEffect(() => {
    if (propHardwareOnline !== undefined) return;
    let active = true;
    const checkStatus = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const res = await API.get("/devices");
        if (!active) return;
        const devs = res.data?.devices || [];
        setInternalHardwareOnline(devs.some((d) => d.isOnline));
      } catch (err) {
        if (active) setInternalHardwareOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [propHardwareOnline]);

  const isOnline = propHardwareOnline !== undefined ? propHardwareOnline : internalHardwareOnline;

  const getStoredUser = () => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  };

  const user = getStoredUser();
  
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (onClose) onClose();
    navigate("/");
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const navItems = [
    { path: '/dashboard', label: 'Overview', icon: 'dashboard', color: 'text-[#0EA5E9]' },
    { path: '/monitoring', label: 'Real-time Telemetry', icon: 'monitoring', color: 'text-[#0EA5E9]' },
    { path: '/analytics', label: 'Analytics & Reports', icon: 'bar_chart', color: 'text-[#35259B]' },
    { path: '/devices', label: 'Connected Devices', icon: 'devices', color: 'text-indigo-600' },
    { path: '/alerts', label: 'System Alerts', icon: 'warning', color: 'text-amber-500' },
    { path: '/profile', label: 'Account Profile', icon: 'account_circle', color: 'text-sky-500' },
    { path: '/settings', label: 'System Settings', icon: 'settings', color: 'text-slate-500' },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/60 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      
      {/* Sidebar Container */}
      <aside 
        className={`fixed left-0 top-0 h-full w-72 bg-white dark:bg-slate-900 z-50 flex flex-col border-r border-slate-200/80 dark:border-slate-800 transition-transform duration-300 ease-in-out shadow-xl md:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <Link to="/dashboard" onClick={onClose} className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#35259B] to-[#0EA5E9] p-0.5 flex items-center justify-center shadow-md shadow-sky-500/20">
              <img
                alt="WattWise Logo"
                className="h-full w-full object-contain rounded-lg"
                src="/logo.jpg"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight leading-tight group-hover:text-[#0EA5E9] transition-colors">
                WattWise
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Energy Intelligence
              </span>
            </div>
          </Link>
          <button 
            className="md:hidden text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" 
            onClick={onClose}
            aria-label="Close Sidebar"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                  active
                    ? 'bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className={`material-symbols-outlined mr-3 text-[22px] transition-transform duration-200 group-hover:scale-110 ${
                  active ? 'text-white' : item.color
                }`}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-sm" />
                )}
              </Link>
            );
          })}

          <div className="pt-2">
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 group"
            >
              <span className="material-symbols-outlined mr-3 text-[22px] text-red-500/80 group-hover:text-red-600 transition-transform group-hover:scale-110">
                logout
              </span>
              <span>Sign Out</span>
            </button>
          </div>
        </nav>

        {/* User Card & System Status Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {/* User Preview */}
          <Link 
            to="/profile" 
            onClick={onClose}
            className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#35259B] to-[#0EA5E9] flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0">
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-[#0EA5E9] transition-colors">
                {user.name || 'Account User'}
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                {user.email || 'user@wattwise.io'}
              </span>
            </div>
            <span className="material-symbols-outlined text-slate-400 text-[18px] group-hover:translate-x-0.5 transition-transform">
              chevron_right
            </span>
          </Link>

          {/* System Status Pill */}
          <div className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
            isOnline
              ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200/60 dark:border-emerald-800/50'
              : 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200/60 dark:border-amber-800/50'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                isOnline
                  ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                  : 'bg-amber-500'
              }`}></div>
              <span className="font-bold text-slate-700 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                ESP32 Telemetry
              </span>
            </div>
            <span className={`text-[10px] font-bold font-mono ${
              isOnline
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}>
              {isOnline ? 'ACTIVE' : 'OFFLINE'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
