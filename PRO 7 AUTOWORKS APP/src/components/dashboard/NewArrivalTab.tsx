import React, { useState } from "react";
import { Search, Car, AlertCircle } from "lucide-react";
import { formatPlateNumber } from "../../utils/format.ts";
import { StaffMember } from "../../types.ts";

interface NewArrivalTabProps {
  currentStaff: StaffMember;
  onOpenJobsheet: (jobsheetId?: number, initialPlateToCheck?: string) => void;
}

export default function NewArrivalTab({
  currentStaff,
  onOpenJobsheet,
}: NewArrivalTabProps) {
  const [plateCheckInput, setPlateCheckInput] = useState("");
  const [plateSuggestions, setPlateSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [pastedStatusMessage, setPastedStatusMessage] = useState<{ type: "success" | "info" | "error"; text: string } | null>(null);

  const fetchSuggestions = async (val: string) => {
    if (!val.trim()) {
      setPlateSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`/api/vehicles/suggestions?q=${encodeURIComponent(val)}`);
      if (res.ok) {
        const data = await res.json();
        setPlateSuggestions(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePlateCheckChange = (val: string) => {
    setPlateCheckInput(val);
    fetchSuggestions(val);
  };

  const handleArrivalCheckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plateCheckInput.trim()) return;

    const formattedPlate = formatPlateNumber(plateCheckInput);
    setPastedStatusMessage(null);

    try {
      const res = await fetch(`/api/vehicles/${encodeURIComponent(formattedPlate)}`);
      if (res.status === 404) {
        setPastedStatusMessage({
          type: "info",
          text: `Plate "${formattedPlate}" not registered yet. Opening check-in page to register new vehicle.`
        });
        setTimeout(() => {
          onOpenJobsheet(undefined, formattedPlate);
        }, 1200);
      } else {
        const vehicle = await res.json();
        setPastedStatusMessage({
          type: "success",
          text: `Found customer ${vehicle.customerName} for ${formattedPlate}! Autoloading visit history.`
        });
        setTimeout(() => {
          onOpenJobsheet(undefined, formattedPlate);
        }, 1200);
      }
    } catch (e) {
      setPastedStatusMessage({
        type: "error",
        text: "Error looking up vehicle. Please try again."
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8">
      <section className="bg-zinc-900 border border-zinc-805 rounded p-5 shadow-2x shadow-black/80 relative overflow-hidden space-y-4">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
          <Car className="w-5 h-5 text-amber-500" />
          <h3 className="text-xs font-mono font-black uppercase text-zinc-300 tracking-wider">
            Vehicle Check-In Arrival Panel
          </h3>
        </div>
        
        <p className="text-[11px] font-mono text-zinc-400 leading-relaxed">
          Input vehicle license plate number below. The system will scan our registry to load client history, or initialize registration for new customers.
        </p>

        <form onSubmit={handleArrivalCheckSubmit} className="space-y-4">
          <div className="relative">
            <input
              id="vehicle-plate-arrival-input"
              type="text"
              placeholder="PLATE NUMBER (e.g. WYY 420)"
              value={plateCheckInput}
              onChange={(e) => handlePlateCheckChange(e.target.value)}
              onFocus={() => {
                setShowSuggestions(true);
                fetchSuggestions(plateCheckInput);
              }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 250)}
              className="w-full bg-black border-2 border-amber-500/40 p-4 rounded text-center text-xl font-mono text-amber-400 uppercase tracking-widest placeholder:text-zinc-800 outline-none focus:border-amber-500 ring-4 ring-amber-500/5 shadow-inner"
            />
            {/* Autocomplete Suggestions Popup */}
            {showSuggestions && plateSuggestions.length > 0 && (
              <div className="absolute z-50 left-0 right-0 mt-1 bg-zinc-950 border border-zinc-800 rounded shadow-2xl max-h-60 overflow-y-auto font-mono text-xs divide-y divide-zinc-900">
                {plateSuggestions.map((veh) => (
                  <button
                    key={veh.plateNumber}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                    }}
                    onClick={() => {
                      setPlateCheckInput(veh.plateNumber);
                      setPlateSuggestions([]);
                      setShowSuggestions(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-amber-500/15 hover:text-amber-400 flex justify-between items-center transition-colors cursor-pointer"
                  >
                    <div className="flex flex-col">
                      <span className="font-extrabold text-sm text-neutral-200 tracking-wider">
                        {veh.plateNumber}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {veh.vehicleModel} ({veh.vehicleYear})
                      </span>
                    </div>
                    <div className="text-right flex flex-col">
                      <span className="text-amber-500 font-sans tracking-tight font-medium">
                        {veh.customerName}
                      </span>
                      <span className="text-[9px] text-zinc-500">
                        {veh.phoneNumber}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            id="arrival-check-go-btn"
            type="submit"
            className="w-full bg-amber-500 hover:bg-amber-600 text-black font-black text-xs tracking-wider uppercase py-4 rounded transition-all shadow-xl hover:shadow-amber-500/10 active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4 stroke-[2.5]" />
            Perform System Scan
          </button>
        </form>

        {pastedStatusMessage && (
          <div className={`p-3 rounded text-xs leading-relaxed flex items-start gap-2 border ${
            pastedStatusMessage.type === "success" 
              ? "bg-emerald-950/40 text-emerald-300 border-emerald-900/40 font-mono text-[11px]"
              : pastedStatusMessage.type === "info"
              ? "bg-amber-950/40 text-amber-300 border-amber-900/40 font-mono text-[11px] animate-pulse"
              : "bg-red-950/40 text-red-300 border-red-900/40 font-mono text-[11px]"
          }`}>
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{pastedStatusMessage.text}</span>
          </div>
        )}
      </section>
    </div>
  );
}
