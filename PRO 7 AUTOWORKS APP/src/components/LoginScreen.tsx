import React, { useState, useEffect } from "react";
import { StaffMember } from "../types.ts";
import { ShieldCheck, UserCheck, Wrench } from "lucide-react";

interface LoginScreenProps {
  onLoginSuccess: (member: StaffMember) => void;
  onThemeChange?: (theme: "dark" | "light") => void;
}

export default function LoginScreen({ onLoginSuccess, onThemeChange }: LoginScreenProps) {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedUsername, setSelectedUsername] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Fetch seed users
    fetch("/api/staff")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setStaffList(data);
        if (data.length > 0) {
          const firstUser = data[0];
          setSelectedUsername(firstUser.username);
          if (firstUser.theme && onThemeChange) {
            onThemeChange(firstUser.theme as "dark" | "light");
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        // Fallback seed list if connection momentarily buffers
        const fallbackList: StaffMember[] = [
          { id: 1, username: "shahril", name: "SHAHRIL (DIRECTOR)", role: "ADMIN", theme: "light" },
          { id: 2, username: "fazlin", name: "FAZLIN (ADMIN)", role: "ADMIN", theme: "light" },
          { id: 3, username: "alimin", name: "ALIMIN (TEAM LEADER)", role: "MECHANIC", theme: "light" },
          { id: 4, username: "endika", name: "ENDIKA (SENIOR MECHANIC)", role: "MECHANIC", theme: "light" },
          { id: 5, username: "amirul", name: "AMIRUL (JUNIOR MECHANIC)", role: "MECHANIC", theme: "light" }
        ];
        setStaffList(fallbackList);
        setSelectedUsername("shahril");
        setLoading(false);
      });
  }, [onThemeChange]);

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      setError("");
      setPin((prev) => prev + num);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin("");
    setError("");
  };

  // Run login when pin hits 4 chars
  useEffect(() => {
    if (pin.length === 4) {
      setError("");
      fetch("/api/staff/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: selectedUsername,
          pin,
        }),
      })
         .then(async (res) => {
           const data = await res.json();
           if (!res.ok) {
             throw new Error(data.error || "Authentication failed.");
           }
           onLoginSuccess(data);
         })
         .catch((err: any) => {
           setError(err.message || "Invalid PIN. Try again.");
           setPin(""); // reset pin on error
         });
    }
  }, [pin, selectedUsername, onLoginSuccess]);

  if (loading) {
    return (
      <div id="login-loading-screen" className="flex flex-col items-center justify-center min-h-screen bg-zinc-950 text-zinc-400 font-mono">
        <div className="animate-spin text-amber-500 mb-4">
          <Wrench className="w-10 h-10" />
        </div>
        <p className="text-xs uppercase tracking-widest font-black">Assembling P7 Workshop System...</p>
      </div>
    );
  }

  const selectedMemberObj = staffList.find((m) => m.username === selectedUsername);

  return (
    <div id="login-screen-root" className="flex flex-col justify-between min-h-screen bg-zinc-950 text-zinc-100 px-4 py-8">
      {/* Top Brand Block */}
      <div className="text-center pt-4">
        <div className="w-12 h-12 bg-amber-500 rounded flex items-center justify-center font-black text-black text-2xl italic shadow-lg shadow-amber-500/20 mx-auto mb-3">
          P7
        </div>
        <h1 className="text-xl font-black tracking-tighter uppercase leading-none text-zinc-100">
          PRO 7 AUTOWORKS
        </h1>
        <p className="text-[10px] text-amber-500 font-mono font-bold tracking-[0.2em] uppercase mt-1 opacity-90">
          WORKSHOP MGT SYS v2.4
        </p>
      </div>

      {/* Main Form Box */}
      <div className="w-full max-w-sm mx-auto space-y-6 bg-zinc-900/50 border border-zinc-850 p-6 rounded-lg shadow-2xl">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
            Select Staff Identity
          </label>
          <div className="relative">
            <select
              id="staff-username-select"
              value={selectedUsername}
              onChange={(e) => {
                const username = e.target.value;
                setSelectedUsername(username);
                setPin("");
                setError("");
                const member = staffList.find((m) => m.username === username);
                if (member && member.theme && onThemeChange) {
                  onThemeChange(member.theme as "dark" | "light");
                }
              }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded py-3 px-4 text-base text-zinc-100 font-mono font-bold focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 appearance-none cursor-pointer"
            >
              {staffList.map((m) => (
                <option key={m.username} value={m.username} className="bg-zinc-950 text-zinc-100 font-mono">
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-amber-500">
              ▼
            </div>
          </div>
        </div>

        {/* PIN Entered Display Indicator */}
        <div className="space-y-2 text-center">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
            Enter 4-Digit Entry PIN
          </span>
          <div className="flex justify-center gap-3.5 mt-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`w-12 h-12 rounded border-2 flex items-center justify-center transition-all ${
                  pin.length > idx
                    ? "border-amber-500 bg-amber-500/10 scale-105 shadow-md shadow-amber-500/5"
                    : "border-zinc-800 bg-black/60"
                }`}
              >
                {pin.length > idx ? (
                  <div className="w-4 h-4 bg-amber-500 rounded-sm font-mono" />
                ) : null}
              </div>
            ))}
          </div>

          {error ? (
            <p className="text-sm font-mono font-black text-red-500 mt-2 animate-shake">{error}</p>
          ) : selectedMemberObj ? (
            <p className="text-xs font-mono text-zinc-500 mt-2 flex items-center justify-center gap-1.5 uppercase">
              <UserCheck className="w-3.5 h-3.5 text-zinc-500" />
              Role: <span className="font-bold text-amber-500">{selectedMemberObj.role}</span>
            </p>
          ) : null}
        </div>

        {/* Tactile Keypad */}
        <div className="grid grid-cols-3 gap-3.5 max-w-[280px] mx-auto pt-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
            <button
              key={num}
              type="button"
              className="w-16 h-16 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-855 hover:border-amber-500/50 focus:outline-none flex items-center justify-center text-xl font-mono font-bold active:bg-amber-500 active:text-black transition-all active:scale-95 text-zinc-200"
              onClick={() => handleKeyPress(num)}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            className="w-16 h-16 rounded bg-zinc-855 border border-zinc-800 hover:bg-zinc-900 hover:border-zinc-700 focus:outline-none flex items-center justify-center text-[10px] font-mono font-black tracking-wider text-zinc-500 active:scale-95"
            onClick={handleClear}
          >
            CLEAR
          </button>
          <button
            type="button"
            className="w-16 h-16 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-855 hover:border-amber-500/50 focus:outline-none flex items-center justify-center text-xl font-mono font-bold active:bg-amber-500 active:text-black transition-all active:scale-95 text-zinc-200"
            onClick={() => handleKeyPress("0")}
          >
            0
          </button>
          <button
            type="button"
            className="w-16 h-16 rounded bg-zinc-855 border border-zinc-800 hover:bg-zinc-900 hover:border-zinc-700 focus:outline-none flex items-center justify-center text-lg font-mono text-zinc-450 active:scale-95"
            onClick={handleBackspace}
          >
            ⌫
          </button>
        </div>
      </div>

      {/* Footer Credentials */}
      <div className="text-center pt-3 text-[10px] text-zinc-500 font-mono space-y-1">
        <p className="flex items-center justify-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-zinc-600" />
          Pro 7 Autoworks Secured Access Control
        </p>
        <p>Default access PIN: 1234 for all crew members</p>
      </div>
    </div>
  );
}
