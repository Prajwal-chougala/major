import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileBottomNav from './MobileBottomNav';
import { useTheme } from '../context/ThemeContext';
import API from '../services/api';

function Layout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { isDarkMode, toggleDarkMode } = useTheme();
    const [isHardwareOnline, setIsHardwareOnline] = useState(false);

    useEffect(() => {
        let active = true;
        const checkHardware = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) return;
                const res = await API.get('/devices');
                if (!active) return;
                const devs = res.data?.devices || [];
                setIsHardwareOnline(devs.some(d => d.isOnline));
            } catch (err) {
                if (active) setIsHardwareOnline(false);
            }
        };
        checkHardware();
        const interval = setInterval(checkHardware, 5000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    const getStoredUser = () => {
        try {
            return JSON.parse(localStorage.getItem("user")) || {};
        } catch {
            return {};
        }
    };
    const user = getStoredUser();

    return (
        <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-inter transition-colors duration-200">

            {/* SIDEBAR */}
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} isHardwareOnline={isHardwareOnline} />

            {/* MAIN CONTENT AREA */}
            <div className="md:pl-72 flex-1 w-full flex flex-col min-w-0">

                {/* TOP HEADER BAR */}
                <header className="fixed top-0 left-0 md:left-72 right-0 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl z-30 flex items-center justify-between px-4 sm:px-6 border-b border-slate-200/70 dark:border-slate-800 shadow-sm transition-colors duration-200">
                    
                    <div className="flex items-center gap-3">
                        <button 
                            className="md:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white active:scale-95 transition-all"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open Navigation Menu"
                        >
                            <span className="material-symbols-outlined text-[22px]">menu</span>
                        </button>
                        <Link to="/dashboard" className="flex items-center gap-2.5 md:hidden">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#35259B] to-[#0EA5E9] p-0.5 flex items-center justify-center">
                                <img alt="WattWise Logo" className="h-full w-full object-contain rounded" src="/logo.jpg" />
                            </div>
                            <span className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight">WattWise</span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-4">
                        {/* Live Telemetry Indicator */}
                        <div className={`hidden xs:flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold shadow-xs transition-colors ${
                            isHardwareOnline
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/60 dark:border-amber-800'
                        }`}>
                            <span className={`w-2 h-2 rounded-full ${
                                isHardwareOnline
                                    ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                                    : 'bg-amber-500'
                            }`}></span>
                            <span>{isHardwareOnline ? 'ESP32 Live' : 'ESP32 Offline'}</span>
                        </div>

                        {/* Theme Toggle Button */}
                        <button
                            type="button"
                            onClick={toggleDarkMode}
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100/80 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-all active:scale-95 flex items-center justify-center"
                            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
                            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
                        >
                            <span className="material-symbols-outlined text-[20px]">
                                {isDarkMode ? 'light_mode' : 'dark_mode'}
                            </span>
                        </button>

                        {/* User Profile Avatar Link */}
                        <Link 
                            to="/profile"
                            className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800 group"
                            title="View Account Profile"
                        >
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#35259B] via-[#2143B8] to-[#0EA5E9] flex items-center justify-center text-white font-bold text-xs shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
                                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <span className="hidden sm:inline text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-[#0EA5E9] transition-colors truncate max-w-[120px]">
                                {user.name || 'Profile'}
                            </span>
                        </Link>
                    </div>
                </header>

                {/* PAGE CONTENT */}
                <main className="pt-16 pb-24 md:pb-10 flex-1 w-full overflow-x-hidden">
                    {children}
                </main>

                {/* NATIVE MOBILE BOTTOM APP BAR */}
                <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />

            </div>

        </div>
    );
}

export default Layout;
