import { useState, useEffect } from "react";
import { StaffMember, Jobsheet } from "./types.ts";
import LoginScreen from "./components/LoginScreen.tsx";
import Dashboard from "./components/Dashboard.tsx";
import JobsheetScreen from "./components/JobsheetScreen.tsx";
import { ClipboardList, Shield, Wrench, ChevronLeft, ArrowRight, UserCheck, Bell, X, Info, CheckCircle2, Settings, Volume2, VolumeX, Trash2, Check } from "lucide-react";

type ActivePage = "LOGIN" | "DASHBOARD" | "JOBSHEET";

export default function App() {
  const [currentStaff, setCurrentStaff] = useState<StaffMember | null>(() => {
    const saved = localStorage.getItem("pro7_staff_session");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [activePage, setActivePage] = useState<ActivePage>(currentStaff ? "DASHBOARD" : "LOGIN");
  const [activeJobsheetId, setActiveJobsheetId] = useState<number | undefined>(undefined);
  const [initialPlateCheck, setInitialPlateCheck] = useState<string | undefined>(undefined);
  const [initialJobsheetStep, setInitialJobsheetStep] = useState<1 | 2>(1);

  // App Settings & Theme State
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("pro7_app_theme") as "dark" | "light") || "light";
  });
  const [showSettings, setShowSettings] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem("pro7_sound_enabled") !== "false";
  });
  const [alertInterval, setAlertInterval] = useState(() => {
    return localStorage.getItem("pro7_alert_interval") || "30";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "light") {
      root.classList.add("theme-light");
      root.classList.remove("theme-dark");
    } else {
      root.classList.add("theme-dark");
      root.classList.remove("theme-light");
    }
  }, [theme]);

  // Scroll to top whenever page changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activePage]);

  // Notifications State Management
  const [notifications, setNotifications] = useState<any[]>([]);
  const [toast, setToast] = useState<{ id: number; title: string; body: string } | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!currentStaff) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    // 1. Setup simulated client FCM registration token
    let fcmToken = localStorage.getItem("pro7_fcm_simulated_token");
    if (!fcmToken) {
      fcmToken = "fcm_channel_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
      localStorage.setItem("pro7_fcm_simulated_token", fcmToken);
    }

    // 2. Register token maps with server
    fetch("/api/notifications/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: fcmToken,
        role: currentStaff.role,
        username: currentStaff.username,
      })
    })
      .then((res) => res.json())
      .then((data) => console.log("[FCM REGISTERED SUCCESS]:", data))
      .catch((err) => console.error("[FCM REGISTERED ERROR]:", err));

    // 3. Keep open SSE channels for instantaneous alerts
    const sse = new EventSource("/api/notifications/stream");
    sse.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === "INIT") {
          setNotifications(payload.history || []);
        } else {
          // Append new alert event
          setNotifications((prev) => [payload, ...prev].slice(0, 50));

          // Check if this notification crosses role triggers
          const isRelevant =
            currentStaff.role === "ADMIN" ||
            payload.targetRole === "ADMIN" ||
            (payload.targetRole === "MECHANIC" && payload.targetUsername === currentStaff.username);

          if (isRelevant) {
            setUnreadCount((c) => c + 1);
            setToast({ id: Date.now(), title: payload.title, body: payload.body });
            
            // Auto hide toast after 6s
            const currentId = Date.now();
            setTimeout(() => {
              setToast((t) => (t && t.id >= currentId ? null : t));
            }, 6000);
          }
        }
      } catch (e) {
        console.error("SSE socket error:", e);
      }
    };

    return () => {
      sse.close();
    };
  }, [currentStaff]);

  // Sync staff session to browser cache for rapid revisits without typing PINs
  const handleLoginSuccess = (member: StaffMember) => {
    setCurrentStaff(member);
    localStorage.setItem("pro7_staff_session", JSON.stringify(member));
    if (member.theme) {
      setTheme(member.theme as "dark" | "light");
      localStorage.setItem("pro7_app_theme", member.theme);
    }
    setActivePage("DASHBOARD");
  };

  const updateThemeInDb = async (newTheme: "dark" | "light") => {
    if (currentStaff) {
      try {
        await fetch("/api/staff/theme", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: currentStaff.username, theme: newTheme })
        });
        const updatedStaff = { ...currentStaff, theme: newTheme };
        setCurrentStaff(updatedStaff);
        localStorage.setItem("pro7_staff_session", JSON.stringify(updatedStaff));
      } catch (e) {
        console.error("Failed to update theme on server:", e);
      }
    }
  };

  const handleLogout = () => {
    setCurrentStaff(null);
    localStorage.removeItem("pro7_staff_session");
    setActivePage("LOGIN");
  };

  const handleOpenJobsheet = (jobsheetId?: number, initialPlate?: string, startStep: 1 | 2 = 1) => {
    setActiveJobsheetId(jobsheetId);
    setInitialPlateCheck(initialPlate);
    setInitialJobsheetStep(startStep);
    setActivePage("JOBSHEET");
  };

  const handleNewJobsheet = () => {
    setActiveJobsheetId(undefined);
    setInitialPlateCheck(undefined);
    setInitialJobsheetStep(1);
    setActivePage("JOBSHEET");
  };

  const handleSaveSuccess = () => {
    setActivePage("DASHBOARD");
  };

  return (
    <div className="bg-zinc-950 min-h-screen text-zinc-100 font-sans selection:bg-amber-500 selection:text-zinc-950 transition-colors duration-200">
      
      {/* 1. Login Authentication View */}
      {activePage === "LOGIN" && (
        <LoginScreen 
          onLoginSuccess={handleLoginSuccess} 
          onThemeChange={(newTheme) => {
            setTheme(newTheme);
            localStorage.setItem("pro7_app_theme", newTheme);
          }}
        />
      )}

      {/* 2. Shop Telemetry Dashboard View */}
      {activePage === "DASHBOARD" && currentStaff && (
        <div className="animate-fade-in">
          <Dashboard
            currentStaff={currentStaff}
            onLogout={handleLogout}
            onOpenJobsheet={handleOpenJobsheet}
            onNewJobsheet={handleNewJobsheet}
            onOpenSettings={() => setShowSettings(true)}
          />
        </div>
      )}

      {/* 3. Primary Jobsheet Creator / Worksheet Form */}
      {activePage === "JOBSHEET" && currentStaff && (
        <div className="animate-fade-in">
          <JobsheetScreen
            currentStaff={currentStaff}
            jobsheetId={activeJobsheetId}
            initialPlate={initialPlateCheck}
            initialStep={initialJobsheetStep}
            onBack={() => setActivePage("DASHBOARD")}
            onSaveSuccess={handleSaveSuccess}
          />
        </div>
      )}

      {/* 5. In-App sliding Push Notification Toast Banner */}
      {toast && (
        <div id="push-toast-banner" className="fixed top-5 right-5 sm:right-6 left-5 sm:left-auto z-50 max-w-sm w-full bg-zinc-905 border border-amber-500 rounded-lg p-4 shadow-2xl animate-fade-in flex gap-3">
          <div className="bg-amber-500/10 p-2 rounded text-amber-500 shrink-0 self-start">
            <Bell className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-mono font-bold tracking-widest text-amber-500 uppercase">FCM PUSH NOTIFICATION</p>
            <p className="text-sm font-bold text-zinc-100 mt-0.5">{toast.title}</p>
            <p className="text-xs text-zinc-350 mt-1">{toast.body}</p>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-zinc-400 hover:text-zinc-100 font-mono text-[10px] uppercase h-fit py-0.5 px-1.5 bg-zinc-900 border border-zinc-800 rounded shrink-0 transition"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* 6. Floated Hub Alert Bell icon & COLLAPSIBLE ALERT DRAWER */}
      {currentStaff && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-40 flex flex-col items-end">
          {/* Notifications Drawer */}
          {showNotifications && (
            <div id="fcm-notifications-feed" className="w-80 max-h-96 bg-zinc-905 border border-zinc-800 rounded-lg shadow-2xl mb-3 flex flex-col overflow-hidden animate-fade-in">
              <div className="p-3 bg-zinc-900 border-b border-zinc-850 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-mono font-bold uppercase text-zinc-100 tracking-wider">Push Feed</span>
                </div>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-zinc-400 hover:text-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* List body */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2 max-h-72 bg-zinc-950">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-zinc-500">
                    <Info className="w-7 h-7 mx-auto mb-1.5 stroke-1" />
                    <p className="text-xs font-mono">Telemetry ledger empty.</p>
                  </div>
                ) : (
                  notifications.map((item, idx) => {
                    const isTargeted = currentStaff.role === "ADMIN" ||
                      (item.targetRole === "MECHANIC" && item.targetUsername === currentStaff.username) ||
                      item.type === "CUSTOMER_ALERT";

                    return (
                      <div
                        key={item.id || idx}
                        className={`p-2.5 rounded border text-xs leading-relaxed transition ${
                          isTargeted
                            ? "bg-amber-500/5 border-amber-500/20 text-zinc-100"
                            : "bg-zinc-900/40 border-zinc-850 text-zinc-400"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[9px] font-mono font-bold px-1 py-0.2 rounded ${
                            item.type === "ASSIGNMENT"
                              ? "bg-amber-600/10 text-amber-400"
                              : item.type === "STATUS_UPDATE"
                              ? "bg-blue-600/10 text-blue-400"
                              : "bg-emerald-600/10 text-emerald-400"
                          }`}>
                            {item.type}
                          </span>
                          <span className="text-[9px] font-mono text-zinc-500">
                            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="font-bold text-zinc-100 mt-1.5">{item.title}</p>
                        <p className="text-[11px] text-zinc-350 mt-0.5">{item.body}</p>
                        {item.plateNumber && (
                          <div className="mt-1 flex items-center gap-1">
                            <span className="text-[9px] font-mono bg-zinc-900 px-1 rounded text-zinc-400">
                              Plate: {item.plateNumber}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-2 bg-zinc-950 border-t border-zinc-850 text-center">
                <button
                  onClick={() => setNotifications([])}
                  className="text-[10px] font-mono text-amber-500 hover:text-amber-400"
                >
                  PURGE telemetries
                </button>
              </div>
            </div>
          )}

          {/* Floated Circle Bell Button */}
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setUnreadCount(0);
            }}
            className="w-12 h-12 bg-amber-500 hover:bg-amber-600 text-black rounded-full flex items-center justify-center shadow-2xl relative active:scale-95 transition-transform cursor-pointer"
            title="Notification Center Feed"
          >
            <Bell className="w-5 h-5 leading-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-[10px] font-bold font-mono flex items-center justify-center shadow-lg border border-zinc-900 animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* 7. Beautifully Crafted Settings Modal Overlay */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-zinc-905 border border-zinc-850 w-full max-w-md rounded-lg shadow-2xl overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="p-4 bg-zinc-900 border-b border-zinc-850 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white">App Preferences</h3>
              </div>
              <button 
                onClick={() => setShowSettings(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5 flex-1 overflow-y-auto">
              
              {/* Theme Selector */}
              <div className="space-y-2.5">
                <label className="text-[10px] font-mono font-bold tracking-wider text-zinc-400 uppercase">
                  Workspace Visual Theme
                </label>
                <div className="grid grid-cols-2 gap-3.5">
                  {/* Theme 1: Classic Obsidian (Dark) */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("dark");
                      localStorage.setItem("pro7_app_theme", "dark");
                      updateThemeInDb("dark");
                    }}
                    className={`p-3.5 rounded border text-left flex flex-col justify-between h-24 transition duration-200 cursor-pointer relative ${
                      theme === "dark" 
                        ? "bg-zinc-900 border-amber-500 text-white shadow-md shadow-amber-500/5" 
                        : "bg-zinc-950/40 border-zinc-850 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold font-mono">CLASSIC OBSIDIAN</p>
                      <p className="text-[9px] text-zinc-500 mt-1">Glow Dark Slate / Amber accents</p>
                    </div>
                    {theme === "dark" && (
                      <span className="absolute top-2 right-2 bg-amber-500 text-black rounded-full p-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <div className="flex gap-1.5 mt-auto">
                      <span className="w-3 h-3 rounded-full bg-[#070708] border border-zinc-800" />
                      <span className="w-3 h-3 rounded-full bg-amber-500" />
                      <span className="w-3 h-3 rounded-full bg-emerald-500" />
                    </div>
                  </button>

                  {/* Theme 2: Alpine Crimson (Light) */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("light");
                      localStorage.setItem("pro7_app_theme", "light");
                      updateThemeInDb("light");
                    }}
                    className={`p-3.5 rounded border text-left flex flex-col justify-between h-24 transition duration-200 cursor-pointer relative ${
                      theme === "light" 
                        ? "bg-zinc-905 border-red-600 text-zinc-900 shadow-md" 
                        : "bg-zinc-950/40 border-zinc-850 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold font-mono">ALPINE CRIMSON</p>
                      <p className="text-[9px] text-zinc-500 mt-1">Bright White Canvas / Red highlights</p>
                    </div>
                    {theme === "light" && (
                      <span className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <div className="flex gap-1.5 mt-auto">
                      <span className="w-3 h-3 rounded-full bg-white border border-zinc-300" />
                      <span className="w-3 h-3 rounded-full bg-red-600" />
                      <span className="w-3 h-3 rounded-full bg-zinc-900" />
                    </div>
                  </button>
                </div>
              </div>

              {/* Sound Alerts Settings */}
              <div className="space-y-2.5 pt-1.5 border-t border-zinc-900">
                <div className="flex justify-between items-center">
                  <div>
                    <label className="text-[10px] font-mono font-bold tracking-wider text-zinc-400 uppercase block">
                      Sound Feedback FX
                    </label>
                    <span className="text-[9px] text-zinc-500 font-mono">Simulate beep prompts for telemetry actions</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !soundEnabled;
                      setSoundEnabled(next);
                      localStorage.setItem("pro7_sound_enabled", String(next));
                    }}
                    className={`p-1.5 rounded border transition ${
                      soundEnabled 
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-500" 
                        : "bg-zinc-900 border-zinc-800 text-zinc-500"
                    }`}
                    title={soundEnabled ? "Audio Enabled" : "Audio Disabled"}
                  >
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Telemetry Refresh Alerts Dropdown */}
              <div className="space-y-2 pt-2 border-t border-zinc-900">
                <label className="text-[10px] font-mono font-bold tracking-wider text-zinc-400 uppercase block">
                  FCM Push Alert Stream Rate
                </label>
                <select
                  value={alertInterval}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAlertInterval(val);
                    localStorage.setItem("pro7_alert_interval", val);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded p-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="15">Instant Real-time (15 seconds)</option>
                  <option value="30">Standard Buffer (30 seconds)</option>
                  <option value="60">Coarse Telemetry (60 seconds)</option>
                  <option value="0">Deactivated Stream Alerts</option>
                </select>
              </div>

              {/* Maintenance Area */}
              <div className="space-y-2 pt-2 border-t border-zinc-900">
                <label className="text-[10px] font-mono font-bold tracking-wider text-zinc-400 uppercase block">
                  Cache Ledger Maintenance
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Are you sure you want to purge all local staff sessions and preferences? This will log you out.")) {
                      localStorage.clear();
                      window.location.reload();
                    }
                  }}
                  className="w-full bg-red-950/20 hover:bg-red-950/40 border border-red-900/30 hover:border-red-500/50 text-red-400 font-mono text-[10px] font-bold uppercase py-2.5 rounded transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Purge App Ledger Cache</span>
                </button>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-zinc-900 border-t border-zinc-850 text-right">
              <button
                onClick={() => setShowSettings(false)}
                className="bg-amber-500 hover:bg-amber-600 text-black font-mono text-[10px] font-black uppercase px-4 py-2 rounded shadow transition active:scale-95 cursor-pointer"
              >
                APPLY PREFERENCES
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
