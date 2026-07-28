import React, { useState } from "react";
import { Upload, AlertTriangle, CheckCircle2, Download, Database, Code, ShieldCheck } from "lucide-react";
import * as XLSX from "xlsx";
import { formatPlateNumber, formatPhoneNumber } from "../../utils/format.ts";
import { StaffMember } from "../../types.ts";

interface ExcelImporterTabProps {
  currentStaff: StaffMember;
  fetchStatsAndJobs: () => void;
}

export default function ExcelImporterTab({
  currentStaff,
  fetchStatsAndJobs,
}: ExcelImporterTabProps) {
  // Importer states
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRecords, setCsvRecords] = useState<string[][]>([]);
  const [importMappings, setImportMappings] = useState<Record<string, string>>({
    plateNumber: "",
    customerName: "",
    phoneNumber: "",
    vehicleModel: "",
    engineCapacity: "",
    transmissionType: "",
    vehicleYear: "",
    vinNumber: "",
    mileage: ""
  });
  const [pastedText, setPastedText] = useState("");
  const [importResult, setImportResult] = useState<{ processed: number; success: number; skipped: number; errors: string[] } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [bulkImporting, setBulkImporting] = useState(false);

  // Backup & Restore states
  const [dbRestoring, setDbRestoring] = useState(false);
  const [dbRestoreStatus, setDbRestoreStatus] = useState<string | null>(null);
  const [dbRestoreError, setDbRestoreError] = useState<string | null>(null);

  const [codeRestoring, setCodeRestoring] = useState(false);
  const [codeRestoreStatus, setCodeRestoreStatus] = useState<string | null>(null);
  const [codeRestoreError, setCodeRestoreError] = useState<string | null>(null);

  const customParseCSV = (text: string): string[][] => {
    const rawLines = text.split(/\r\n|\r|\n/);
    const lines: string[][] = [];

    let commaCount = 0;
    let semicolonCount = 0;
    const testLines = rawLines.filter(l => l.trim() !== "").slice(0, 5);
    testLines.forEach(l => {
      commaCount += (l.match(/,/g) || []).length;
      semicolonCount += (l.match(/;/g) || []).length;
    });

    const delimiter = semicolonCount > commaCount ? ';' : ',';

    for (const rawLine of rawLines) {
      if (rawLine.trim() === "") continue;

      const row: string[] = [];
      let inQuotes = false;
      let currentVal = "";

      for (let i = 0; i < rawLine.length; i++) {
        const char = rawLine[i];
        const nextChar = rawLine[i + 1];

        if (char === '"') {
          const isAtFieldStart = (i === 0 || rawLine[i - 1] === delimiter);
          if (isAtFieldStart && !inQuotes) {
            inQuotes = true;
          } else if (inQuotes) {
            if (nextChar === '"') {
              currentVal += '"';
              i++;
            } else {
              inQuotes = false;
            }
          } else {
            currentVal += char;
          }
        } else if (char === delimiter && !inQuotes) {
          row.push(currentVal);
          currentVal = "";
        } else {
          currentVal += char;
        }
      }
      row.push(currentVal);
      if (row.some(val => val.trim() !== "")) {
        lines.push(row);
      }
    }
    return lines;
  };

  const processParsedRecords = (parsed: string[][]) => {
    if (parsed.length < 2) {
      setImportError("The pasted or uploaded data must have a header row and at least 1 data row.");
      return;
    }

    const labelGuessesForDetection = [
      "plate", "reg", "plat", "nama", "customer", "phone", "hp", "tel", "status", "date", "model", "gear", "trans", "chassis", "vin"
    ];

    let col1LabelsCount = 0;
    let nonCcRow = 0;
    const sampleRows = parsed.slice(0, 15);
    sampleRows.forEach(row => {
      if (row.length > 0 && row[0]) {
        const cell = row[0].toString().toLowerCase().trim();
        if (cell) {
          nonCcRow++;
          if (labelGuessesForDetection.some(g => cell.includes(g) || cell.endsWith(":"))) {
            col1LabelsCount++;
          }
        }
      }
    });

    const isVerticalLayout = parsed.length < 60 && nonCcRow >= 3 && (col1LabelsCount / nonCcRow) >= 0.7 && parsed.every(row => row.length <= 3);

    if (isVerticalLayout) {
      const recordsList: Record<string, string>[] = [];
      let currentRecord: Record<string, string> = {};

      const keysDefinition = {
        plateNumber: ["plate", "reg", "plat", "no kenderaan", "car plate"],
        customerName: ["name", "cust", "nama", "owner", "customer_name", "pelanggan"],
        phoneNumber: ["phone", "tel", "contact", "no tel", "telefon", "mobile", "hp", "h/p"],
        vehicleModel: ["model", "vehicle", "car", "model kenderaan", "brand"],
        engineCapacity: ["engine", "cc", "capacity", "litre", "liter", "enjin"],
        transmissionType: ["trans", "gear", "gearbox", "transmission"],
        vehicleYear: ["year", "manufactured", "tahun"],
        vinNumber: ["vin", "chassis", "vin number"],
        mileage: ["mileage", "odo", "odometer", "km", "distance", "jarak", "mile"]
      };

      parsed.forEach(row => {
        if (row.length < 2) return;
        const colA = (row[0] || "").toString().trim();
        const colB = (row[1] || "").toString().trim();
        if (!colA) return;

        const colA_lower = colA.toLowerCase();

        let matchedKey: keyof typeof keysDefinition | null = null;
        if (keysDefinition.plateNumber.some(g => colA_lower.includes(g))) {
          matchedKey = "plateNumber";
        } else if (keysDefinition.customerName.some(g => colA_lower.includes(g))) {
          matchedKey = "customerName";
        } else if (keysDefinition.phoneNumber.some(g => colA_lower.includes(g))) {
          matchedKey = "phoneNumber";
        } else if (keysDefinition.vehicleModel.some(g => colA_lower.includes(g))) {
          matchedKey = "vehicleModel";
        } else if (keysDefinition.engineCapacity.some(g => colA_lower.includes(g))) {
          matchedKey = "engineCapacity";
        } else if (keysDefinition.transmissionType.some(g => colA_lower.includes(g))) {
          matchedKey = "transmissionType";
        } else if (keysDefinition.vehicleYear.some(g => colA_lower.includes(g))) {
          matchedKey = "vehicleYear";
        } else if (keysDefinition.vinNumber.some(g => colA_lower.includes(g))) {
          matchedKey = "vinNumber";
        } else if (keysDefinition.mileage.some(g => colA_lower.includes(g))) {
          matchedKey = "mileage";
        }

        if (matchedKey) {
          if (currentRecord[matchedKey] !== undefined) {
            if (currentRecord.plateNumber || currentRecord.customerName) {
              recordsList.push(currentRecord);
            }
            currentRecord = {};
          }
          currentRecord[matchedKey] = colB;
        }
      });

      if (currentRecord.plateNumber || currentRecord.customerName) {
        recordsList.push(currentRecord);
      }

      if (recordsList.length > 0) {
        const flatHeaders = [
          "Plate Number",
          "Customer Name",
          "Phone Number",
          "Vehicle Model",
          "Engine Capacity",
          "Transmission Type",
          "Vehicle Year",
          "VIN Number",
          "Mileage"
        ];
        
        const flatRows = recordsList.map(rec => [
          rec.plateNumber || "",
          rec.customerName || "",
          rec.phoneNumber || "",
          rec.vehicleModel || "",
          rec.engineCapacity || "",
          rec.transmissionType || "",
          rec.vehicleYear || "",
          rec.vinNumber || "",
          rec.mileage || ""
        ]);

        setCsvHeaders(flatHeaders);
        setCsvRecords(flatRows);

        const verticalMappings = {
          plateNumber: "0",
          customerName: "1",
          phoneNumber: "2",
          vehicleModel: "3",
          engineCapacity: "4",
          transmissionType: "5",
          vehicleYear: "6",
          vinNumber: "7",
          mileage: "8"
        };
        setImportMappings(verticalMappings);
        return;
      }
    }

    let bestHeaderRowIndex = 0;
    let maxHeaderMatches = 0;

    const plateGuesses = ["plate", "reg", "no plate", "number plate", "registration", "no_plate", "no kenderaan", "car plate", "plat"];
    const nameGuesses = ["name", "cust", "customer", "owner", "customer_name", "nama", "names", "pelanggan"];
    const phoneGuesses = ["phone", "tel", "contact", "no tel", "no_tel", "telefon", "mobile", "hp", "h/p"];
    const modelGuesses = ["model", "vehicle", "car", "model kenderaan", "brand"];

    const allGuesses = [...plateGuesses, ...nameGuesses, ...phoneGuesses, ...modelGuesses];

    const checkLimit = Math.min(parsed.length, 10);
    for (let r = 0; r < checkLimit; r++) {
      const row = parsed[r] || [];
      let matches = 0;
      row.forEach(cell => {
        if (!cell) return;
        const cell_lower = cell.toLowerCase().trim();
        if (allGuesses.some(g => cell_lower === g || cell_lower.includes(g))) {
          matches++;
        }
      });
      
      if (matches >= 2) {
        bestHeaderRowIndex = r;
        maxHeaderMatches = matches;
        break;
      }

      if (matches > maxHeaderMatches) {
        maxHeaderMatches = matches;
        bestHeaderRowIndex = r;
      }
    }

    const headers = parsed[bestHeaderRowIndex].map(h => h.trim());
    setCsvHeaders(headers);
    setCsvRecords(parsed.slice(bestHeaderRowIndex + 1));

    const newMappings: Record<string, string> = {
      plateNumber: "",
      customerName: "",
      phoneNumber: "",
      vehicleModel: "",
      engineCapacity: "",
      transmissionType: "",
      vehicleYear: "",
      vinNumber: "",
      mileage: ""
    };

    const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
    const hasNameColA = normalizedHeaders[0] && nameGuesses.some(g => normalizedHeaders[0].includes(g));
    const hasPhoneColB = normalizedHeaders[1] && phoneGuesses.some(g => normalizedHeaders[1].includes(g));

    if (
      normalizedHeaders.length >= 7 &&
      ((normalizedHeaders[0]?.includes("name") || normalizedHeaders[0]?.includes("nama") || hasNameColA) &&
       (normalizedHeaders[1]?.includes("h/p") || normalizedHeaders[1]?.includes("hp") || normalizedHeaders[1]?.includes("tel") || hasPhoneColB))
    ) {
      newMappings.customerName = "0";
      newMappings.phoneNumber = "1";
      newMappings.vehicleModel = normalizedHeaders[2] ? "2" : "";
      newMappings.engineCapacity = normalizedHeaders[3] ? "3" : "";
      newMappings.transmissionType = normalizedHeaders[4] ? "4" : "";
      newMappings.vehicleYear = normalizedHeaders[5] ? "5" : "";
      const plateIdx = normalizedHeaders.findIndex(h => plateGuesses.some(g => h.includes(g)));
      newMappings.plateNumber = plateIdx !== -1 ? String(plateIdx) : "6";
      newMappings.vinNumber = normalizedHeaders.length >= 9 ? "8" : (normalizedHeaders.length >= 8 ? "7" : "");
      
      const mileageIdx = normalizedHeaders.findIndex(h => ["mileage", "odo", "odometer", "km", "distance", "jarak", "mile"].some(g => h.includes(g)));
      newMappings.mileage = mileageIdx !== -1 ? String(mileageIdx) : (normalizedHeaders.length >= 10 ? "9" : (normalizedHeaders.length >= 9 && newMappings.vinNumber === "8" ? "7" : ""));
    } else {
      const engineGuesses = ["engine", "cc", "capacity", "litre", "liter", "enjin"];
      const transGuesses = ["trans", "gear", "gearbox", "transmission", "transmisi"];
      const yearGuesses = ["year", "manufactured", "tahun", "manufacture"];
      const vinGuesses = ["vin", "chassis", "vin number", "chassis number", "no chassis", "chasis"];
      const mileageGuesses = ["mileage", "odo", "odometer", "km", "distance", "jarak", "mile"];

      headers.forEach((header, index) => {
        const lowerH = header.toLowerCase().trim();
        if (!lowerH) return;

        if (plateGuesses.some(g => lowerH.includes(g)) && !newMappings.plateNumber) {
          newMappings.plateNumber = String(index);
        } else if (nameGuesses.some(g => lowerH.includes(g)) && !newMappings.customerName) {
          newMappings.customerName = String(index);
        } else if (phoneGuesses.some(g => lowerH.includes(g)) && !newMappings.phoneNumber) {
          newMappings.phoneNumber = String(index);
        } else if (modelGuesses.some(g => lowerH.includes(g)) && !newMappings.vehicleModel) {
          newMappings.vehicleModel = String(index);
        } else if (engineGuesses.some(g => lowerH.includes(g)) && !newMappings.engineCapacity) {
          newMappings.engineCapacity = String(index);
        } else if (transGuesses.some(g => lowerH.includes(g)) && !newMappings.transmissionType) {
          newMappings.transmissionType = String(index);
        } else if (yearGuesses.some(g => lowerH.includes(g)) && !newMappings.vehicleYear) {
          newMappings.vehicleYear = String(index);
        } else if (vinGuesses.some(g => lowerH.includes(g)) && !newMappings.vinNumber) {
          newMappings.vinNumber = String(index);
        } else if (mileageGuesses.some(g => lowerH.includes(g)) && !newMappings.mileage) {
          newMappings.mileage = String(index);
        }
      });
    }

    if (!newMappings.plateNumber && headers.length >= 7) {
      newMappings.customerName = "0";
      newMappings.phoneNumber = "1";
      newMappings.vehicleModel = "2";
      newMappings.engineCapacity = "3";
      newMappings.transmissionType = "4";
      newMappings.vehicleYear = "5";
      newMappings.plateNumber = "6";
      newMappings.vinNumber = headers.length >= 9 ? "8" : (headers.length >= 8 ? "7" : "");
      
      const mileageIdx = normalizedHeaders.findIndex(h => ["mileage", "odo", "odometer", "km", "distance", "jarak", "mile"].some(g => h.includes(g)));
      newMappings.mileage = mileageIdx !== -1 ? String(mileageIdx) : (headers.length >= 10 ? "9" : (headers.length >= 9 && newMappings.vinNumber === "8" ? "7" : ""));
    }

    setImportMappings(newMappings);
  };

  const processRawText = (rawText: string) => {
    setImportError(null);
    setImportResult(null);

    if (!rawText.trim()) {
      setImportError("Please drag/upload a CSV file or paste some data first.");
      return;
    }

    try {
      const lineSamples = rawText.split(/\r\n|\r|\n/).slice(0, 3);
      const hasTabs = lineSamples.some(l => l.includes("\t"));
      let parsed: string[][] = [];

      if (hasTabs) {
        parsed = rawText.split(/\r\n|\r|\n/)
          .map(line => line.split("\t"))
          .filter(row => row.some(val => val.trim() !== ""));
      } else {
        parsed = customParseCSV(rawText);
      }

      processParsedRecords(parsed);
    } catch (err: any) {
      setImportError("Error processing data: " + err.message);
    }
  };

  const handleFile = (file: File) => {
    setImportError(null);
    setImportResult(null);

    const isExcel = file.name.toLowerCase().endsWith(".xlsx") || file.name.toLowerCase().endsWith(".xls");
    const reader = new FileReader();

    if (isExcel) {
      reader.onload = (event) => {
        try {
          const data = event.target?.result;
          if (data) {
            const workbook = XLSX.read(data, { type: "array" });
            
            if (workbook.SheetNames.length === 0) {
              throw new Error("No worksheets found in this workbook.");
            }

            let selectedSheetName = workbook.SheetNames[0];
            let worksheet = workbook.Sheets[selectedSheetName];
            let maxRowsCount = -1;

            for (const name of workbook.SheetNames) {
              const ws = workbook.Sheets[name];
              if (!ws) continue;

              let minRow = 0;
              let maxRow = 0;
              let minCol = 0;
              let maxCol = 0;
              let hasCells = false;

              for (const key in ws) {
                if (key.startsWith("!")) continue;
                const match = key.match(/^([A-Z]+)([0-9]+)$/i);
                if (match) {
                  const colStr = match[1].toUpperCase();
                  const rowNum = parseInt(match[2], 10);

                  let colIndex = 0;
                  for (let i = 0; i < colStr.length; i++) {
                    colIndex = colIndex * 26 + (colStr.charCodeAt(i) - 64);
                  }

                  if (!hasCells) {
                    minRow = rowNum;
                    maxRow = rowNum;
                    minCol = colIndex;
                    maxCol = colIndex;
                    hasCells = true;
                  } else {
                    if (rowNum < minRow) minRow = rowNum;
                    if (rowNum > maxRow) maxRow = rowNum;
                    if (colIndex < minCol) minCol = colIndex;
                    if (colIndex > maxCol) maxCol = colIndex;
                  }
                }
              }

              if (hasCells) {
                const getColLetter = (cIndex: number) => {
                  let temp = cIndex;
                  let letter = "";
                  while (temp > 0) {
                    let modulo = (temp - 1) % 26;
                    letter = String.fromCharCode(65 + modulo) + letter;
                    temp = Math.floor((temp - modulo) / 26);
                  }
                  return letter;
                };

                const startCell = `${getColLetter(minCol)}${minRow}`;
                const endCell = `${getColLetter(maxCol)}${maxRow}`;
                ws["!ref"] = `${startCell}:${endCell}`;
              }

              const parsedTemp: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
              const nonEmtpyRows = parsedTemp.filter(row => 
                Array.isArray(row) && row.some(cell => cell !== null && cell !== undefined && String(cell).trim() !== "")
              ).length;

              if (nonEmtpyRows > maxRowsCount) {
                maxRowsCount = nonEmtpyRows;
                selectedSheetName = name;
                worksheet = ws;
              }
            }

            const parsed: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            
            const strings: string[][] = parsed.map(row => 
              (Array.isArray(row) ? row : []).map(cell => 
                (cell !== null && cell !== undefined) ? String(cell).trim() : ""
              )
            ).filter(row => row.some(cell => cell !== ""));

            processParsedRecords(strings);
          }
        } catch (err: any) {
          setImportError("Error processing Excel file: " + err.message);
        }
      };
      reader.onerror = () => {
        setImportError("Failed to read Excel file.");
      };
      reader.readAsArrayBuffer(file);
    } else {
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          processRawText(text);
        }
      };
      reader.onerror = () => {
        setImportError("Failed to read CSV file.");
      };
      reader.readAsText(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleFile(file);
  };

  const handleImportSubmit = async () => {
    setImportError(null);
    setImportResult(null);

    if (importMappings.plateNumber === "") {
      setImportError("Mismatch alert: You MUST map 'Plate Number' to complete importing.");
      return;
    }
    if (importMappings.customerName === "") {
      setImportError("Mismatch alert: You MUST map 'Customer Name' to complete importing.");
      return;
    }

    setBulkImporting(true);

    try {
      const payload = {
        mappings: importMappings,
        records: csvRecords
      };

      const res = await fetch("/api/vehicles/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const result = await res.json();
        setImportResult(result);
        fetchStatsAndJobs();
        // Clear variables
        setCsvHeaders([]);
        setCsvRecords([]);
        setPastedText("");
      } else {
        const data = await res.json();
        setImportError(data.error || "A secure server error halted spreadsheet ingestion.");
      }
    } catch (err: any) {
      setImportError("Offline sync failure: " + err.message);
    } finally {
      setBulkImporting(false);
    }
  };

  const handleDbRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDbRestoring(true);
    setDbRestoreStatus("Reading backup file...");
    setDbRestoreError(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const textStr = evt.target?.result as string;
        const json = JSON.parse(textStr);

        if (json.type !== "database" || !json.data) {
          throw new Error("This file does not contain valid Pro 7 database backup data.");
        }

        setDbRestoreStatus("Uploading data & restoring tables on server...");
        const res = await fetch("/api/backup/database/restore", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(json)
        });

        if (res.ok) {
          setDbRestoreStatus("Success! Database restored.");
          fetchStatsAndJobs();
          setTimeout(() => setDbRestoreStatus(null), 5000);
        } else {
          const resData = await res.json();
          throw new Error(resData.error || "Server rejected database restoration.");
        }
      } catch (err: any) {
        console.error("DB restore failed:", err);
        setDbRestoreError(err.message || String(err));
        setDbRestoreStatus(null);
      } finally {
        setDbRestoring(false);
        e.target.value = "";
      }
    };
    reader.onerror = () => {
      setDbRestoreError("Failed to read the selected backup file.");
      setDbRestoring(false);
    };
    reader.readAsText(file);
  };

  const handleCodeRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("WARNING: Restoring codebase will replace all source code files of this application immediately. Are you sure you want to write these code files back?")) {
      e.target.value = "";
      return;
    }

    setCodeRestoring(true);
    setCodeRestoreStatus("Reading codebase backup file...");
    setCodeRestoreError(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const textStr = evt.target?.result as string;
        const json = JSON.parse(textStr);

        if (json.type !== "codebase" || !json.files) {
          throw new Error("This file does not contain valid Pro 7 workspace codebase backup data.");
        }

        setCodeRestoreStatus("Uploading code files to workspace overlay...");
        const res = await fetch("/api/backup/codebase/restore", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(json)
        });

        if (res.ok) {
          setCodeRestoreStatus("Full codebase files restored! System syncing / reloading page in 3 seconds...");
          setTimeout(() => {
            window.location.reload();
          }, 3500);
        } else {
          const resData = await res.json();
          throw new Error(resData.error || "Server rejected codebase restoration.");
        }
      } catch (err: any) {
        console.error("Code restore failed:", err);
        setCodeRestoreError(err.message || String(err));
        setCodeRestoreStatus(null);
        setCodeRestoring(false);
      } finally {
        e.target.value = "";
      }
    };
    reader.onerror = () => {
      setCodeRestoreError("Failed to read the selected codebase backup file.");
      setCodeRestoring(false);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2">
          <Upload className="w-5 h-5 text-amber-500 animate-pulse" />
          <h3 className="text-xs font-mono font-bold tracking-widest text-zinc-300 uppercase">
            Excel / CSV Batch Customer Ingestor
          </h3>
        </div>

        <p className="text-[11.5px] font-sans text-zinc-400 leading-relaxed">
          Upload active customer lists or database dumps (supports standard <span className="text-amber-400 font-mono">.xlsx</span>, <span className="text-amber-400 font-mono">.xls</span>, and <span className="text-amber-400 font-mono">.csv</span> formats). Features direct column header matching and instant coordinate alignment guidelines.
        </p>

        {/* Drag Over Drop File Zone */}
        <div 
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add("border-amber-500", "bg-amber-500/5");
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove("border-amber-500", "bg-amber-500/5");
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove("border-amber-500", "bg-amber-500/5");
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className="border border-dashed border-zinc-850 bg-zinc-950/50 hover:bg-zinc-950 transition-all rounded p-8 text-center relative cursor-pointer group"
        >
          <Upload className="w-8 h-8 text-zinc-650 group-hover:text-amber-500 mx-auto mb-3 transition" />
          <p className="text-xs font-black font-mono text-zinc-300 uppercase">Drop spreadsheet file here</p>
          <p className="text-[10px] text-zinc-550 font-mono mt-1 uppercase">OR CLICK TO BROWSE LOCAL SYSTEM</p>
          <input
            id="csv-importer-file-field"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        {/* Bulk Raw Paste Container */}
        <div className="space-y-2">
          <label className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest block">
            Direct Database Row Batch Paste (CSV Text or TSV Excel Cells):
          </label>
          <textarea
            id="csv-direct-paste-text"
            rows={3}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Copy and Paste values directly from Google Sheets/Microsoft Excel spreadsheet cells here..."
            className="w-full bg-black/60 border border-zinc-805 rounded p-3 text-xs text-zinc-400 font-mono focus:outline-none focus:border-amber-500"
          />
          <button
            onClick={() => processRawText(pastedText)}
            className="bg-zinc-850 hover:bg-zinc-800 text-zinc-300 hover:text-white px-3 py-2 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition cursor-pointer border border-zinc-800"
          >
            Process Pasted Cells Rows
          </button>
        </div>

        {/* ERROR MESSAGES */}
        {importError && (
          <div className="bg-red-950/20 text-red-400 border border-red-900/40 p-3.5 rounded text-xs flex items-start gap-2.5 font-mono text-[11px]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{importError}</span>
          </div>
        )}

        {/* SUCCESS INGESTION METRICS METERS */}
        {importResult && (
          <div className="bg-emerald-950/25 border border-emerald-900/40 p-4 rounded space-y-2">
            <h4 className="flex items-center gap-1.5 text-xs font-black text-emerald-400 uppercase tracking-wider font-mono">
              <CheckCircle2 className="w-4 h-4" />
              Ingestion Completed Successfully!
            </h4>
            <div className="grid grid-cols-3 gap-3 text-center text-xs font-mono pt-2">
              <div className="bg-black/30 p-2 border border-zinc-800 rounded">
                <span className="text-zinc-550 block text-[9px] uppercase">PROCESSED</span>
                <strong className="text-neutral-200">{importResult.processed} Rows</strong>
              </div>
              <div className="bg-black/30 p-2 border border-zinc-800 rounded">
                <span className="text-zinc-550 block text-[9px] uppercase">CREATED/SYNCED</span>
                <strong className="text-emerald-400">{importResult.success}</strong>
              </div>
              <div className="bg-black/30 p-2 border border-zinc-800 rounded">
                <span className="text-zinc-550 block text-[9px] uppercase">SKIPPED</span>
                <strong className="text-amber-500">{importResult.skipped}</strong>
              </div>
            </div>

            {importResult.errors && importResult.errors.length > 0 && (
              <div className="bg-red-950/15 p-2 rounded max-h-[140px] overflow-y-auto text-[10px] text-red-300 font-mono space-y-1">
                <p className="font-bold underline text-red-400">Processing advisories:</p>
                {importResult.errors.map((errStr, idx) => (
                  <p key={idx}>⚡ {errStr}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MAPPING TABLE COLUMN SELECTORS */}
        {csvHeaders.length > 0 && (
          <div className="space-y-4 pt-1.5 border-t border-dashed border-zinc-800">
            <div className="space-y-1">
              <h4 className="text-xs font-black font-mono text-zinc-300 uppercase tracking-wider">
                🔬 Map Headers to Database Attributes:
              </h4>
              <p className="text-[10px] text-zinc-500 italic">
                We scanned your spreadsheet. Match each database attribute below to correct column index coordinates:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-black/40 border border-zinc-850 p-3 rounded font-mono text-xs">
              {Object.keys(importMappings).map((fieldKey) => {
                const labelMap: Record<string, string> = {
                  plateNumber: "Plate Number (*)",
                  customerName: "Customer Name (*)",
                  phoneNumber: "Phone Number",
                  vehicleModel: "Vehicle Model",
                  engineCapacity: "Engine Capacity",
                  transmissionType: "Transmission",
                  vehicleYear: "Vehicle Year",
                  vinNumber: "Chassis / VIN",
                  mileage: "Odometer / Mileage"
                };

                return (
                  <div key={fieldKey} className="space-y-1.5 bg-zinc-900 border border-zinc-805 p-2.5 rounded">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide block truncate">
                      {labelMap[fieldKey]}
                    </label>
                    <select
                      value={importMappings[fieldKey] || ""}
                      onChange={(e) => setImportMappings(prev => ({ ...prev, [fieldKey]: e.target.value }))}
                      className="w-full bg-black border border-zinc-800 text-[11px] text-neutral-300 p-1.5 rounded focus:outline-none focus:border-amber-500 truncate"
                    >
                      <option value="">-- Ignored --</option>
                      {csvHeaders.map((headerText, index) => (
                        <option key={index} value={String(index)}>
                          Col {index + 1}: {headerText || "(Blank)"}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>

            {/* Ingestion Preview Table */}
            <div className="space-y-1.5">
              <h5 className="text-[10px] font-mono font-bold text-zinc-550 uppercase">PREVIEWING FIRST 3 SPREADSHEET ROWS:</h5>
              <div className="overflow-x-auto border border-zinc-850 rounded bg-zinc-950 text-sans text-[11px]">
                <table className="w-full text-left font-mono">
                  <thead>
                    <tr className="bg-zinc-900 border-b border-zinc-800 font-bold text-zinc-450 uppercase text-[9px]">
                      <th className="p-2 border-r border-zinc-850">Row #</th>
                      {csvHeaders.map((headerText, idx) => (
                        <th key={idx} className="p-2 border-r border-zinc-850 truncate max-w-[120px]" title={headerText}>
                          Col {idx + 1}: {headerText}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRecords.slice(0, 3).map((recordCols, rIdx) => (
                      <tr key={rIdx} className="border-b border-zinc-90 w-full text-zinc-400">
                        <td className="p-2 border-r border-zinc-850 font-black text-neutral-500">{rIdx + 1}</td>
                        {csvHeaders.map((_, hIdx) => (
                          <td key={hIdx} className="p-2 border-r border-zinc-850 truncate max-w-[120px]">
                            {recordCols[hIdx] || <span className="text-zinc-700 italic">None</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              onClick={handleImportSubmit}
              disabled={bulkImporting}
              className={`w-full bg-amber-500 hover:bg-amber-600 font-black font-mono text-zinc-900 uppercase tracking-widest text-xs py-3 rounded cursor-pointer transition ${
                bulkImporting ? "opacity-40 cursor-not-allowed pointer-events-none" : ""
              }`}
            >
              {bulkImporting ? "SYNCING ACTIVE DATABASES..." : `START BULK IMPORT (${csvRecords.length} CUSTOMERS)`}
            </button>
          </div>
        )}
      </section>

      {/* DISASTER RECOVERY & BACKUP section */}
      <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-6">
        <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2">
          <ShieldCheck className="w-5 h-5 text-emerald-500 animate-pulse" />
          <h3 className="text-xs font-mono font-bold tracking-widest text-zinc-300 uppercase">
            Disaster Recovery & One-Tap System Backup
          </h3>
        </div>

        <p className="text-[11.5px] font-sans text-zinc-400 leading-relaxed">
          Ensure total business continuity and security. Perform one-tap offline full backups of your live customer databases, or archive the complete codebase of your application. Drag and upload any downloaded backup backup artifact below to restore the system instantly to its original state.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card A: DB Backup & Restore */}
          <div className="bg-zinc-950/40 border border-zinc-850 rounded p-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-500/10 rounded border border-amber-500/20">
                  <Database className="w-4 h-4 text-amber-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-mono text-zinc-200 uppercase tracking-wide">
                    Customer Database Registry
                  </h4>
                  <span className="text-[9px] text-zinc-500 font-mono uppercase block">Includes Plates, Staff, Jobsheets & Visit History Logs</span>
                </div>
              </div>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Download all table entries as a portable JSON file. Easily restore this back to clear previous records and repopulate everything instantly.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-zinc-900 space-y-3">
              <button
                type="button"
                onClick={() => { window.location.href = "/api/backup/database"; }}
                className="w-full bg-zinc-900 hover:bg-zinc-850 text-neutral-200 border border-zinc-800 hover:text-white px-3 py-2.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Database backup (.json)
              </button>

              <div className="relative">
                <input
                  id="db-backup-file-picker"
                  type="file"
                  accept=".json"
                  disabled={dbRestoring}
                  onChange={handleDbRestoreFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={dbRestoring}
                  onClick={() => document.getElementById("db-backup-file-picker")?.click()}
                  className={`w-full bg-emerald-950/20 hover:bg-emerald-950/40 text-emerald-400 hover:text-emerald-300 border border-emerald-900/40 px-3 py-2.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${dbRestoring ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {dbRestoring ? "RESTORING DATABASE..." : "Upload & Restore Database (.json)"}
                </button>
              </div>

              {dbRestoreStatus && (
                <p className="text-[11px] text-emerald-400 font-mono bg-emerald-950/20 p-2.5 rounded border border-emerald-900/40 text-center">
                  ⏳ {dbRestoreStatus}
                </p>
              )}

              {dbRestoreError && (
                <p className="text-[11px] text-red-400 font-mono bg-red-950/20 p-2.5 rounded border border-red-900/40 text-center">
                  ⚠️ Error: {dbRestoreError}
                </p>
              )}
            </div>
          </div>

          {/* Card B: Codebase Backup & Restore */}
          <div className="bg-zinc-950/40 border border-zinc-850 rounded p-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 rounded border border-blue-500/20">
                  <Code className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-mono text-zinc-200 uppercase tracking-wide">
                    Full Codebase & Manifest
                  </h4>
                  <span className="text-[9px] text-zinc-500 font-mono uppercase block">Includes Screens, Server, styles, config & index documents</span>
                </div>
              </div>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Gather all code files into a single backup. Restoring this will replace and compile all files and reboot the system instantly.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-zinc-900 space-y-3">
              <button
                type="button"
                onClick={() => { window.location.href = "/api/backup/codebase"; }}
                className="w-full bg-zinc-900 hover:bg-zinc-850 text-neutral-200 border border-zinc-800 hover:text-white px-3 py-2.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Codebase Backup (.json)
              </button>

              <div className="relative">
                <input
                  id="code-backup-file-picker"
                  type="file"
                  accept=".json"
                  disabled={codeRestoring}
                  onChange={handleCodeRestoreFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={codeRestoring}
                  onClick={() => document.getElementById("code-backup-file-picker")?.click()}
                  className={`w-full bg-blue-950/20 hover:bg-blue-950/40 text-blue-400 hover:text-blue-300 border border-blue-900/40 px-3 py-2.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${codeRestoring ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {codeRestoring ? "RESTORING CODE ARCHIVES..." : "Upload & Overwrite Codebase (.json)"}
                </button>
              </div>

              {codeRestoreStatus && (
                <p className="text-[11px] text-blue-400 font-mono bg-blue-950/20 p-2.5 rounded border border-blue-900/40 text-center">
                  ⏳ {codeRestoreStatus}
                </p>
              )}

              {codeRestoreError && (
                <p className="text-[11px] text-red-400 font-mono bg-red-950/20 p-2.5 rounded border border-red-900/40 text-center">
                  ⚠️ Error: {codeRestoreError}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
