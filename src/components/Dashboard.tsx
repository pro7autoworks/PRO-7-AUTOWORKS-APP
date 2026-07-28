import React, { useState, useEffect } from "react";
import { 
  Search, Car, DollarSign, Clock, CheckCircle2, 
  AlertCircle, TrendingUp, LogOut, ChevronRight, 
  Plus, Calendar, Phone, User, Settings, Layers,
  MessageSquare, ExternalLink, Upload, AlertTriangle,
  Menu, X, Shield, FileSpreadsheet, FileText,
  Wrench, CheckSquare, Printer, Camera, Video, Play, Pencil
} from "lucide-react";
import { Jobsheet, DashboardStats, StaffMember } from "../types.ts";
import { formatPlateNumber, formatMileageToDisplay, formatPhoneNumber, formatDateToDisplay } from "../utils/format.ts";
import { VideoThumbnailPreview } from "./VideoThumbnailPreview.tsx";

// Helper to strip the role suffix from the name (e.g. "SHAHRIL (DIRECTOR)" -> name: "SHAHRIL", role: "DIRECTOR")
function parseStaffInfo(fullName: string) {
  const match = fullName.match(/^([^(]+)(?:\(([^)]+)\))?$/);
  if (match) {
    const cleanName = match[1].trim();
    const subRole = match[2] ? match[2].trim() : "";
    return { cleanName, subRole };
  }
  return { cleanName: fullName, subRole: "" };
}

// Sub-categorical Panel Imports
import NewArrivalTab from "./dashboard/NewArrivalTab.tsx";
import ExcelImporterTab from "./dashboard/ExcelImporterTab.tsx";
import DirectorPanelTab from "./dashboard/DirectorPanelTab.tsx";
import KpiAnalyticsTab from "./dashboard/KpiAnalyticsTab.tsx";

interface DashboardProps {
  currentStaff: StaffMember;
  onLogout: () => void;
  onOpenJobsheet: (jobsheetId?: number, initialPlateToCheck?: string, initialStep?: 1 | 2) => void;
  onNewJobsheet: () => void;
  onOpenSettings?: () => void;
}

