import React, { useState, useEffect } from "react";
import { Shield } from "lucide-react";
import { StaffMember, Jobsheet } from "../../types.ts";

interface DirectorPanelTabProps {
  currentStaff: StaffMember;
  jobsheets: Jobsheet[];
}

interface StaffDbEntry {
  id: number;
  name: string;
  username: string;
  role: string;
  pin: string;
}

export default function DirectorPanelTab({
  currentStaff,
  jobsheets,
}: DirectorPanelTabProps) {
  const [directorStaff, setDirectorStaff] = useState<StaffDbEntry[]>([]);
  const [directorLoading, setDirectorLoading] = useState(false);
  const [editingPinUser, setEditingPinUser] = useState<string | null>(null);
  const [editingPinValue, setEditingPinValue] = useState("");

  const fetchDirectorStaff = async () => {
    setDirectorLoading(true);
    try {
      const res = await fetch(`/api/director/pins?requester=shahril`);
      if (res.ok) {
        const data = await res.json();
        setDirectorStaff(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to fetch director credentials:", err);
    } finally {
      setDirectorLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectorStaff();
  }, []);

  const handleUpdatePin = async (username: string, pinValue: string) => {
    if (!/^\d{4}$/.test(pinValue)) {
      alert("⚠️ Error: PIN must be exactly 4 digits (numeric).");
      return;
    }
    try {
      const res = await fetch("/api/director/pins/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requester: "shahril",
          username,
          newPin: pinValue
        })
      });
      if (res.ok) {
        alert(`✅ Success: PIN for ${username.toUpperCase()} updated to ${pinValue}.`);
        setEditingPinUser(null);
        fetchDirectorStaff();
      } else {
        const data = await res.json();
        alert(`❌ Update Failed: ${data.error || "Please verify credentials."}`);
      }
    } catch (err) {
      console.error(err);
      alert("❌ Critical: Network offline or backend unresponsive.");
    }
  };

  // Calculations
  const totalPipeline = jobsheets.reduce((sum, j) => sum + (j.totalAmount || 0), 0);
  const averageTicket = jobsheets.length > 0 ? totalPipeline / jobsheets.length : 0;

  return (
    <div className="space-y-6">
      <section className="bg-zinc-900 border border-amber-500/35 rounded p-5 shadow-2xl space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5 font-mono">
            <Shield className="w-4 h-4 text-amber-500 animate-pulse" />
            <span>Director Master Control Panel</span>
          </h3>
          <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-black uppercase tracking-wider">
            👑 DIRECTOR LIVE GATEWAY
          </span>
        </div>

        <div className="bg-amber-950/20 p-3.5 rounded border border-amber-500/20 space-y-1.5 text-[11px] text-zinc-350 leading-relaxed font-mono">
          <p className="text-amber-400 font-bold uppercase tracking-wider text-[9.5px] mb-0.5">⚠️ LIVE SECURITY PRIVILEGES ACTIVE:</p>
          <p>• Only your special account has access to view/edit login PINs in real time.</p>
          <p>• You can permanently delete or purge old folders with direct database clearance.</p>
        </div>

        {/* Financial projection box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
          <div className="bg-black border border-zinc-850 p-4 rounded text-center">
            <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest block">Estimated Pipeline Value</span>
            <span className="text-xl font-black text-amber-400 font-mono block mt-1.5">
              {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(totalPipeline)}
            </span>
          </div>
          <div className="bg-black border border-zinc-850 p-4 rounded text-center">
            <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest block">Average Ticket Size</span>
            <span className="text-xl font-black text-emerald-400 font-mono block mt-1.5">
              {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(averageTicket)}
            </span>
          </div>
        </div>

        {/* Crew Pins Table / List */}
        <div className="space-y-2 border-t border-zinc-800 pt-4">
          <h4 className="text-[10.5px] font-mono font-black uppercase text-zinc-400 tracking-wider">
            🔐 Shop Security Registry (Real-Time Database Sync)
          </h4>
          
          {directorLoading ? (
            <div className="flex items-center gap-2 py-8 justify-center">
              <div className="animate-spin w-4 h-4 border border-amber-400 border-t-transparent rounded-full" />
              <span className="text-xs text-zinc-500 font-mono">Syncing credentials...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto pr-1">
              {directorStaff.map((member) => (
                <div key={member.id} className="bg-black/60 border border-zinc-855 p-3 rounded flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white uppercase">{member.name}</p>
                    <p className="text-[9.5px] font-mono text-zinc-550 uppercase">
                      Username: <span className="text-zinc-400">{member.username}</span> | Role: <span className="text-amber-500">{member.role}</span>
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {editingPinUser === member.username ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="PIN"
                          value={editingPinValue}
                          onChange={(e) => setEditingPinValue(e.target.value.replace(/\D/g, ""))}
                          className="w-16 bg-zinc-950 border border-amber-500 rounded py-0.5 px-2 text-center text-xs text-amber-400 font-mono font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdatePin(member.username, editingPinValue)}
                          className="bg-amber-500 hover:bg-amber-600 text-black px-2 py-1 text-[10px] font-mono font-black uppercase rounded cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPinUser(null)}
                          className="bg-zinc-850 hover:bg-zinc-800 text-zinc-400 px-2 py-1 text-[10px] font-mono uppercase rounded cursor-pointer"
                        >
                          X
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/20 px-2.5 py-1 border border-emerald-900/30 rounded tracking-wider">
                          PIN: {member.pin}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPinUser(member.username);
                            setEditingPinValue(member.pin);
                          }}
                          className="text-zinc-400 hover:text-white underline text-[10px] font-mono uppercase px-2 py-1 cursor-pointer"
                        >
                          Edit PIN
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
