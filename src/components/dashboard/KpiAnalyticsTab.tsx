import React from "react";
import { TrendingUp, Calendar } from "lucide-react";
import { StaffMember, Jobsheet } from "../../types.ts";

interface KpiAnalyticsTabProps {
  currentStaff: StaffMember;
  jobsheets: Jobsheet[];
  staffList: StaffMember[];
  salesKpiTarget: number;
  handleKpiChange: (newVal: number) => void;
}

export default function KpiAnalyticsTab({
  currentStaff,
  jobsheets,
  staffList,
  salesKpiTarget,
  handleKpiChange,
}: KpiAnalyticsTabProps) {
  const [individualTargets, setIndividualTargets] = React.useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("shop_individual_kpi_targets");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleIndividualTargetChange = (uniqueKey: string, target: number) => {
    const updated = { ...individualTargets, [uniqueKey]: target };
    setIndividualTargets(updated);
    try {
      localStorage.setItem("shop_individual_kpi_targets", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5">
            <h4 className="text-xs font-mono font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-amber-500 animate-pulse" />
              <span>Crew Performance KPI visual board</span>
            </h4>
            <span className="text-[10px] text-zinc-550 block font-mono">
              Monthly sales targets and performance tracking. Completed splits are counted towards active streaks.
            </span>
          </div>

          {/* Target adjustment slider wrapper */}
          {currentStaff.username === "shahril" && (
            <div className="bg-black/60 p-3 rounded border border-zinc-850 flex flex-col gap-1.5 shrink-0 min-w-[220px]">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="font-extrabold uppercase text-zinc-500">Sales target goal:</span>
                <span className="text-amber-500 font-extrabold font-mono text-xs">
                  {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR", maximumFractionDigits: 0 }).format(salesKpiTarget)}
                </span>
              </div>
              <div className="space-y-1.5">
                <input
                  type="range"
                  min="1000"
                  max="30000"
                  step="1000"
                  value={salesKpiTarget}
                  onChange={(e) => handleKpiChange(Number(e.target.value))}
                  className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Circular KPI Progress Rings list */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(() => {
            const mandatedNames = ["ALIMIN", "ENDIKA", "AMIRUL", "SHAHRIL", "FAZLIN"];
            const chartMechs: any[] = [];
            const addedUsernames = new Set<string>();
            const addedBaseNames = new Set<string>();

            // Mandated Core Staff Setup
            mandatedNames.forEach(baseName => {
              const matchedStaff = (staffList || []).find(s => 
                s.name.trim().toUpperCase().includes(baseName)
              );
              
              if (matchedStaff) {
                const uname = matchedStaff.username.toLowerCase();
                chartMechs.push({
                  ...matchedStaff,
                  displayName: baseName,
                  searchName: matchedStaff.name,
                  uniqueKey: uname
                });
                addedUsernames.add(uname);
                addedBaseNames.add(baseName.toLowerCase());
              } else {
                const uname = baseName.toLowerCase();
                chartMechs.push({
                  name: baseName,
                  username: uname,
                  role: baseName === "SHAHRIL" || baseName === "FAZLIN" ? "ADMIN" : "MECHANIC",
                  displayName: baseName,
                  searchName: baseName,
                  uniqueKey: uname
                });
                addedUsernames.add(uname);
                addedBaseNames.add(baseName.toLowerCase());
              }
            });

            // Extra mechanics list additions
            (staffList || []).forEach(st => {
              const usernameLower = st.username.toLowerCase();
              const nameLower = st.name.toLowerCase();
              const isRepresented = addedUsernames.has(usernameLower) || 
                Array.from(addedBaseNames).some(base => nameLower.includes(base));
              
              if (st.role === "MECHANIC" && !isRepresented) {
                chartMechs.push({
                  ...st,
                  displayName: st.name,
                  searchName: st.name,
                  uniqueKey: usernameLower
                });
                addedUsernames.add(usernameLower);
              }
            });

            const isDirector = currentStaff.username.toLowerCase() === "shahril";
            const visibleMechs = isDirector
              ? chartMechs
              : chartMechs.filter(st => st.uniqueKey === currentStaff.username.toLowerCase());

            return visibleMechs.map((st) => {
              let singleJobsCount = 0;
              let jointJobsCount = 0;
              let earnedSales = 0;
              let pipelineSales = 0;

              (Array.isArray(jobsheets) ? jobsheets : []).forEach((job) => {
                const parts = (job.mechanicName || "").split(" & ").map(n => n.trim().toLowerCase());
                
                const isAssigned = parts.some(part => {
                  const nameLower = st.name.trim().toLowerCase();
                  const dispLower = st.displayName.trim().toLowerCase();
                  return part === nameLower || part === dispLower || part.includes(dispLower) || nameLower.includes(part);
                });

                if (isAssigned) {
                  const isMultiple = parts.length > 1;
                  const total = Number(job.totalAmount || 0);
                  const splitShare = isMultiple ? total / 2 : total;

                  if (isMultiple) {
                    jointJobsCount += 1;
                  } else {
                    singleJobsCount += 1;
                  }

                  if (job.status === "Completed" || job.status === "Delivered") {
                    earnedSales += splitShare;
                  } else {
                    pipelineSales += splitShare;
                  }
                }
              });

              const targetForThisStaff = individualTargets[st.uniqueKey] || salesKpiTarget || 15000;
              const progressPercent = Math.round((earnedSales / targetForThisStaff) * 100);
              const progressPercentClamped = Math.min(progressPercent, 100);
              
              const radius = 38;
              const strokeWidth = 8;
              const circumference = 2 * Math.PI * radius; // ~238.76
              const strokeOffset = circumference - (progressPercentClamped / 100) * circumference;

              const isKpiMet = earnedSales >= targetForThisStaff;
              const isOnTrack = earnedSales >= targetForThisStaff * 0.6;
              const primaryStrokeColor = isKpiMet ? "#10b981" : isOnTrack ? "#f59e0b" : "#3b82f6";

              return (
                <div key={st.uniqueKey} className="bg-zinc-950/70 border border-zinc-850 p-4.5 rounded-xl flex items-center justify-between gap-4 group hover:border-zinc-700 transition">
                  {/* Circular Vector Rings SVG */}
                  <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90 animate-fade-in" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        stroke="#161619"
                        strokeWidth={strokeWidth}
                        fill="transparent"
                      />
                      {pipelineSales > 0 && (
                        <circle
                          cx="50"
                          cy="50"
                          r={radius}
                          stroke="#ec4899"
                          strokeWidth={strokeWidth - 2}
                          strokeDasharray={`${(Math.min(((earnedSales + pipelineSales) / targetForThisStaff) * 100, 100) / 100) * circumference} 999`}
                          className="opacity-15"
                          fill="transparent"
                        />
                      )}
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        stroke={primaryStrokeColor}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeOffset}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>
                    
                    {/* Inner Central text percentage */}
                    <div className="absolute text-center select-none">
                      <span className="block font-mono text-sm font-black text-white leading-none">
                        {progressPercent}%
                      </span>
                      <span className="text-[7.5px] font-mono font-bold text-zinc-500 block uppercase tracking-tight mt-0.5">
                        {isKpiMet ? "MET" : "GOAL"}
                      </span>
                    </div>
                  </div>

                  {/* Staff Info desk columns */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 justify-between">
                      <span className="font-extrabold text-xs uppercase text-zinc-100 font-sans tracking-wide leading-none">
                        {st.displayName}
                      </span>
                      <span className={`text-[8.5px] font-mono leading-none border uppercase px-1.5 py-0.5 rounded ${
                        isKpiMet 
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                          : isOnTrack 
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                            : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                      }`}>
                        {isKpiMet ? "👑 Achieved" : isOnTrack ? "🔥 Active" : "⚡ Progress"}
                      </span>
                    </div>

                    <div className="space-y-1 font-mono text-[10px] pt-1 border-t border-zinc-900 mt-2">
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Individual goal:</span>
                        <strong className="text-amber-500 font-bold">
                          {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR", maximumFractionDigits: 0 }).format(targetForThisStaff)}
                        </strong>
                      </div>
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Earned sales share:</span>
                        <strong className="text-white">
                          {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(earnedSales)}
                        </strong>
                      </div>
                      {pipelineSales > 0 && (
                        <div className="flex justify-between items-center text-pink-500/95 text-[9.5px]">
                          <span>In-Pipeline projections:</span>
                          <strong>+ {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(pipelineSales)}</strong>
                        </div>
                      )}
                      <div className="flex justify-between items-center text-[9px] text-zinc-550 pt-0.5">
                        <span>Total Jobs Service splits:</span>
                        <span>{singleJobsCount + jointJobsCount} ({singleJobsCount}S/{jointJobsCount}J)</span>
                      </div>

                      {/* Admin Slider for Individual KPI customization */}
                      {currentStaff.username === "shahril" && (
                        <div className="pt-2 border-t border-zinc-900/60 mt-1.5 space-y-1">
                          <div className="flex justify-between items-center text-[8.5px] font-mono text-zinc-500">
                            <span>ADJUST TARGET (UP TO RM30K):</span>
                          </div>
                          <input
                            type="range"
                            min="1000"
                            max="30000"
                            step="1000"
                            value={targetForThisStaff}
                            onChange={(e) => handleIndividualTargetChange(st.uniqueKey, Number(e.target.value))}
                            className="w-full h-1 bg-zinc-850 rounded appearance-none cursor-pointer accent-amber-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </section>

      {/* BEST WAY TO ACHIEVE KPI STRATEGY PANEL (DIRECTOR ONLY) */}
      {currentStaff.username === "shahril" && (
        <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
          <div className="border-b border-zinc-800 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5 font-mono">
              💡 Director Strategy: What is the best way to set and track staff KPIs?
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans text-zinc-400 leading-relaxed">
            <div className="bg-black/35 p-4 rounded border border-zinc-850 space-y-2">
              <h4 className="font-extrabold font-mono text-zinc-200 text-[11px] uppercase tracking-wide">
                🎯 1. Target formulas formulation
              </h4>
              <p className="font-mono text-[11px]">
                The optimal target relates to base salary cost margins. Standard multipliers suggest:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-zinc-400 text-[11px] font-mono">
                <li>Set goals between 3x - 4x of total mechanic base cost expenses.</li>
                <li>Juniors start at <span className="text-amber-500">RM 3,000</span>, scaling up to <span className="text-amber-500">RM 5,000</span>+ as certification credentials advance.</li>
              </ul>
            </div>

            <div className="bg-black/35 p-4 rounded border border-zinc-850 space-y-2">
              <h4 className="font-extrabold font-mono text-zinc-200 text-[11px] uppercase tracking-wide">
                📈 2. Boosting shop processing yields
              </h4>
              <p className="font-mono text-[11px]">
                Maximizing throughput rates without compromising work safety thresholds:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-zinc-400 text-[11px] font-mono">
                <li>Review the active pipeline list daily. Get juniors clearing parts diagnostic checks.</li>
                <li>Leverage joint jobs splits so waiting diagnostic slots rotate 2x faster!</li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
