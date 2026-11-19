import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import API from "../services/api";
import { useTheme } from "../context/ThemeContext";

function SettingsPage() {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const [settings, setSettings] = useState(null);
  const [profile, setProfile] = useState({ name: "", mobile: "" });
  const [ratePerKWh, setRatePerKWh] = useState(8);
  const [apiKey, setApiKey] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingTariff, setSavingTariff] = useState(false);
  const [savingSms, setSavingSms] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    let active = true;
    API.get("/settings")
      .then((response) => {
        if (!active) return;
        setSettings(response.data);
        setProfile({
          name: response.data.user.name || "",
          mobile: response.data.user.mobile || "",
        });
        if (response.data.ratePerKWh !== undefined || response.data.user?.ratePerKWh !== undefined) {
          setRatePerKWh(response.data.ratePerKWh ?? response.data.user?.ratePerKWh ?? 8);
        }
      })
      .catch((error) => {
        console.error("Could not load settings:", error);
        if (active) {
          setFeedback({
            type: "error",
            message:
              error.response?.data?.message || "Could not load account settings.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const response = await API.put("/settings/profile", profile);
      setSettings((current) => ({ ...current, user: response.data.user }));
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
        localStorage.setItem(
          "user",
          JSON.stringify({ ...storedUser, ...response.data.user })
        );
      } catch (error) {
        console.error("Could not update the cached profile:", error);
      }
      setFeedback({ type: "success", message: response.data.message });
    } catch (error) {
      console.error("Could not save profile:", error);
      setFeedback({
        type: "error",
        message:
          error.response?.data?.message || "Could not save profile settings.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const saveTariff = async (event) => {
    event.preventDefault();
    setSavingTariff(true);
    setFeedback(null);
    try {
      const parsed = parseFloat(ratePerKWh);
      if (isNaN(parsed) || parsed < 0) {
        setFeedback({
          type: "error",
          message: "Please enter a valid non-negative tariff rate (₹ / kWh).",
        });
        setSavingTariff(false);
        return;
      }
      const response = await API.put("/settings/tariff", { ratePerKWh: parsed });
      setRatePerKWh(response.data.ratePerKWh);
      setSettings((current) => ({
        ...current,
        ratePerKWh: response.data.ratePerKWh,
        user: { ...current?.user, ratePerKWh: response.data.ratePerKWh },
      }));
      setFeedback({
        type: "success",
        message: response.data.message || `Tariff rate updated to ₹${response.data.ratePerKWh} / kWh.`,
      });
    } catch (error) {
      console.error("Could not save tariff rate:", error);
      setFeedback({
        type: "error",
        message:
          error.response?.data?.message || "Could not save electricity tariff rate.",
      });
    } finally {
      setSavingTariff(false);
    }
  };

  const saveSmsConfig = async (event) => {
    event.preventDefault();
    setSavingSms(true);
    setFeedback(null);
    try {
      const response = await API.put("/settings/sms", { apiKey });
      setSettings((current) => ({ ...current, sms: response.data.sms }));
      setApiKey("");
      setFeedback({ type: "success", message: response.data.message });
    } catch (error) {
      console.error("Could not configure Fast2SMS:", error);
      setFeedback({
        type: "error",
        message:
          error.response?.data?.message || "Could not configure Fast2SMS.",
      });
    } finally {
      setSavingSms(false);
    }
  };

  const sendTestSms = async () => {
    setSendingTest(true);
    setFeedback(null);
    try {
      const response = await API.post("/settings/test-sms");
      setFeedback({ type: "success", message: response.data.message });
    } catch (error) {
      console.error("Could not send test SMS:", error);
      setFeedback({
        type: "error",
        message:
          error.response?.data?.message || "Could not send the test SMS.",
      });
    } finally {
      setSendingTest(false);
    }
  };

  const isAdmin = settings?.user?.role === "admin";

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900/50 p-4 sm:p-6 lg:p-8 text-slate-700 dark:text-slate-300 font-inter transition-colors">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 sm:gap-8">
          <header>
            <span className="font-label-caps text-[10px] font-bold uppercase tracking-widest text-[#0EA5E9] flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#0EA5E9] animate-pulse"></span>
              PREFERENCES & INTEGRATIONS
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Settings</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
              Configure profile notifications, electricity tariff rates, Fast2SMS gateway credentials, and theme display
            </p>
          </header>

          {feedback && (
            <p
              role="status"
              className={`rounded-2xl border p-4 text-sm flex items-center gap-2.5 ${
                feedback.type === "error"
                  ? "border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400"
                  : "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {feedback.type === "error" ? "error" : "check_circle"}
              </span>
              <span>{feedback.message}</span>
            </p>
          )}

          <section className="rounded-3xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 p-5 sm:p-8 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-[#0EA5E9]">person</span>
              Profile and Notifications
            </h2>
            <form onSubmit={saveProfile} className="grid gap-5 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Full Name *
                <input
                  type="text"
                  required
                  minLength={2}
                  value={profile.name}
                  onChange={(event) =>
                    setProfile({ ...profile, name: event.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none text-sm font-normal"
                />
              </label>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Mobile Number for SMS Alerts
                <input
                  type="tel"
                  value={profile.mobile}
                  onChange={(event) =>
                    setProfile({ ...profile, mobile: event.target.value })
                  }
                  placeholder="10 digits or +91"
                  className="mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none font-mono text-sm font-normal"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-gradient-to-r from-[#35259B] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] px-6 py-3 text-xs font-bold tracking-wider text-white uppercase shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all disabled:opacity-60"
                >
                  {savingProfile ? "SAVING..." : "SAVE PROFILE"}
                </button>
                <span className="text-xs text-slate-400">
                  Use a 10-digit Indian number or +91 format.
                </span>
              </div>
            </form>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-700/60 pt-6">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Theme Appearance</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Toggle between modern Clean Light mode and Cyber Dark mode.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isDarkMode}
                onClick={toggleDarkMode}
                className={`relative h-7 w-14 rounded-full transition-colors ${
                  isDarkMode ? "bg-[#35259B]" : "bg-slate-200 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all shadow-sm ${
                    isDarkMode ? "left-8" : "left-1"
                  }`}
                />
              </button>
            </div>
            <p className="mt-5 text-xs text-slate-400">
              Email alerts remain enabled for system event logging and daily energy threshold notifications.
            </p>
          </section>

          {/* Electricity Tariff Configuration */}
          <section className="rounded-3xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 p-5 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#0EA5E9]">payments</span>
                  Electricity Tariff Configuration
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Configure the unit electricity cost per kilowatt-hour (₹ / kWh) for your regional power provider.
                </p>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 px-3.5 py-2">
                <span className="material-symbols-outlined text-[#0EA5E9] text-[20px]">bolt</span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Rate</div>
                  <div className="font-mono font-extrabold text-sm text-[#0EA5E9]">
                    ₹{Number(ratePerKWh || 8).toFixed(2)} / kWh
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              Updating this value immediately recalculates real-time estimated energy expenditure, daily costs, and 30-day projected bills across your <strong className="text-slate-700 dark:text-slate-200">Dashboard</strong>, <strong className="text-slate-700 dark:text-slate-200">Analytics</strong>, and <strong className="text-slate-700 dark:text-slate-200">Device Monitor</strong>.
            </p>

            <form onSubmit={saveTariff} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Cost Per Unit (₹ / kWh) *
                  <div className="relative mt-2">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none font-bold text-slate-400 text-sm">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1000"
                      required
                      value={ratePerKWh}
                      onChange={(event) => setRatePerKWh(event.target.value)}
                      placeholder="8.00"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-4 py-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none font-mono text-sm font-normal"
                    />
                  </div>
                </label>

                <div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
                    Quick Select Common Tariffs
                  </span>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    {[5, 6.5, 7.5, 8, 9, 10, 12].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRatePerKWh(preset)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all border ${
                          Number(ratePerKWh) === preset
                            ? "bg-[#0EA5E9] text-white border-[#0EA5E9] shadow-sm shadow-sky-500/20"
                            : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9]"
                        }`}
                      >
                        ₹{preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="submit"
                  disabled={savingTariff}
                  className="rounded-xl bg-gradient-to-r from-[#35259B] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] px-6 py-3 text-xs font-bold tracking-wider text-white uppercase shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all disabled:opacity-60 flex items-center gap-2"
                >
                  {savingTariff ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-[16px]">sync</span>
                      <span>SAVING TARIFF...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">save</span>
                      <span>SAVE TARIFF RATE</span>
                    </>
                  )}
                </button>
                <span className="text-xs text-slate-400">
                  Standard Indian domestic slabs typically average between ₹6 to ₹10 / kWh.
                </span>
              </div>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 p-5 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-500">sms</span>
                  Fast2SMS Gateway Integration
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Provider: Fast2SMS Quick SMS API Service
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold border ${
                  settings?.sms?.configured
                    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50"
                    : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50"
                }`}
              >
                {settings?.sms?.configured ? "CONFIGURED" : "NOT CONFIGURED"}
              </span>
            </div>

            {isAdmin ? (
              <form onSubmit={saveSmsConfig} className="mt-6 space-y-4">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Fast2SMS API Key
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={apiKey}
                    onChange={(event) => setApiKey(event.target.value)}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3.5 text-slate-800 dark:text-slate-100 focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] outline-none font-mono text-sm font-normal"
                    placeholder={
                      settings?.sms?.configured
                        ? "Enter a new key to replace the configured key"
                        : "Paste the Fast2SMS API key"
                    }
                  />
                </label>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The key is securely sent to the backend over the authenticated session
                  and is never returned by settings APIs. Set FAST2SMS_API_KEY in your
                  hosting environment for permanent persistence.
                </p>
                <button
                  type="submit"
                  disabled={savingSms || !apiKey.trim()}
                  className="rounded-xl bg-gradient-to-r from-[#35259B] to-[#0EA5E9] hover:from-[#2143B8] hover:to-[#0EA5E9] px-6 py-3 text-xs font-bold tracking-wider text-white uppercase shadow-md shadow-sky-500/10 hover:shadow-sky-500/25 transition-all disabled:opacity-60"
                >
                  {savingSms ? "SAVING..." : "SAVE FAST2SMS KEY"}
                </button>
              </form>
            ) : (
              <p className="mt-6 rounded-xl bg-slate-50 dark:bg-slate-900 p-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
                Only administrators can change provider credentials. Ask an
                administrator to configure Fast2SMS, or set FAST2SMS_API_KEY
                in the backend hosting environment.
              </p>
            )}

            <div className="mt-6 border-t border-slate-100 dark:border-slate-700/60 pt-5">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Test destination: <strong className="text-slate-900 dark:text-white font-mono">{settings?.user?.mobile || "No mobile saved"}</strong>
              </p>
              <button
                type="button"
                disabled={sendingTest || !settings?.user?.mobile}
                onClick={sendTestSms}
                className="mt-3 rounded-xl border border-sky-200 dark:border-sky-800 px-5 py-2.5 text-xs font-bold text-[#0EA5E9] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors disabled:opacity-50"
              >
                {sendingTest ? "SENDING TEST SMS..." : "SEND TEST SMS"}
              </button>
              <p className="mt-3 text-xs text-slate-400">
                Fast2SMS acceptance response verifies credentials and account balance; delivery depends on telecom routing.
              </p>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}

export default SettingsPage;