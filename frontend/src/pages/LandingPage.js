import React, { useState } from "react";
import { Link } from "react-router-dom";

function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="bg-slate-50 font-inter text-slate-700 min-h-screen">
      {/* Navigation Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200/60 shadow-sm transition-all duration-300">
        <div className="h-20 w-full px-4 sm:px-6 flex items-center justify-between mx-auto max-w-7xl">
          <div className="flex items-center gap-3">
            <img
              alt="WattWise Logo"
              className="h-8 w-auto object-contain"
              src="/logo.jpg"
            />
            <span className="font-bold text-xl text-slate-950 tracking-tight">
              WattWise
            </span>
          </div>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8 font-medium">
            <Link
              className="text-[#0EA5E9] font-semibold"
              to="/"
            >
              Home
            </Link>
            <a
              className="text-slate-500 hover:text-slate-900 transition-colors"
              href="#features"
            >
              Features
            </a>
            <a
              className="text-slate-500 hover:text-slate-900 transition-colors"
              href="#savings"
            >
              Savings
            </a>
            <a
              className="text-slate-500 hover:text-slate-900 transition-colors"
              href="#contact"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link 
              to="/auth?mode=signup" 
              className="hidden sm:block px-5 sm:px-6 py-2 bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] text-white font-semibold text-xs sm:text-sm rounded-full shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all duration-300 active:scale-95"
            >
              Get Started
            </Link>
            <Link 
              to="/auth" 
              className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-all"
              title="Sign In / Account"
            >
              <span className="material-symbols-outlined text-[20px]">
                person
              </span>
            </Link>
            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-colors"
              aria-label="Toggle navigation menu"
            >
              <span className="material-symbols-outlined text-[22px]">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-6 py-5 shadow-xl flex flex-col gap-4 animate-in slide-in-from-top-2 duration-200">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-bold text-[#0EA5E9] py-1"
            >
              Home
            </Link>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 py-1"
            >
              Features
            </a>
            <a
              href="#savings"
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 py-1"
            >
              Savings
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 py-1"
            >
              Contact
            </a>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/auth?mode=signup"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 text-center bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md"
              >
                Get Started
              </Link>
              <Link
                to="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 text-center bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl"
              >
                Log In
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="w-full pt-20 bg-slate-50">
        <div className="flex flex-col w-full relative overflow-hidden">
          
          {/* Ambient Background Blobs */}
          <div className="absolute inset-0 pointer-events-none -z-10 overflow-hidden">
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#0EA5E9]/5 blur-[120px]"></div>
            <div className="absolute bottom-[20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#35259B]/5 blur-[150px]"></div>
          </div>

          {/* Hero Section */}
          <section className="relative w-full min-h-[80vh] flex items-center justify-center py-12 sm:py-20 px-4 sm:px-6 z-10">
            <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative">
              
              {/* Left Column Text */}
              <div className="lg:col-span-6 flex flex-col gap-5 sm:gap-6 relative z-20">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100/50 w-fit">
                  <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.8)]"></span>
                  <span className="font-mono text-xs font-bold text-[#35259B] tracking-wider uppercase">
                    System Online • Telemetry Active
                  </span>
                </div>
                
                <h1 className="font-extrabold text-3xl sm:text-5xl lg:text-6xl text-slate-900 leading-[1.15] tracking-tight">
                  Powering the <br />
                  <span className="bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] bg-clip-text text-transparent">
                    Future of Your Energy
                  </span>
                </h1>
                
                <p className="text-slate-500 text-sm sm:text-base lg:text-lg max-w-xl leading-relaxed">
                  Real-time PZEM-004T sensor telemetry and ESP32 IoT monitoring to track power consumption, enforce daily energy limits, and reduce electricity costs. Gain total, unified visibility into your connected appliances and loads.
                </p>
                
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-2">
                  <Link 
                    to="/auth?mode=signup" 
                    className="px-7 sm:px-8 py-3.5 sm:py-4 bg-gradient-to-r from-[#35259B] via-[#2143B8] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] text-white font-bold text-xs sm:text-sm tracking-wider uppercase rounded-full shadow-lg shadow-sky-500/15 hover:shadow-sky-500/30 transition-all duration-300 active:scale-95 flex items-center gap-2"
                  >
                    <span>Start Monitoring</span>
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </Link>
                  <Link 
                    to="/auth" 
                    className="px-7 sm:px-8 py-3.5 sm:py-4 bg-white border border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-100 hover:border-slate-300 font-bold text-xs sm:text-sm tracking-wider uppercase rounded-full transition-all duration-200 active:scale-95 shadow-sm"
                  >
                    View Demo
                  </Link>
                </div>
              </div>

              {/* Right Column App Hologram Card */}
              <div className="lg:col-span-6 relative">
                <div className="relative w-full aspect-square sm:aspect-[4/3] lg:aspect-square rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white p-2">
                  <img
                    alt="Smart Home Dashboard Hologram"
                    className="w-full h-full object-cover rounded-2xl opacity-90"
                    src="/smart-home-hologram.jpg"
                    onError={(e) => {
                      if (!e.target.dataset.triedFallback) {
                        e.target.dataset.triedFallback = 'true';
                        e.target.src = '/dashboard-hologram.jpg';
                      }
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-white/80 via-transparent to-transparent pointer-events-none rounded-2xl"></div>
                  
                  {/* Floating Metric Badge */}
                  <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 p-4 sm:p-5 bg-white/95 backdrop-blur-xl border border-slate-200/60 rounded-2xl flex items-center justify-between shadow-lg">
                    <div className="flex flex-col">
                      <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest">
                        Live System Load
                      </span>
                      <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                        2.4{" "}
                        <span className="text-sm sm:text-base font-semibold text-slate-500">
                          kW
                        </span>
                      </span>
                    </div>
                    
                    <div className="w-12 h-12 sm:w-14 sm:h-14 relative flex items-center justify-center">
                      <svg
                        className="w-full h-full drop-shadow-[0_0_8px_rgba(14,165,233,0.3)]"
                        viewBox="0 0 36 36"
                      >
                        <path
                          className="text-slate-100"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.5"
                        ></path>
                        <path
                          className="text-[#0EA5E9]"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeDasharray="65, 100"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        ></path>
                      </svg>
                      <span className="absolute text-[#0EA5E9] material-symbols-outlined text-[20px]">
                        bolt
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* Features Section */}
          <section id="features" className="w-full py-16 sm:py-20 px-4 sm:px-6 relative z-10 bg-white border-y border-slate-200/50">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-12 sm:mb-16">
                <span className="text-[#0EA5E9] font-bold text-xs uppercase tracking-widest bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
                  FEATURES
                </span>
                <h2 className="font-extrabold text-2xl sm:text-4xl text-slate-900 mt-4 mb-3">
                  Real-Time IoT Energy Control
                </h2>
                <p className="text-slate-500 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
                  Purpose-built IoT hardware and web dashboard for continuous AC power monitoring, automated relay protection, and immediate Fast2SMS threshold alerts.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                {/* Feature 1 */}
                <div className="group p-6 sm:p-8 bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 rounded-3xl transition-all duration-300 relative overflow-hidden hover:shadow-lg shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center mb-6 border border-sky-100/50 relative z-10 group-hover:scale-110 transition-transform duration-300">
                    <span className="material-symbols-outlined text-[24px]">
                      speed
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2 relative z-10">
                    Real-Time Telemetry
                  </h3>
                  <p className="text-slate-500 text-sm leading-relaxed relative z-10">
                    Visualize power draw down to the second. Identify energy hogs instantly with dynamic voltage, current, frequency, and power-factor streams.
                  </p>
                </div>

                {/* Feature 2 */}
                <div className="group p-6 sm:p-8 bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 rounded-3xl transition-all duration-300 relative overflow-hidden hover:shadow-lg shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-[#35259B] flex items-center justify-center mb-6 border border-indigo-100/50 relative z-10 group-hover:scale-110 transition-transform duration-300">
                    <span className="material-symbols-outlined text-[24px]">
                      payments
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2 relative z-10">
                    Cost & Tariff Tracking
                  </h3>
                  <p className="text-slate-500 text-sm leading-relaxed relative z-10">
                    Automatic rupee calculation (₹ / kWh) computed directly against authentic sensor readings for accurate daily and 30-day bill projections.
                  </p>
                </div>

                {/* Feature 3 */}
                <div className="group p-6 sm:p-8 bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 rounded-3xl transition-all duration-300 relative overflow-hidden hover:shadow-lg shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mb-6 border border-amber-100/50 relative z-10 group-hover:scale-110 transition-transform duration-300">
                    <span className="material-symbols-outlined text-[24px]">
                      notifications_active
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2 relative z-10">
                    Fast2SMS Alerts & Relay
                  </h3>
                  <p className="text-slate-500 text-sm leading-relaxed relative z-10">
                    Receive proactive SMS notifications on power surges, accompanied by an automated countdown relay to protect hardware and avoid bill spikes.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Savings Graph Section */}
          <section id="savings" className="w-full py-16 sm:py-20 px-4 sm:px-6 relative z-10 bg-slate-50">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
              
              {/* Savings graphic box (left) */}
              <div className="order-2 lg:order-1 relative h-[360px] sm:h-[380px] w-full p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-xl flex flex-col justify-end">
                <div className="absolute top-6 sm:top-8 left-6 sm:left-8">
                  <span className="font-mono text-xs font-bold text-slate-400 block mb-1">
                    ESTIMATED MONTHLY SAVINGS
                  </span>
                  <span className="text-3xl font-extrabold text-[#35259B]">
                    ₹ 2,850.00
                  </span>
                </div>
                
                {/* Bar Graph UI mockup */}
                <div className="w-full h-40 sm:h-44 flex items-end justify-between gap-3 sm:gap-3.5 border-b border-slate-100 pb-4">
                  <div className="w-full bg-[#0EA5E9]/20 rounded-t-lg h-[30%] relative group hover:bg-[#0EA5E9]/40 transition-colors">
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 font-mono text-[10px] text-[#0EA5E9] font-bold">
                      Mar
                    </div>
                  </div>
                  <div className="w-full bg-[#0EA5E9]/40 rounded-t-lg h-[45%] relative group hover:bg-[#0EA5E9]/60 transition-colors">
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 font-mono text-[10px] text-[#0EA5E9] font-bold">
                      Apr
                    </div>
                  </div>
                  <div className="w-full bg-[#35259B]/40 rounded-t-lg h-[60%] relative group hover:bg-[#35259B]/60 transition-colors">
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 font-mono text-[10px] text-[#35259B] font-bold">
                      May
                    </div>
                  </div>
                  <div className="w-full bg-gradient-to-t from-[#35259B] to-[#0EA5E9] rounded-t-lg h-[85%] relative group transition-colors shadow-[0_-8px_20px_rgba(53,37,155,0.15)]">
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 font-mono text-[10px] text-white font-bold">
                      Jun
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mt-2 font-bold tracking-widest">
                  <span>MARCH</span>
                  <span>JUNE</span>
                </div>
              </div>

              {/* Text content (right) */}
              <div className="order-1 lg:order-2 flex flex-col gap-5 sm:gap-6">
                <span className="text-[#35259B] font-bold text-xs uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full w-fit border border-indigo-100/50">
                  SAVINGS IMPACT
                </span>
                <h2 className="font-extrabold text-2xl sm:text-4xl text-slate-900 leading-tight">
                  Measurable Cost Impact.
                </h2>
                <p className="text-slate-500 leading-relaxed text-sm sm:text-base">
                  Track accurate power draw down to the second. By identifying heavy electrical loads and enforcing daily kWh limits, you eliminate standby energy drain and prevent high utility bill slabs.
                </p>
                
                <ul className="flex flex-col gap-3.5 mt-1">
                  <li className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#0EA5E9] text-[20px] font-bold">
                      check_circle
                    </span>
                    <span className="font-semibold text-slate-700 text-sm sm:text-base">
                      Identify phantom loads automatically
                    </span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#0EA5E9] text-[20px] font-bold">
                      check_circle
                    </span>
                    <span className="font-semibold text-slate-700 text-sm sm:text-base">
                      Enforce daily energy limits with auto-cutoff
                    </span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#0EA5E9] text-[20px] font-bold">
                      check_circle
                    </span>
                    <span className="font-semibold text-slate-700 text-sm sm:text-base">
                      Detailed Indian Rupee (₹) cost analytics
                    </span>
                  </li>
                </ul>
              </div>

            </div>
          </section>

          {/* Call to Action card section */}
          <section id="contact" className="w-full py-12 sm:py-16 px-4 sm:px-6 relative z-10">
            <div className="max-w-4xl mx-auto text-center relative z-20">
              <div className="w-full rounded-[2rem] sm:rounded-[2.5rem] bg-gradient-to-br from-[#35259B] via-[#2143B8] to-[#0EA5E9] p-8 sm:p-14 text-white flex flex-col items-center gap-5 sm:gap-6 shadow-2xl relative overflow-hidden">
                <div className="absolute inset-0 bg-white/[0.02] mix-blend-overlay pointer-events-none"></div>
                
                <h2 className="font-extrabold text-2xl sm:text-4xl lg:text-5xl text-white tracking-tight relative z-10 leading-tight">
                  Join the Energy Revolution
                </h2>
                
                <p className="text-indigo-100 text-xs sm:text-base max-w-xl leading-relaxed relative z-10">
                  Take control of your electricity consumption. Equip your home with real-time ESP32 IoT telemetry and automated relay protection to operate at peak efficiency.
                </p>
                
                <Link 
                  to="/auth?mode=signup" 
                  className="mt-4 px-8 sm:px-10 py-3.5 sm:py-4 bg-white text-[#2143B8] hover:text-[#35259B] font-bold text-xs sm:text-sm tracking-wider uppercase rounded-full shadow-lg shadow-sky-950/20 hover:bg-slate-50 transition-all duration-300 active:scale-95 group relative overflow-hidden"
                >
                  <span className="relative z-10">Get Started Now</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-slate-100 border-t border-slate-200 py-12 sm:py-16 mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-12">
          
          <div className="col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <img
                alt="WattWise Logo"
                className="h-6 w-auto object-contain"
                src="/logo.jpg"
              />
              <span className="font-bold text-base text-slate-900 tracking-tight">
                WattWise
              </span>
            </div>
            <p className="text-slate-500 text-xs leading-relaxed">
              IoT-based energy monitoring, PZEM-004T sensor telemetry, and automated threshold protection.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-widest mb-1">
              Resources
            </h4>
            <a className="text-slate-500 hover:text-[#0EA5E9] text-xs transition-colors" href="#features">Support</a>
            <a className="text-slate-500 hover:text-[#0EA5E9] text-xs transition-colors" href="#features">API Reference</a>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-widest mb-1">
              Legal
            </h4>
            <a className="text-slate-500 hover:text-[#0EA5E9] text-xs transition-colors" href="#features">Privacy Policy</a>
            <a className="text-slate-500 hover:text-[#0EA5E9] text-xs transition-colors" href="#features">Terms of Service</a>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-widest mb-1">
              Social
            </h4>
            <div className="flex gap-4">
              <a className="text-slate-500 hover:text-[#35259B] transition-colors" href="#share">
                <span className="material-symbols-outlined text-[20px]">share</span>
              </a>
              <a className="text-slate-500 hover:text-[#0EA5E9] transition-colors" href="#global">
                <span className="material-symbols-outlined text-[20px]">public</span>
              </a>
            </div>
          </div>

        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-slate-200 text-center">
          <p className="text-slate-500 text-[11px]">
            &copy; {new Date().getFullYear()} WattWise IoT Systems. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;