export default function Dashboard({
  currentStaff,
  onLogout,
  onOpenJobsheet,
  onNewJobsheet,
  onOpenSettings,
}: DashboardProps) {
  // Navigation States
  const [activeNavTab, setActiveNavTab] = useState<"pipeline" | "arrival" | "kpi" | "importer" | "director">("pipeline");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Core Data States
  const [searchQuery, setSearchQuery] = useState("");
  const [jobsheets, setJobsheets] = useState<Jobsheet[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalJobsToday: 0,
    totalSalesToday: 0,
    unpaidJobsCount: 0,
    statusCounts: { "Pending": 0, "In Progress": 0, "Waiting Parts": 0, "Completed": 0, "Delivered": 0 }
  });
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [staffList, setStaffList] = useState<any[]>([]);
  const [selectedLedgerJob, setSelectedLedgerJob] = useState<Jobsheet | null>(null);
  const [dashboardPreviewImage, setDashboardPreviewImage] = useState<string | null>(null);
  const [dashboardPreviewVideo, setDashboardPreviewVideo] = useState<string | null>(null);

  // Local persistent Monthly Sales target
  const [salesKpiTarget, setSalesKpiTarget] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("shop_sales_kpi_target");
      return saved ? Number(saved) : 15000;
    } catch {
      return 15000;
    }
  });

  const handleKpiChange = (target: number) => {
    setSalesKpiTarget(target);
    try {
      localStorage.setItem("shop_sales_kpi_target", String(target));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStatsAndJobs = () => {
    setLoading(true);
    
    const statsPromise = fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .catch(() => ({
        totalJobsToday: 0,
        totalSalesToday: 0,
        unpaidJobsCount: 0,
        statusCounts: { "Pending": 0, "In Progress": 0, "Waiting Parts": 0, "Completed": 0, "Delivered": 0 }
      }));

    const jobsPromise = fetch(`/api/jobsheets${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`)
      .then((res) => res.ok ? res.json() : [])
      .catch(() => []);

    const staffPromise = fetch("/api/staff")
      .then((res) => res.ok ? res.json() : [])
      .catch(() => []);

    Promise.all([statsPromise, jobsPromise, staffPromise]).then(([statsData, jobsData, staffData]) => {
      setStats(statsData);
      setJobsheets(Array.isArray(jobsData) ? jobsData : []);
      setStaffList(Array.isArray(staffData) ? staffData : []);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchStatsAndJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  // Filter jobs pipeline list
  const filteredJobs = (Array.isArray(jobsheets) ? jobsheets : []).filter((job) => {
    if (activeFilter === "ALL") return true;
    if (activeFilter === "MY_ASSIGNED_OPEN") {
      const parts = (job.mechanicName || "").split(" & ").map(n => n.trim().toLowerCase());
      const isAssigned = parts.includes(currentStaff.name.trim().toLowerCase());
      return isAssigned && job.status !== "Completed" && job.status !== "Delivered";
    }
    return job.status === activeFilter;
  });

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case "Pending": return "bg-red-500/10 text-red-400 border border-red-500/20";
      case "In Progress": return "bg-amber-500/15 text-amber-500 border border-amber-500/20";
      case "Waiting Parts": return "bg-purple-500/10 text-purple-400 border border-purple-500/20";
      case "Completed": return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20";
      case "Delivered": return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
      default: return "bg-zinc-800 text-zinc-300 border border-zinc-700";
    }
  };

  const formattedSalesToday = new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(stats.totalSalesToday);

  // Navigations Setup List
  const navTabs = [
    { id: "pipeline", label: "Pipeline & Ledger", icon: Layers, visible: true },
    { id: "arrival", label: "Vehicle Arrival", icon: Car, visible: true },
    { id: "kpi", label: "KPIs & Performance", icon: TrendingUp, visible: true },
    { id: "importer", label: "CSV Importer", icon: FileSpreadsheet, visible: currentStaff.username === "shahril" },
    { id: "director", label: "Director Panel", icon: Shield, visible: currentStaff.username === "shahril" },
  ] as const;

  return (
    <div id="dashboard-root" className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row font-sans">
      
      {/* 1. Mobile top title header */}
      <header className="md:hidden bg-zinc-900 border-b border-zinc-800 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-1.5 bg-zinc-800 hover:bg-zinc-705 rounded text-amber-500 cursor-pointer"
            title="Toggle drawer menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-xs font-black text-amber-500 font-mono tracking-wider italic uppercase">PRO 7 HUB</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <span className="font-mono bg-amber-500/10 text-amber-500 px-2 py-0.5 border border-amber-500/20 rounded font-black max-w-[100px] truncate uppercase leading-none">
            {parseStaffInfo(currentStaff.name).cleanName}
          </span>
          {onOpenSettings && (
            <button 
              onClick={onOpenSettings} 
              className="p-1.5 bg-zinc-850 hover:bg-zinc-800 rounded text-amber-500 cursor-pointer"
              title="App Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={onLogout} className="p-1.5 bg-zinc-850 hover:bg-zinc-800 rounded text-zinc-400 cursor-pointer" title="Sign Out">
            <LogOut className="w-3.5 h-3.5 text-zinc-400" />
          </button>
        </div>
      </header>

      {/* 2. Responsive Side Panel / Drawer */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-zinc-905 border-r border-zinc-850 flex flex-col transition-transform duration-250 ease-in-out
        md:translate-x-0 md:static md:h-screen md:flex-shrink-0
        ${mobileSidebarOpen ? "translate-x-0 shadow-2xl shadow-black" : "-translate-x-full md:translate-x-0"}
      `}>
        {/* Brand identity block */}
        <div className="p-5 border-b border-zinc-850 flex items-center justify-between bg-zinc-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-500 rounded flex items-center justify-center font-bold text-black text-lg italic shadow-md shadow-amber-500/10">
              P7
            </div>
            <div>
              <h2 className="text-xs font-black tracking-widest leading-none text-zinc-100 uppercase font-sans">
                PRO 7 AUTOWORKS
              </h2>
              <span className="text-[8px] text-amber-500 font-mono font-black tracking-[0.1em] mt-1 block uppercase">ADMINISTRATION v2.4</span>
            </div>
          </div>
          <button 
            type="button" 
            className="md:hidden text-zinc-550 hover:text-white" 
            onClick={() => setMobileSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav buttons list */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 select-none">
          <div className="text-[9px] font-mono font-bold tracking-widest text-zinc-450 uppercase px-3 mb-2">PAGE CHANNELS</div>
          {navTabs.filter(t => t.visible).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeNavTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveNavTab(tab.id as any);
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider rounded transition duration-150 cursor-pointer ${
                  isActive
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/10 font-bold"
                    : "text-zinc-450 hover:text-white hover:bg-zinc-850"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "" : "text-amber-500/80"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Profile info footer on desktop sidebar */}
        <div className="p-4 border-t border-zinc-850 bg-zinc-950/20 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-zinc-805 border border-zinc-705 rounded-full flex items-center justify-center text-zinc-400 text-xs uppercase font-bold font-mono">
              {parseStaffInfo(currentStaff.name).cleanName.slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-zinc-100 truncate uppercase">
                {parseStaffInfo(currentStaff.name).cleanName}
              </p>
              <p className="text-[9px] font-mono text-zinc-500 uppercase mt-0.5 leading-none">
                {parseStaffInfo(currentStaff.name).subRole || currentStaff.role}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                className="bg-zinc-900 hover:bg-zinc-850 hover:text-neutral-100 border border-zinc-800 text-zinc-400 py-2 rounded text-[10px] font-mono font-bold uppercase transition flex items-center justify-center gap-1.5 cursor-pointer"
                title="App Settings"
              >
                <Settings className="w-3.5 h-3.5 text-amber-500" />
                <span>Settings</span>
              </button>
            )}
            <button
              onClick={onLogout}
              className={`bg-zinc-900 hover:bg-zinc-850 hover:text-neutral-100 border border-zinc-800 text-zinc-400 py-2 rounded text-[10px] font-mono font-bold uppercase transition flex items-center justify-center gap-1.5 cursor-pointer ${!onOpenSettings ? "col-span-2" : ""}`}
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5 text-red-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Slide drawer background shading on mobile */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-30 md:hidden" onClick={() => setMobileSidebarOpen(false)} />
      )}

      {/* 3. Main Stage Context */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Desktop top header banner */}
        <header className="hidden md:flex bg-zinc-900 border-b border-zinc-850 px-8 py-4 justify-between items-center sticky top-0 z-10 backdrop-blur">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
            <span>REGISTRY SPACE /</span>
            <span className="text-amber-500 font-black uppercase text-xs tracking-wider">
              {navTabs.find(t => t.id === activeNavTab)?.label}
            </span>
          </div>
          <div className="text-right font-mono flex items-center gap-2 text-xs">
            <span className="text-[10px] text-zinc-500 uppercase">ACCESS AUTHORITY:</span>
            <span className="text-amber-400 font-extrabold uppercase bg-amber-500/10 px-2 py-0.5 border border-amber-500/20 rounded select-none animate-pulse">
              {currentStaff.role}
            </span>
          </div>
        </header>

        {/* Dashboard stage templates */}
        <main className="flex-1 px-4 sm:px-6 md:px-8 py-6 max-w-7xl w-full mx-auto pb-24 animate-fade-in relative z-10">
          
          {activeNavTab === "pipeline" && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left column stats and Care lists */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Stats Panel */}
                <section className="bg-zinc-905 border border-zinc-850 rounded p-4 shadow-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                    <h3 className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
                      {currentStaff.role === "ADMIN" ? "Shop Administration Stats" : "Crew Assigned Status"}
                    </h3>
                    <span className="text-[9.5px] font-mono text-zinc-550 flex items-center gap-1 uppercase font-bold">
                      <Calendar className="w-3" />
                      TODAY
                    </span>
                  </div>

                  {currentStaff.role === "ADMIN" ? (
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="bg-black/30 border border-zinc-850 p-3.5 rounded text-left">
                        <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Visits Today</p>
                        <div className="flex items-baseline gap-1 mt-1.5">
                          <span className="text-xl font-bold text-neutral-200 font-mono">{stats.totalJobsToday}</span>
                          <span className="text-[9px] text-amber-500 uppercase tracking-wide font-mono">Units</span>
                        </div>
                      </div>

                      <div className="bg-black/30 border border-zinc-850 p-3.5 rounded text-left">
                        <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Gross Sales</p>
                        <p className="text-base font-black text-emerald-400 font-mono mt-1.5 truncate">
                          {formattedSalesToday}
                        </p>
                      </div>

                      <div className="bg-black/30 border border-zinc-850 p-3 rounded flex justify-between items-center col-span-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 bg-red-953/10 text-red-400 border border-red-900/40 rounded">
                            <DollarSign className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-[10px] font-mono font-bold text-zinc-350 uppercase">Unpaid Repairs</h4>
                            <p className="text-[8px] text-zinc-550 leading-none mt-0.5 uppercase">Verification queue</p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-red-400 font-mono bg-red-950/20 border border-red-900/30 px-2 py-0.5 rounded">
                          {stats.unpaidJobsCount}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-black/35 border border-zinc-850 p-3 rounded text-center">
                        <div className="text-red-400 text-base font-mono font-black">{stats.statusCounts["Pending"] + stats.statusCounts["Waiting Parts"]}</div>
                        <p className="text-[8px] text-zinc-500 uppercase font-black tracking-wider leading-none mt-1">Check-Ins</p>
                      </div>
                      <div className="bg-black/35 border border-zinc-850 p-3 rounded text-center">
                        <div className="text-amber-400 text-base font-mono font-black">{stats.statusCounts["In Progress"]}</div>
                        <p className="text-[8px] text-zinc-500 uppercase font-black tracking-wider leading-none mt-1">In diagnostics</p>
                      </div>
                      <div className="bg-black/35 border border-zinc-850 p-3 rounded text-center">
                        <div className="text-emerald-400 text-base font-mono font-black">{stats.statusCounts["Completed"]}</div>
                        <p className="text-[8px] text-zinc-500 uppercase font-black tracking-wider leading-none mt-1">Tested</p>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* Right column active jobsheet folders list */}
              <div className="lg:col-span-8 space-y-4">
                <section className="bg-zinc-900 border border-zinc-850 rounded p-4.5 shadow-2x space-y-4">
                  <div className="flex flex-col gap-2">
                    <h3 className="text-[10px] font-mono font-bold text-amber-500 uppercase tracking-widest pl-1">
                      Workshop Operational Pipeline
                    </h3>
                    
                    {/* Search Plate, Name, Phone */}
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-650 pointer-events-none">
                        <Search className="w-4 h-4" />
                      </span>
                      <input
                        id="jobsheet-dashboard-search"
                        type="text"
                        placeholder="Search plate matches, client name, phone numbers..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded py-2.5 pl-9 pr-4 text-xs font-mono text-zinc-200 placeholder-zinc-650 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* Filter Pills row */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1 select-none pt-1 scrollbar-none">
                      {[
                        { label: "All", filter: "ALL" },
                        { label: "My Open Jobs", filter: "MY_ASSIGNED_OPEN" },
                        { label: "Pending", filter: "Pending" },
                        { label: "Active", filter: "In Progress" },
                        { label: "Waiting Parts", filter: "Waiting Parts" },
                        { label: "Completed", filter: "Completed" },
                        { label: "Delivered", filter: "Delivered" },
                      ].map((pill) => (
                        <button
                           key={pill.filter}
                           type="button"
                           onClick={() => setActiveFilter(pill.filter)}
                           className={`px-3.5 py-1.5 text-[10px] font-mono font-black uppercase tracking-wider rounded border transition cursor-pointer ${
                             activeFilter === pill.filter
                               ? "bg-amber-500 text-black border-amber-500 shadow-sm font-black"
                               : "bg-zinc-950 text-zinc-400 border-zinc-805 hover:text-white hover:border-zinc-700"
                           }`}
                         >
                           {pill.label}
                         </button>
                      ))}
                    </div>
                  </div>

                  {/* Operational Cards Grid */}
                  {loading ? (
                    <div className="text-center py-16 space-y-3">
                      <div className="animate-spin w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full mx-auto" />
                      <p className="text-xs text-zinc-550 font-mono">Syncing database folders...</p>
                    </div>
                  ) : filteredJobs.length === 0 ? (
                    <div className="text-center py-16 bg-zinc-950/20 rounded border border-zinc-850 p-4">
                      <Layers className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest text-[11px]">No matching documents</p>
                      <p className="text-xs text-zinc-550 mt-1">Try resetting filter filters, adjusting searches, or check-in new vehicle</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredJobs.map((job) => (
                        <div
                          key={job.id}
                          onClick={() => setSelectedLedgerJob(job)}
                          title="Click to view uneditable full ledger"
                          className="bg-zinc-905 border border-zinc-850 hover:border-zinc-705 rounded p-4 shadow-xl hover:bg-zinc-900 cursor-pointer transition-all hover:scale-[1.01] group flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2 mb-2">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono font-black text-xs text-amber-500 tracking-widest uppercase border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 rounded">
                                    {formatPlateNumber(job.plateNumber)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenJobsheet(job.id);
                                    }}
                                    className="px-2 py-0.5 text-[9px] font-mono font-black rounded border border-amber-500/30 bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-black hover:border-amber-500 transition-all cursor-pointer flex items-center gap-1 hover:scale-105 active:scale-95 shadow-sm"
                                    title="Open jobsheet for editing"
                                  >
                                    ✏️ EDIT
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenJobsheet(job.id, undefined, 2);
                                    }}
                                    className="px-2 py-0.5 text-[9px] font-mono font-black rounded border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 hover:bg-emerald-500 hover:text-black hover:border-emerald-500 transition-all cursor-pointer flex items-center gap-1 hover:scale-105 active:scale-95 shadow-sm"
                                    title="Quick open directly to Step 2: Parts & Complaints page"
                                  >
                                    ⚙️ PARTS & COMPLAINTS
                                  </button>
                                </div>
                                <h4 className="text-xs font-bold text-white uppercase mt-2.5 flex items-center gap-1.5 leading-none">
                                  {job.vehicleModel}
                                  <span className="text-[9.5px] font-normal text-zinc-550 font-mono">
                                    ({job.engineCapacity}, {job.transmission})
                                  </span>
                                </h4>
                              </div>

                              {/* Quick Change Status Selector */}
                              <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                                <select
                                  value={job.status}
                                  onChange={async (e) => {
                                    const newStatus = e.target.value as any;
                                    try {
                                      const res = await fetch(`/api/jobsheets/${job.id}`, {
                                        method: "PUT",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ status: newStatus }),
                                      });
                                      if (res.ok) {
                                        fetchStatsAndJobs();
                                      } else {
                                        alert("Failed to update status");
                                      }
                                    } catch (err) {
                                      console.error("Failed to update status", err);
                                    }
                                  }}
                                  className={`text-[9.5px] font-mono font-bold uppercase pl-2 pr-6 py-1 rounded cursor-pointer border focus:outline-none focus:ring-1 focus:ring-amber-500/50 transition-all appearance-none ${getStatusBgColor(job.status)}`}
                                  title="Quick update jobsheet status"
                                >
                                  <option value="Pending">🔴 Pending</option>
                                  <option value="In Progress">🟡 Active</option>
                                  <option value="Waiting Parts">🟣 Parts</option>
                                  <option value="Completed">🟢 Completed</option>
                                  <option value="Delivered">🔵 Delivered</option>
                                </select>
                                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-[8px] opacity-70">
                                  ▼
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 pt-2.5 border-t border-zinc-850 text-xs text-zinc-500">
                              <p className="flex items-center gap-1.5 text-zinc-350 col-span-2">
                                <User className="w-3.5 h-3.5 text-zinc-550" />
                                <span className="truncate w-full font-bold uppercase font-mono text-[10.5px]">{job.customerName}</span>
                              </p>
                              <p className="flex items-center gap-1.5 text-zinc-350 col-span-2">
                                <Phone className="w-3.5 h-3.5 text-zinc-550" />
                                <span className="font-mono text-[11px]">{job.phoneNumber}</span>
                              </p>
                              <p className="text-[10px] text-zinc-550 font-mono mt-0.5">
                                Odo: <span className="font-bold text-zinc-400 font-mono">{formatMileageToDisplay(job.mileage)}</span>
                              </p>
                              <p className="text-[10px] text-zinc-550 font-mono mt-0.5 text-right">
                                Date: <span className="text-zinc-400">{formatDateToDisplay(job.date)}</span>
                              </p>
                            </div>

                            {/* Fast-paced status quick-toggle buttons */}
                            <div className="flex items-center gap-1 flex-wrap mt-3 pt-2.5 border-t border-zinc-850/40" onClick={(e) => e.stopPropagation()}>
                              <span className="text-[9px] font-mono font-bold text-zinc-500 uppercase mr-0.5">
                                Quick Set:
                              </span>
                              {(["Pending", "In Progress", "Waiting Parts", "Completed", "Delivered"] as any[]).map((statusOption) => {
                                const isActive = job.status === statusOption;
                                let btnStyle = "";
                                if (isActive) {
                                  if (statusOption === "Pending") btnStyle = "bg-rose-500/15 text-rose-400 border-rose-500/30 font-black";
                                  else if (statusOption === "In Progress") btnStyle = "bg-amber-500/15 text-amber-500 border-amber-500/30 font-black";
                                  else if (statusOption === "Waiting Parts") btnStyle = "bg-purple-500/15 text-purple-400 border-purple-500/30 font-black";
                                  else if (statusOption === "Completed") btnStyle = "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 font-black";
                                  else if (statusOption === "Delivered") btnStyle = "bg-blue-500/15 text-blue-400 border-blue-500/30 font-black";
                                } else {
                                  btnStyle = "bg-zinc-950/25 text-zinc-400 border-zinc-805/60 hover:text-white hover:border-zinc-705";
                                }
                                
                                return (
                                  <button
                                    key={statusOption}
                                    type="button"
                                    onClick={async () => {
                                      if (isActive) return;
                                      try {
                                        const res = await fetch(`/api/jobsheets/${job.id}`, {
                                          method: "PUT",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({ status: statusOption }),
                                        });
                                        if (res.ok) {
                                          fetchStatsAndJobs();
                                        } else {
                                          alert("Failed to update status");
                                        }
                                      } catch (err) {
                                        console.error("Failed to update status", err);
                                      }
                                    }}
                                    className={`px-1.5 py-0.5 text-[8.5px] font-mono uppercase rounded border transition-all cursor-pointer active:scale-95 ${btnStyle}`}
                                  >
                                    {statusOption === "In Progress" ? "Active" : statusOption === "Waiting Parts" ? "Parts" : statusOption}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-dashed border-zinc-850 flex justify-between items-center text-xs font-mono">
                            <span className="text-[9.5px] text-zinc-500 uppercase leading-none">
                              Mech: <span className="font-bold text-zinc-300">{job.mechanicName || "Not assigned"}</span>
                              {currentStaff.username === "shahril" && (
                                <button
                                  type="button"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (window.confirm(`⚠️ DIRECTOR MASTER PRIVILEGE:\nAre you absolutely sure you want to PERMANENTLY delete jobsheet for plate ${job.plateNumber}? This action cannot be undone.`)) {
                                      try {
                                        const res = await fetch(`/api/jobsheets/${job.id}`, { method: "DELETE" });
                                        if (res.ok) {
                                          fetchStatsAndJobs();
                                        } else {
                                          alert("Failed to delete jobsheet.");
                                        }
                                      } catch (err) {
                                        console.error(err);
                                      }
                                    }
                                  }}
                                  className="text-[8.5px] font-bold uppercase tracking-wider text-red-400 bg-red-952/10 border border-red-900/40 hover:bg-red-950 hover:text-red-300 px-1 py-0.5 rounded transition ml-2 cursor-pointer inline-flex items-center gap-0.5"
                                  title="Director Only: Permanent Purge from DB"
                                >
                                  ⚙️ PURGE
                                </button>
                              )}
                            </span>
                            <div className="flex items-center gap-2 font-mono">
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded leading-none ${
                                job.paymentStatus === "PAID" 
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                  : job.paymentStatus === "PARTIAL PAID"
                                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                  : "bg-red-500/10 text-red-400 border border-red-500/20"
                              }`}>
                                {job.paymentStatus}
                              </span>
                              <span className="font-black text-amber-500 text-xs">
                                {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(job.totalAmount)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* WhatsApp reminders list moved to the very bottom */}
            <div className="mt-8">
              <section className="bg-zinc-905 border border-zinc-850 rounded p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                  <h3 className="text-[10px] font-bold text-[#25D366] uppercase tracking-widest flex items-center gap-1.5 font-mono">
                    <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                    Active Customer Reminders
                  </h3>
                </div>

                {(() => {
                  const activeReminders = jobsheets.filter((job) => job.whatsappReminder?.enabled);
                  if (activeReminders.length === 0) {
                    return (
                      <div className="text-center py-6 text-zinc-550 text-xs font-mono lowercase">
                        No reminders configured. Enable them inside any jobsheet to track interval runs.
                      </div>
                    );
                  }
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {activeReminders.map((job) => {
                        const reminder = job.whatsappReminder!;
                        return (
                          <div key={job.id} className="bg-black/20 border border-zinc-855 p-3 rounded hover:border-zinc-800 transition text-xs flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-center">
                                <span className="font-extrabold font-mono text-zinc-100 tracking-wider uppercase bg-zinc-850/50 px-1.5 py-0.5 rounded text-[11px]">
                                  {job.plateNumber}
                                </span>
                                <span className="text-[9px] font-mono text-zinc-500 uppercase">
                                  Every {reminder.intervalMonths} Mos
                                </span>
                              </div>
                              <p className="text-zinc-400 mt-2 text-[11px] leading-relaxed">
                                Owner: <strong className="text-zinc-200">{job.customerName}</strong> ({reminder.servicesList || "Regular Maintenance Checklist"})
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-2.5 border-t border-zinc-850/45 pt-2">
                              <span className="text-[9px] text-zinc-550 font-mono uppercase">
                                Target: {reminder.lastReminderDate ? new Date(reminder.lastReminderDate).toLocaleDateString() : "Immediate"}
                              </span>
                              <a
                                href={`https://wa.me/${formatPhoneNumber(job.customerPhone)}?text=${encodeURIComponent(
                                  `Pro7 Autoworks Greeting:\nDear ${job.customerName}, your vehicle ${job.plateNumber} is due for servicing of [${reminder.servicesList || "regular parameters"}]. Let us know if you'd like to book a slot!`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={async () => {
                                  try {
                                    await fetch(`/api/jobsheets/${job.id}/whatsapp-log`, { method: "POST" });
                                    fetchStatsAndJobs();
                                  } catch (err) {
                                    console.error(err);
                                  }
                                }}
                                className="bg-[#25D366] hover:bg-[#20ba5a] text-black px-2 py-0.5 rounded text-[9.5px] font-black flex items-center gap-1 transition cursor-pointer"
                                title="Launch WhatsApp Draft"
                              >
                                <MessageSquare className="w-3 h-3 text-black" />
                                <span>Send</span>
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>
            </div>
          </>
        )}

          {activeNavTab === "arrival" && (
            <NewArrivalTab 
              currentStaff={currentStaff}
              onOpenJobsheet={onOpenJobsheet}
            />
          )}

          {activeNavTab === "kpi" && (
            <KpiAnalyticsTab 
              currentStaff={currentStaff}
              jobsheets={jobsheets}
              staffList={staffList}
              salesKpiTarget={salesKpiTarget}
              handleKpiChange={handleKpiChange}
            />
          )}

          {activeNavTab === "importer" && currentStaff.username === "shahril" && (
            <ExcelImporterTab 
              currentStaff={currentStaff}
              fetchStatsAndJobs={fetchStatsAndJobs}
            />
          )}

          {activeNavTab === "director" && currentStaff.username === "shahril" && (
            <DirectorPanelTab 
              currentStaff={currentStaff}
              jobsheets={jobsheets}
            />
          )}

        </main>
      </div>

      {/* 4. FIXED FLOATING ACTION BUTTON - Trigger new repair check-in quickly */}
      <div className="fixed bottom-36 md:bottom-20 right-6 z-20">
        <button
          onClick={onNewJobsheet}
          id="create-new-jobsheet-float-btn"
          className="w-14 h-14 bg-amber-500 hover:bg-amber-600 text-black rounded-full shadow-2xl hover:shadow-amber-500/25 active:scale-95 transition-all border border-zinc-800 flex items-center justify-center cursor-pointer"
          title="Create New Jobsheet"
        >
          <Plus className="w-8 h-8 stroke-[3]" />
        </button>
      </div>

      {/* 5. Mobile bottom navigation bar layout */}
      <footer className="md:hidden fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-850 z-30 px-2 py-2.5 flex justify-around shadow-2xl select-none">
        {navTabs.filter(t => t.visible).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeNavTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveNavTab(tab.id as any);
                setMobileSidebarOpen(false);
              }}
              className={`flex flex-col items-center justify-center transition cursor-pointer relative ${
                isActive ? "text-amber-500" : "text-zinc-500 hover:text-zinc-350"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[8px] font-mono leading-none tracking-tight mt-1 truncate max-w-[55px] uppercase">
                {tab.label.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </footer>

      {/* LEDGER MODAL (UNEDITABLE DETAIL PREVIEW) */}
      {selectedLedgerJob && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-905 border border-zinc-800 rounded-xl shadow-2xl w-full max-w-5xl h-[92vh] max-h-[800px] overflow-hidden flex flex-col">
            
            {/* Modal Header */}
            <div className="p-3 border-b border-zinc-800 bg-zinc-950/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-amber-500" />
                </div>
                <div>
                  <h3 className="font-sans font-black text-xs text-zinc-100 uppercase tracking-widest leading-none">
                    Vehicle Service Ledger
                  </h3>
                  <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider mt-0.5 block">
                    ID: #{selectedLedgerJob.id} &bull; Plate: {formatPlateNumber(selectedLedgerJob.plateNumber)}
                  </span>
                </div>
              </div>
              
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1.5 text-[10px] font-mono font-bold rounded border border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all cursor-pointer flex items-center gap-1"
                  title="Print Ledger"
                >
                  <Printer className="w-3 h-3" />
                  <span>PRINT</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenJobsheet(selectedLedgerJob.id);
                    setSelectedLedgerJob(null);
                  }}
                  className="px-2.5 py-1.5 text-[10px] font-mono font-black rounded border border-amber-500/30 bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-black hover:border-amber-500 transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                  title="Edit this Jobsheet"
                >
                  ✏️ EDIT
                </button>
                
                <button
                  type="button"
                  onClick={() => setSelectedLedgerJob(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Close Ledger"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Top Unified Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-zinc-950/30 border-b border-zinc-850/80 text-[11px] text-zinc-400 shrink-0">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>Owner: <strong className="text-zinc-200 uppercase">{selectedLedgerJob.customerName}</strong></span>
                <span className="text-zinc-700 hidden sm:inline">|</span>
                <span>Plate: <strong className="text-amber-500 uppercase font-mono tracking-wider">{formatPlateNumber(selectedLedgerJob.plateNumber)}</strong></span>
                <span className="text-zinc-700 hidden sm:inline">|</span>
                <span>Service Date: <strong className="text-zinc-200 font-mono">{formatDateToDisplay(selectedLedgerJob.date)}</strong></span>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  Status: 
                  <span className={`text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded leading-none border ${
                    selectedLedgerJob.status === "Pending" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                    selectedLedgerJob.status === "In Progress" ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                    selectedLedgerJob.status === "Waiting Parts" ? "bg-purple-500/10 text-purple-400 border-purple-500/20" :
                    selectedLedgerJob.status === "Completed" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                    "bg-blue-500/10 text-blue-400 border-blue-500/20"
                  }`}>
                    {selectedLedgerJob.status === "In Progress" ? "ACTIVE" : selectedLedgerJob.status.toUpperCase()}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  Payment: 
                  <span className={`text-[9px] font-mono font-black px-1.5 py-0.5 rounded border leading-none ${
                    selectedLedgerJob.paymentStatus === "PAID" 
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : selectedLedgerJob.paymentStatus === "PARTIAL PAID"
                      ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                      : "bg-red-500/10 text-red-400 border-red-500/20"
                  }`}>
                    {selectedLedgerJob.paymentStatus}
                  </span>
                </span>
              </div>
            </div>

            {/* Modal Body (Scrollable on mobile, strictly constrained on desktop) */}
            <div className="p-3 overflow-y-auto md:overflow-hidden flex-1 flex flex-col md:grid md:grid-cols-12 gap-3 min-h-0 bg-zinc-950/10 scrollbar-thin scrollbar-thumb-zinc-800">
              
              {/* LEFT SIDEBAR: VEHICLE DATA & STATUS (COL-SPAN 4) */}
              <div className="md:col-span-4 flex flex-col gap-3 md:overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
                
                {/* Vehicle Spec Profile */}
                <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-3 space-y-2">
                  <h4 className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 border-b border-zinc-850 pb-1.5 shrink-0">
                    <Car className="w-3.5 h-3.5 text-zinc-550" />
                    VEHICLE IDENTITY PROFILE
                  </h4>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] leading-snug">
                    <div className="flex justify-between border-b border-zinc-900 pb-1">
                      <span className="text-zinc-500 font-mono">Model</span>
                      <strong className="text-zinc-200 truncate max-w-[85px]" title={selectedLedgerJob.vehicleModel || ""}>
                        {selectedLedgerJob.vehicleModel || "-"}
                      </strong>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-1">
                      <span className="text-zinc-500 font-mono">Mfg Year</span>
                      <strong className="text-zinc-200 font-mono">{selectedLedgerJob.vehicleYear || "-"}</strong>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-1">
                      <span className="text-zinc-500 font-mono">CC / Size</span>
                      <strong className="text-zinc-200 font-mono">{selectedLedgerJob.engineCapacity || "-"}</strong>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-1">
                      <span className="text-zinc-500 font-mono">Trans</span>
                      <strong className="text-zinc-200 font-mono uppercase">{selectedLedgerJob.transmission || "-"}</strong>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-1 col-span-2">
                      <span className="text-zinc-500 font-mono">VIN / Chassis</span>
                      <strong className="text-zinc-200 font-mono uppercase tracking-tight truncate max-w-[150px]" title={selectedLedgerJob.vinNumber || ""}>
                        {selectedLedgerJob.vinNumber || "-"}
                      </strong>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-1 col-span-2">
                      <span className="text-zinc-550 font-mono">Odometer</span>
                      <strong className="text-zinc-200 font-mono font-bold text-amber-500">
                        {formatMileageToDisplay(selectedLedgerJob.mileage)}
                      </strong>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-1 col-span-2">
                      <span className="text-zinc-500 font-mono">Mechanic</span>
                      <strong className="text-zinc-200 font-sans uppercase truncate max-w-[150px]">
                        {selectedLedgerJob.mechanicName || "UNASSIGNED"}
                      </strong>
                    </div>
                    <div className="flex justify-between col-span-2">
                      <span className="text-zinc-500 font-mono">Contact No</span>
                      <strong className="text-zinc-200 font-mono">{selectedLedgerJob.phoneNumber || "-"}</strong>
                    </div>
                  </div>
                </div>

                {/* Diagnostic Stats */}
                <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-3 space-y-2">
                  <h4 className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 border-b border-zinc-850 pb-1.5 shrink-0">
                    <Wrench className="w-3.5 h-3.5 text-zinc-550" />
                    DIAGNOSTIC & INSTRUMENTS
                  </h4>
                  <div className="space-y-1.5 text-[11px] text-zinc-300">
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-550 font-mono">Check Engine Light:</span>
                      {selectedLedgerJob.checkEngineLight === "YES" ? (
                        <span className="text-red-400 font-black font-mono text-[9px] uppercase bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded leading-none">⚠️ ON / ACTIVE</span>
                      ) : (
                        <span className="text-zinc-500 font-bold font-mono text-[9px] uppercase bg-zinc-850 px-1.5 py-0.5 rounded leading-none">OFF</span>
                      )}
                    </div>
                    {selectedLedgerJob.dueDate && (
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-550 font-mono">Target Date:</span>
                        <strong className="font-mono text-zinc-200">
                          {formatDateToDisplay(selectedLedgerJob.dueDate)}{selectedLedgerJob.dueTime ? ` @ ${selectedLedgerJob.dueTime}` : ""}
                        </strong>
                      </div>
                    )}
                    {selectedLedgerJob.vehicleCondition && (
                      <div className="border-t border-zinc-900/60 pt-1.5">
                        <span className="text-zinc-500 font-mono block text-[10px] mb-0.5">Visual Walkaround Notes:</span>
                        <p className="text-[10px] text-zinc-400 leading-normal bg-zinc-950/40 p-1.5 rounded border border-zinc-850/60 max-h-[55px] overflow-y-auto">
                          {selectedLedgerJob.vehicleCondition}
                        </p>
                      </div>
                    )}
                    {selectedLedgerJob.clusterIndicators && selectedLedgerJob.clusterIndicators.length > 0 && (
                      <div className="border-t border-zinc-900/60 pt-1.5">
                        <span className="text-zinc-500 font-mono block text-[10px] mb-0.5">Instrument Cluster Warnings:</span>
                        <div className="flex flex-wrap gap-1">
                          {selectedLedgerJob.clusterIndicators.map((ind, idx) => (
                            <span key={idx} className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase leading-none">
                              {ind}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Future Recommended Services */}
                <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-3 space-y-1.5">
                  <h4 className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest border-b border-zinc-850 pb-1.5 shrink-0">
                    🛡️ FUTURE PERIODIC RECOMMENDATIONS
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {selectedLedgerJob.recommendedServices && selectedLedgerJob.recommendedServices.filter(s => !!s).length > 0 ? (
                      selectedLedgerJob.recommendedServices.filter(s => !!s).map((rec, idx) => (
                        <span key={idx} className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded text-[9px] font-mono font-black uppercase leading-none">
                          {rec}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-600 text-[10px] font-mono italic">No interval recommendations logged.</span>
                    )}
                  </div>
                </div>

                {/* Notifications & Tiny Smart Media Evidence */}
                {(selectedLedgerJob.dentPhotoUrl || selectedLedgerJob.scannerPhotoUrl || selectedLedgerJob.whatsappReminder?.enabled) && (
                  <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-3 space-y-2">
                    {selectedLedgerJob.whatsappReminder?.enabled && (
                      <div className="text-[10px] text-zinc-400 border-b border-zinc-900 pb-1.5 space-y-1">
                        <span className="text-emerald-400 font-mono font-black block uppercase text-[9px] tracking-wider">CONCURRENT AUTO-NOTIFY</span>
                        <div className="flex justify-between">
                          <span>Service Interval:</span>
                          <strong className="text-zinc-200">{selectedLedgerJob.whatsappReminder.serviceType} every {selectedLedgerJob.whatsappReminder.intervalMonths || "3"}M</strong>
                        </div>
                        {selectedLedgerJob.whatsappReminder.sent && (
                          <p className="text-emerald-500 font-mono text-[9px] leading-none mt-0.5">
                            &bull; Sent: {selectedLedgerJob.whatsappReminder.sentAt ? new Date(selectedLedgerJob.whatsappReminder.sentAt).toLocaleDateString() : "Yes"}
                          </p>
                        )}
                      </div>
                    )}
                    
                    {(selectedLedgerJob.dentPhotoUrl || selectedLedgerJob.scannerPhotoUrl) && (
                      <div>
                        <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider block mb-1">MEDIA EVIDENCE (HOVER TO ZOOM)</span>
                        <div className="flex gap-2">
                          {selectedLedgerJob.dentPhotoUrl && (
                            <div className="relative group/thumb border border-zinc-800 rounded bg-black/40 overflow-hidden cursor-zoom-in w-10 h-10">
                              <img src={selectedLedgerJob.dentPhotoUrl} alt="Dent" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              <div className="hidden group-hover/thumb:block fixed bottom-24 left-12 z-[100] bg-zinc-950 border border-zinc-800 p-2 rounded-lg shadow-2xl max-w-sm pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                                <img src={selectedLedgerJob.dentPhotoUrl} alt="Inspection Walkaround" className="max-h-60 object-contain rounded" referrerPolicy="no-referrer" />
                                <span className="text-[9px] font-mono text-zinc-400 block mt-1 text-center bg-zinc-900/50 py-0.5 rounded">Body Walkaround Condition</span>
                              </div>
                            </div>
                          )}
                          {selectedLedgerJob.scannerPhotoUrl && (
                            <div className="relative group/thumb border border-zinc-800 rounded bg-black/40 overflow-hidden cursor-zoom-in w-10 h-10">
                              <img src={selectedLedgerJob.scannerPhotoUrl} alt="Scanner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              <div className="hidden group-hover/thumb:block fixed bottom-24 left-12 z-[100] bg-zinc-950 border border-zinc-800 p-2 rounded-lg shadow-2xl max-w-sm pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                                <img src={selectedLedgerJob.scannerPhotoUrl} alt="Diagnostics Scan" className="max-h-60 object-contain rounded" referrerPolicy="no-referrer" />
                                <span className="text-[9px] font-mono text-zinc-400 block mt-1 text-center bg-zinc-900/50 py-0.5 rounded">OBD Computer Diagnostics Screen</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>

              {/* RIGHT MAIN PANE: COMPLAINTS, DIAGNOSIS, AND FULL TABLE (COL-SPAN 8) */}
              <div className="md:col-span-8 flex flex-col gap-3 md:min-h-0 overflow-visible md:overflow-hidden">
                
                {/* Side-by-side Complaints & Findings Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                  
                  {/* Complaints */}
                  <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-2.5 flex flex-col md:min-h-0">
                    <h4 className="text-[10px] font-mono font-black text-rose-400 uppercase tracking-widest border-b border-zinc-850 pb-1.5 flex items-center gap-1.5 shrink-0">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                      CUSTOMER COMPLAINTS
                    </h4>
                    <div className="space-y-1.5 mt-2 md:overflow-y-auto md:max-h-[85px] pr-1 md:flex-1 scrollbar-thin scrollbar-thumb-zinc-800">
                      {selectedLedgerJob.complaints && selectedLedgerJob.complaints.filter(c => !!c).length > 0 ? (
                        <ul className="list-disc pl-4 space-y-1.5 text-zinc-450 text-xs leading-relaxed">
                          {selectedLedgerJob.complaints.filter(c => !!c).map((compStr, idx) => {
                            const parsed = parseComplaint(compStr);
                            return (
                              <li key={idx} className="text-zinc-400">
                                <span className="text-zinc-300 font-medium uppercase">{parsed.complaint}</span>
                                {parsed.explanation && (
                                  <span className="block text-[10px] text-zinc-500 font-mono mt-0.5">
                                    ↳ Diagnosis: <span className="text-amber-500/80 font-medium">{parsed.explanation}</span>
                                  </span>
                                )}
                                {parsed.photoUrl && (
                                  <div className="mt-1 flex items-center gap-2">
                                    <img
                                      src={parsed.photoUrl}
                                      alt="Note attachment"
                                      onClick={() => setDashboardPreviewImage(parsed.photoUrl!)}
                                      className="w-10 h-10 object-cover rounded border border-zinc-750 cursor-pointer hover:border-amber-500 transition-all hover:scale-105"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setDashboardPreviewImage(parsed.photoUrl!)}
                                      className="text-[9px] font-mono text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                                    >
                                      <Camera className="w-3 h-3" /> View Photo
                                    </button>
                                  </div>
                                )}
                                {parsed.videoUrl && (
                                  <div className="mt-1 flex items-center gap-2">
                                    <div 
                                      onClick={() => setDashboardPreviewVideo(parsed.videoUrl!)}
                                      className="relative w-10 h-10 bg-zinc-900 rounded border border-zinc-750 overflow-hidden cursor-pointer hover:border-sky-400 transition-all hover:scale-105 flex items-center justify-center group"
                                    >
                                      <VideoThumbnailPreview
                                        videoUrl={parsed.videoUrl}
                                        videoThumbnail={parsed.videoThumbnail}
                                      />
                                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                        <Play className="w-3 h-3 text-sky-400 fill-sky-400" />
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setDashboardPreviewVideo(parsed.videoUrl!)}
                                      className="text-[9px] font-mono text-sky-400 hover:underline cursor-pointer flex items-center gap-1"
                                    >
                                      <Video className="w-3 h-3" /> Play Video
                                    </button>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <div className="text-zinc-600 font-mono text-[10px] italic py-1 pl-1">No complaints registered.</div>
                      )}
                    </div>
                  </div>

                  {/* Findings */}
                  <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-2.5 flex flex-col md:min-h-0">
                    <h4 className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-widest border-b border-zinc-850 pb-1.5 flex items-center gap-1.5 shrink-0">
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                      TECHNICAL DIAGNOSIS
                    </h4>
                    <div className="space-y-1.5 mt-2 md:overflow-y-auto md:max-h-[85px] pr-1 md:flex-1 scrollbar-thin scrollbar-thumb-zinc-800">
                      {selectedLedgerJob.diagnoseResults && selectedLedgerJob.diagnoseResults.filter(d => !!d).length > 0 ? (
                        <ul className="list-disc pl-4 space-y-1 text-zinc-450 text-xs leading-relaxed">
                          {selectedLedgerJob.diagnoseResults.filter(d => !!d).map((finding, idx) => (
                            <li key={idx} className="text-zinc-300">
                              <span className="uppercase">{finding}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-zinc-600 font-mono text-[10px] italic py-1 pl-1">No findings registered.</div>
                      )}
                    </div>
                  </div>

                </div>

                {/* Repairs Performed Box */}
                <div className="bg-zinc-905 border border-zinc-850 rounded-lg p-3 md:flex-1 flex flex-col md:min-h-0 overflow-visible md:overflow-hidden">
                  <h4 className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-widest border-b border-zinc-850 pb-1.5 flex items-center justify-between shrink-0">
                    <span className="flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-emerald-450" />
                      REPAIRS PERFORMED
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenJobsheet(selectedLedgerJob.id, undefined, 2);
                        setSelectedLedgerJob(null);
                      }}
                      className="px-2 py-0.5 text-[9px] font-mono font-black rounded border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-all cursor-pointer flex items-center gap-1 shadow-sm uppercase"
                      title="Edit Parts & Labor in Jobsheet"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                      <span>EDIT</span>
                    </button>
                  </h4>
                  
                  {/* Repairs wrapper */}
                  <div className="md:flex-1 md:overflow-y-auto md:min-h-0 mt-2 scrollbar-thin scrollbar-thumb-zinc-800 pr-1">
                    {selectedLedgerJob.partsLabour && selectedLedgerJob.partsLabour.length > 0 ? (
                      <div className="space-y-1.5 font-mono">
                        {selectedLedgerJob.partsLabour.map((item, idx) => (
                          <div 
                            key={idx} 
                            className="flex justify-between items-center text-[10px] py-1.5 px-1 border-b border-zinc-850/40 last:border-0 hover:bg-zinc-900/10 transition-colors"
                          >
                            <span className="text-zinc-350 truncate max-w-[280px] sm:max-w-[450px] flex items-center gap-1.5 flex-wrap">
                              <span className="text-rose-500 font-mono font-bold text-[10px] shrink-0 min-w-[14px]">{idx + 1}.</span>
                              <span className="font-bold text-zinc-100 uppercase">{item.description}</span>
                              <span className="text-zinc-600 font-bold font-mono">x{item.quantity}</span>
                              {item.isOriginal && (
                                <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[7.5px] px-1.5 py-0.5 rounded leading-none">
                                  ORIGINAL
                                </span>
                              )}
                              {item.hasWarranty && (
                                <span className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[7.5px] px-1.5 py-0.5 rounded leading-none">
                                  WARRANTY{item.warrantyPeriod ? `: ${item.warrantyPeriod.toUpperCase()}` : ""}
                                </span>
                              )}
                            </span>
                            <div className="text-right flex flex-col justify-center shrink-0">
                              <span className="text-zinc-200 font-semibold text-[9px] block">
                                Part: {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format((item.unitPrice || 0) * item.quantity)}
                              </span>
                              <span className="text-zinc-400 font-mono text-[9px] block mt-0.5">
                                Labor: {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format((item.labourPrice || 0) * item.quantity)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-zinc-600 font-mono text-[10px]">
                        No parts or labor registered for this jobsheet.
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-zinc-800 bg-zinc-950/50 flex justify-between items-center shrink-0">
              <div className="text-zinc-550 font-mono text-[9px] uppercase tracking-wide">
                Official Document Check &bull; Pro7 Autoworks Team
              </div>
              
              <div className="flex items-center gap-4">
                <div className="text-right flex flex-col justify-center">
                  <div className="text-zinc-500 font-mono text-[9px] uppercase">
                    Total Parts: <span className="text-zinc-300 font-semibold">{new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format((selectedLedgerJob.partsLabour || []).reduce((sum, item) => sum + ((item.unitPrice || 0) * (item.quantity || 1)), 0))}</span>
                  </div>
                  <div className="text-zinc-500 font-mono text-[9px] uppercase mt-0.5">
                    Total Labor: <span className="text-zinc-350 font-semibold">{new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format((selectedLedgerJob.partsLabour || []).reduce((sum, item) => sum + ((item.labourPrice || 0) * (item.quantity || 1)), 0))}</span>
                  </div>
                </div>
                <div className="h-8 w-px bg-zinc-800" />
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400 font-mono text-[10px] uppercase">
                    Grand Total Bill:
                  </span>
                  <span className="font-sans font-black text-lg text-amber-500">
                    {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(selectedLedgerJob.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Lightbox Modal for Photo Preview */}
      {dashboardPreviewImage && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setDashboardPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-zinc-800 bg-black/60">
              <span className="text-xs font-mono font-black uppercase text-amber-500 tracking-wider flex items-center gap-2">
                <Camera className="w-4 h-4" /> Mechanic Note Photo Attachment
              </span>
              <button
                type="button"
                onClick={() => setDashboardPreviewImage(null)}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-black overflow-auto">
              <img
                src={dashboardPreviewImage}
                alt="Note Attachment"
                className="max-h-[80vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Video Playback */}
      {dashboardPreviewVideo && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setDashboardPreviewVideo(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-zinc-800 bg-black/60">
              <span className="text-xs font-mono font-black uppercase text-sky-400 tracking-wider flex items-center gap-2">
                <Video className="w-4 h-4" /> Mechanic Note Video Playback
              </span>
              <button
                type="button"
                onClick={() => setDashboardPreviewVideo(null)}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-black overflow-auto">
              <video
                src={dashboardPreviewVideo}
                controls
                autoPlay
                className="max-h-[80vh] w-full object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

const parseComplaint = (value: string): { complaint: string; explanation: string; photoUrl?: string; videoUrl?: string; videoThumbnail?: string } => {
  try {
    const o = JSON.parse(value);
    if (o && typeof o === "object" && "complaint" in o) {
      return {
        complaint: o.complaint || "",
        explanation: o.explanation || "",
        photoUrl: o.photoUrl || "",
        videoUrl: o.videoUrl || "",
        videoThumbnail: o.videoThumbnail || "",
      };
    }
  } catch (e) {
    // Treat as raw plain string
  }
  return { complaint: value || "", explanation: "", photoUrl: "", videoUrl: "", videoThumbnail: "" };
};
