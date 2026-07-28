import React, { useState, useEffect } from "react";
import { 
  Jobsheet, Vehicle, PartsLabourItem, JobsheetStatus, 
  PaymentStatus, StaffMember 
} from "../types.ts";
import { formatPlateNumber, formatMileageToDisplay, formatPhoneNumber } from "../utils/format.ts";
import DentPhotoUploader from "./DentPhotoUploader.tsx";
import ScannerPhotoUploader from "./ScannerPhotoUploader.tsx";
import VehicleHistory from "./VehicleHistory.tsx";
import { VideoThumbnailPreview, generateVideoThumbnail } from "./VideoThumbnailPreview.tsx";
import { HDVideoRecorderModal } from "./HDVideoRecorderModal.tsx";
import { 
  Car, User, Phone, CheckCircle2, ChevronLeft, ChevronRight, Save, ChevronDown, 
  Plus, Trash2, AlertTriangle, HelpCircle, DollarSign, 
  Calendar, Wrench, ShieldAlert, FileText, CheckSquare, Camera, Loader2, Video, Play,
  MessageSquare, ExternalLink, BellRing, BatteryCharging, Thermometer, 
  Droplet, AlertCircle, Disc, Zap, LifeBuoy, Gauge, Clock, X, RotateCcw, Edit2
} from "lucide-react";

interface WarningIndicator {
  id: string;
  name: string;
  color: "red" | "amber" | "yellow";
  label: string;
  description: string;
}

export const WARNING_INDICATORS: WarningIndicator[] = [
  { id: "cel", name: "Check Engine", color: "amber", label: "CEL", description: "Engine issue or sensor fault" },
  { id: "abs", name: "ABS Warning", color: "amber", label: "ABS", description: "Anti-lock brake system fault" },
  { id: "brake", name: "Brake Light/Fitted", color: "red", label: "BRAKE", description: "Low brake fluid or handbrake on" },
  { id: "tpms", name: "TPMS Warning", color: "amber", label: "TPMS", description: "Low tire pressure detected" },
  { id: "battery", name: "Battery Indicator", color: "red", label: "BATT", description: "Alternator or charging system fault" },
  { id: "srs", name: "Airbag SRS", color: "red", label: "SRS", description: "Supplemental restraint system fault" },
  { id: "oil", name: "Oil Pressure low", color: "red", label: "OIL", description: "Critical low oil pressure risk" },
  { id: "temp", name: "Coolant Temp", color: "red", label: "TEMP", description: "Engine overheating warning" },
  { id: "traction", name: "Traction Control", color: "amber", label: "ESC / TC", description: "Slipping/traction system fault" },
  { id: "steering", name: "Power Steering", color: "amber", label: "EPS", description: "Electric power steering fault" },
];

export function renderAutomotiveIcon(id: string, isActive: boolean) {
  const activeClass = isActive ? "text-current" : "text-zinc-700";

  switch (id) {
    case "cel":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" id="icon-cel">
          {/* Top horizontal cap/plate */}
          <path d="M 41 27 H 59" />
          {/* Top neck connecting plate to body */}
          <path d="M 50 27 V 34" />
          {/* Main Engine body and right side loop shape representing the engine block */}
          <path d="M 50 34 H 38 C 34 34, 34 38, 34 41 V 48 H 28 V 68 H 36 L 44 76 H 64 V 68 H 68 C 73 68, 77 64, 77 58 C 77 52, 73 48, 68 48 V 40 H 63 V 34 H 50 Z" />
          {/* Left accessories (valve lever structure) */}
          <path d="M 23 62 V 48" />
          <path d="M 23 48 H 19 L 19 40" />
          <path d="M 23 48 H 28" />
        </svg>
      );
    case "abs":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-abs">
          <circle cx="50" cy="50" r="28" />
          <path d="M 18 50 C 18 32, 32 18, 50 18" strokeDasharray="4 4" />
          <path d="M 50 82 C 68 82, 82 68, 82 50" strokeDasharray="4 4" />
          <text x="50" y="58" fontSize="23" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" fill="currentColor" stroke="none" letterSpacing="-1">ABS</text>
        </svg>
      );
    case "brake":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-brake">
          <circle cx="50" cy="50" r="28" />
          <path d="M 15 50 A 35 35 0 0 1 18 32" strokeWidth="4" />
          <path d="M 82 32 A 35 35 0 0 1 85 50" strokeWidth="4" />
          <path d="M 15 50 A 35 35 0 0 0 18 68" strokeWidth="4" />
          <path d="M 82 68 A 35 35 0 0 0 85 50" strokeWidth="4" />
          <path d="M 50 33 V 53" strokeWidth="7" />
          <circle cx="50" cy="65" r="3.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "tpms":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-tpms">
          {/* Tire profile with standard treads */}
          <path d="M 25 65 C 20 60, 16 50, 16 38 C 16 20, 31.5 8, 50 8 C 68.5 8, 84 20, 84 38 C 84 50, 80 60, 75 65" />
          <path d="M 25 65 L 30 73 H 70 L 75 65" />
          <path d="M 30 73 H 70" />
          {/* Treads */}
          <path d="M 33 80 H 38 M 47 80 H 53 M 62 80 H 67" strokeWidth="4" />
          {/* Dynamic exclamation mark center */}
          <path d="M 50 24 V 44" strokeWidth="7" />
          <circle cx="50" cy="53" r="3.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "battery":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-battery">
          <rect x="18" y="28" width="64" height="46" rx="5" />
          <path d="M 30 28 V 20 H 42 V 28 M 58 28 V 20 H 70 V 28" />
          <path d="M 28 45 H 38 M 60 45 H 70 M 65 40 V 50" strokeWidth="6" />
        </svg>
      );
    case "srs":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-srs">
          {/* Deployed solid airbag balloon on the left */}
          <circle cx="36" cy="29" r="20" fill="currentColor" stroke="none" />
          {/* Driver Head */}
          <circle cx="70" cy="25" r="9" fill="currentColor" stroke="none" />
          {/* Torso/Body */}
          <path d="M 70 35 C 64 35, 56 42, 52 53 L 64 70 C 69 66, 75 51, 75 41 Z" fill="currentColor" stroke="none" />
          {/* Arm / back-brace connector */}
          <line x1="77" y1="38" x2="94" y2="26" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
          {/* Diagonal seatbelt separator strap */}
          <line x1="48" y1="55" x2="72" y2="89" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
          {/* Seat thigh and lower leg structure */}
          <path d="M 11 88 L 26 56 L 41 72" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case "oil":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-oil">
          {/* Main oil can container & spout */}
          <path d="M 25 52 V 75 H 53 L 78 51 L 81 44 L 52 57 L 47 52 H 25 Z" />
          {/* Handle loop on the left */}
          <path d="M 25 52.5 L 14 46 L 10 58 L 25 69" />
          {/* Filler cap top detail */}
          <path d="M 36 52 V 45 H 30 V 39 H 42 V 45 H 36" />
          {/* Driplet drop at the spout tip */}
          <path d="M 80 61 C 80 61, 75.5 67.5, 75.5 71.5 A 4.5 4.5 0 0 0 84.5 71.5 C 84.5 67.5, 80 61, 80 61 Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "temp":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-temp">
          <path d="M 58 20 V 58 A 12 12 0 1 1 42 58 V 20 A 8 8 0 1 1 58 20 Z" />
          {/* Thermometer mercury line */}
          <path d="M 50 30 V 58" strokeWidth="6" />
          <circle cx="50" cy="65" r="6" fill="currentColor" stroke="none" />
          {/* Temperature level dashes */}
          <path d="M 58 26 H 64 M 58 36 H 64 M 58 46 H 64" strokeWidth="4" />
          {/* Fluid waves below */}
          <path d="M 25 82 Q 37.5 76, 50 82 T 75 82 M 20 74 Q 35 68, 50 74 T 80 74" strokeWidth="4" />
        </svg>
      );
    case "traction":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" id="icon-traction">
          {/* Upper cabin / windshield area */}
          <path d="M 37 24 L 42 13 H 58 L 63 24" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Main grill/bumper line */}
          <line x1="29" y1="24" x2="71" y2="24" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          {/* Side body of the car with tire foot outlines */}
          <path d="M 33 24 V 51 M 67 24 V 51" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          <path d="M 39.5 54 H 36.5 A 3 3 0 0 1 33.5 51 M 60.5 54 H 63.5 A 3 3 0 0 0 66.5 51" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Grille line, headlight notch cutouts and bumpers inside */}
          <line x1="33.5" y1="31" x2="66.5" y2="31" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="33.5" y1="38" x2="42.5" y2="38" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="66.5" y1="38" x2="57.5" y2="38" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="33.5" y1="44" x2="66.5" y2="44" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />

          {/* Double S-shaped slippage tracks underneath */}
          <path d="M 35 58 C 45 58, 47 67, 34 73 C 21 79, 31 89, 41 89" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M 61 58 C 71 58, 73 67, 60 73 C 47 79, 57 89, 67 89" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "steering":
      return (
        <svg viewBox="0 0 100 100" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" id="icon-steering">
          {/* Power steering EPS outer rim */}
          <circle cx="43" cy="50" r="32" strokeWidth="5.5" />
          {/* Active central column hub */}
          <circle cx="43" cy="50" r="8" fill="currentColor" stroke="none" />
          {/* Steering spokes */}
          <path d="M 43 58 V 82 M 35 50 H 11 M 51 50 H 75" strokeWidth="5.5" />
          {/* Warning exclamation on the far right of the emblem */}
          <path d="M 87 35 V 53" strokeWidth="6" strokeLinecap="round" />
          <circle cx="87" cy="65" r="3.5" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return <HelpCircle className={`w-6 h-6 ${activeClass}`} />;
  }
}

interface JobsheetScreenProps {
  currentStaff: StaffMember;
  jobsheetId?: number; // If set, we are editing an existing jobsheet
  initialPlate?: string; // If set, we pre-fill the plate for a new jobsheet
  initialStep?: 1 | 2;
  onBack: () => void;
  onSaveSuccess: () => void;
}

export default function JobsheetScreen({
  currentStaff,
  jobsheetId,
  initialPlate,
  initialStep = 1,
  onBack,
  onSaveSuccess,
}: JobsheetScreenProps) {
  // 1. Core Visit Information States
  const [plateNumber, setPlateNumber] = useState(initialPlate ? formatPlateNumber(initialPlate) : "");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [mechanicName, setMechanicName] = useState(currentStaff.name || "");
  const [primaryMechanic, setPrimaryMechanic] = useState(currentStaff.name || "");
  const [secondaryMechanic, setSecondaryMechanic] = useState("");
  const [isJointJob, setIsJointJob] = useState(false);

  useEffect(() => {
    const finalName = isJointJob && secondaryMechanic
      ? `${primaryMechanic} & ${secondaryMechanic}`
      : primaryMechanic;
    setMechanicName(finalName);
  }, [primaryMechanic, secondaryMechanic, isJointJob]);
  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [engineCapacity, setEngineCapacity] = useState("");
  const [transmission, setTransmission] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [vinNumber, setVinNumber] = useState("");
  const [mileage, setMileage] = useState<string>("");

  // Odometer Scanner States & Refs
  const odoCameraInputRef = React.useRef<HTMLInputElement>(null);
  const [isOdometerScanning, setIsOdometerScanning] = useState(false);
  const [odometerScanError, setOdometerScanError] = useState<string | null>(null);

  // Explanation Camera Scanner States & Refs
  const explanationCameraInputRef = React.useRef<HTMLInputElement>(null);
  const [activeExplanationIdx, setActiveExplanationIdx] = useState<number | null>(null);
  const [scanningExplanationIdx, setScanningExplanationIdx] = useState<number | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Explanation Video Recorder States & Refs
  const explanationVideoInputRef = React.useRef<HTMLInputElement>(null);
  const [activeVideoIdx, setActiveVideoIdx] = useState<number | null>(null);
  const [isUploadingVideoIdx, setIsUploadingVideoIdx] = useState<number | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [hdVideoRecorderOpen, setHdVideoRecorderOpen] = useState(false);

  const triggerExplanationCamera = (index: number) => {
    setActiveExplanationIdx(index);
    explanationCameraInputRef.current?.click();
  };

  const triggerExplanationVideo = (index: number) => {
    setActiveVideoIdx(index);
    setHdVideoRecorderOpen(true);
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || activeVideoIdx === null) return;
    const targetIdx = activeVideoIdx;

    setIsUploadingVideoIdx(targetIdx);
    const tempObjectUrl = URL.createObjectURL(file);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const videoDataUrl = reader.result as string;
      try {
        const thumbnail = await generateVideoThumbnail(tempObjectUrl);
        const parsed = parseComplaint(complaints[targetIdx] || "");
        const existing = parsed.explanation ? parsed.explanation.trim() : "";
        handleComplaintChange(targetIdx, existing, "explanation", undefined, videoDataUrl, thumbnail);
      } catch (err) {
        console.error("Video thumbnail generation error:", err);
        const parsed = parseComplaint(complaints[targetIdx] || "");
        const existing = parsed.explanation ? parsed.explanation.trim() : "";
        handleComplaintChange(targetIdx, existing, "explanation", undefined, videoDataUrl, "");
      } finally {
        try {
          URL.revokeObjectURL(tempObjectUrl);
        } catch (e) {}
        setIsUploadingVideoIdx(null);
        if (e.target) e.target.value = "";
      }
    };
    reader.onerror = () => {
      console.error("Failed to read video file.");
      try {
        URL.revokeObjectURL(tempObjectUrl);
      } catch (e) {}
      setIsUploadingVideoIdx(null);
      if (e.target) e.target.value = "";
    };
    reader.readAsDataURL(file);
  };

  const handleExplanationFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || activeExplanationIdx === null) return;
    const targetIdx = activeExplanationIdx;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Data = reader.result as string;
      try {
        setScanningExplanationIdx(targetIdx);
        // Compress photo to optimize storage payload size
        const compressedPhoto = await compressOdometerImage(base64Data, 800, 800);

        const res = await fetch("/api/note/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64Data }),
        });
        const data = await res.json();
        if (data && data.text) {
          const parsed = parseComplaint(complaints[targetIdx] || "");
          const existing = parsed.explanation ? parsed.explanation.trim() : "";
          const newExplanation = existing ? `${existing} | ${data.text}` : data.text;
          handleComplaintChange(targetIdx, newExplanation, "explanation", compressedPhoto);
        } else {
          const parsed = parseComplaint(complaints[targetIdx] || "");
          const existing = parsed.explanation ? parsed.explanation.trim() : "";
          handleComplaintChange(targetIdx, existing, "explanation", compressedPhoto);
        }
      } catch (err) {
        console.error("Explanation camera scan failed:", err);
        const parsed = parseComplaint(complaints[targetIdx] || "");
        const existing = parsed.explanation ? parsed.explanation.trim() : "";
        handleComplaintChange(targetIdx, existing, "explanation", base64Data);
      } finally {
        setScanningExplanationIdx(null);
        if (e.target) e.target.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const compressOdometerImage = (base64Str: string, maxWidth = 640, maxHeight = 640): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Maintain aspect ratio
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(base64Str); // fallback if context not available
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // compress to JPEG with 0.5 quality for lightning-fast uploads and perfect readability
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.5);
        resolve(compressedBase64);
      };
      img.onerror = () => {
        resolve(base64Str); // fallback to original if image fails to load
      };
    });
  };

  const handleOdometerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Data = reader.result as string;
      try {
        setIsOdometerScanning(true);
        setOdometerScanError(null);
        // Compress image first to reduce payload size to < 150KB
        const compressedData = await compressOdometerImage(base64Data);
        triggerOdometerScan(compressedData);
      } catch (err) {
        console.error("Compression failed:", err);
        triggerOdometerScan(base64Data); // fallback to original
      }
    };
    reader.onerror = () => {
      setOdometerScanError("Failed to read image file.");
    };
    reader.readAsDataURL(file);
  };

  const triggerOdometerScan = async (base64Image: string) => {
    setIsOdometerScanning(true);
    setOdometerScanError(null);
    try {
      const response = await fetch("/api/odometer/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image: base64Image }),
      });

      if (!response.ok) {
        let errMsg = "Server returned an error status.";
        try {
          const errData = await response.json();
          if (errData && errData.error) {
            errMsg = errData.error;
          }
        } catch (_) {}
        throw new Error(errMsg);
      }

      const data = await response.json();
      if (data && data.odometer !== null && data.odometer !== undefined) {
        const num = parseInt(data.odometer, 10);
        if (!isNaN(num)) {
          const formatted = num.toLocaleString("en-US").replace(/,/g, ", ");
          setMileage(`${formatted} KM`);
        } else {
          setOdometerScanError("AI could not read a clear odometer number. Ensure the display digits are fully visible and readable.");
        }
      } else {
        setOdometerScanError("Odometer reading not recognized. Ensure the image focuses directly on the vehicle's odometer dashboard.");
      }
    } catch (err: any) {
      console.error("Odometer scanning error:", err);
      setOdometerScanError(err.message || "Scanner communication failed. Please try again or type the odometer manually.");
    } finally {
      setIsOdometerScanning(false);
    }
  };
  const [vehicleCondition, setVehicleCondition] = useState("");
  const [dentPhotoUrl, setDentPhotoUrl] = useState<string | null>(null);
  const [scannerPhotoUrl, setScannerPhotoUrl] = useState<string | null>(null);
  const [checkEngineLight, setCheckEngineLight] = useState<"YES" | "NO">("NO");
  const [clusterIndicators, setClusterIndicators] = useState<string[]>([]);
  const [showClusterWarnings, setShowClusterWarnings] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [status, setStatus] = useState<JobsheetStatus>("Pending");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("UNPAID");

  // Arrays of lines
  const [complaints, setComplaints] = useState<string[]>([""]);
  const [diagnoseResults, setDiagnoseResults] = useState<string[]>([""]);
  const [partsLabour, setPartsLabour] = useState<PartsLabourItem[]>([
    { description: "", quantity: 1, unitPrice: 0, labourPrice: 0, isOriginal: false, hasWarranty: false, total: 0 }
  ]);
  const [recommendedServices, setRecommendedServices] = useState<string[]>([""]);
  const [warrantyModalIdx, setWarrantyModalIdx] = useState<number | null>(null);

  // Option 1: WhatsApp Car Care Maintenance Reminder State
  const [waEnabled, setWaEnabled] = useState(false);
  const [waServiceType, setWaServiceType] = useState("Engine Oil Change");
  const [waDueDate, setWaDueDate] = useState(() => {
    const future6m = new Date();
    future6m.setMonth(future6m.getMonth() + 6);
    return future6m.toISOString().split("T")[0];
  });
  const [waMessageTemplate, setWaMessageTemplate] = useState("");
  const [waSent, setWaSent] = useState(false);
  const [autoConfiguredReminder, setAutoConfiguredReminder] = useState(false);

  // Synchronize or update message template on dependencies
  useEffect(() => {
    if (!waEnabled) return;
    const cleanCustomer = customerName.trim() || "(Customer Name)";
    const cleanPlate = plateNumber.trim().toUpperCase() || "(Plate Number)";
    const cleanService = waServiceType.trim() || "Engine Oil Change";
    
    // Format date in a friendly readable format
    let dateStr = waDueDate;
    if (waDueDate) {
      try {
        const d = new Date(waDueDate);
        if (!isNaN(d.getTime())) {
          dateStr = d.toLocaleDateString("en-MY", { year: 'numeric', month: 'long', day: 'numeric' });
        }
      } catch (e) {}
    }
    if (!dateStr) dateStr = "(Due Date)";

    const defaultMsg = `Hello *${cleanCustomer}*! \uD83D\uDEE0\uFE0F\n\nThis is *Pro 7 Autoworks* with a friendly care reminder. We completed your service for vehicle *${cleanPlate}* on our system.\n\nYour next periodic *${cleanService}* is recommended around *${dateStr}* (6-month interval).\n\nWould you like us to secure a slot for you? Reply to let us know, or book here! \uD83D\uDE97\uD83D\uDCC5`;
    
    // Only auto-update if message was empty or looks like the standard welcome template
    if (!waMessageTemplate || waMessageTemplate.startsWith("Hello") || waMessageTemplate.includes("Pro 7 Autoworks")) {
      setWaMessageTemplate(defaultMsg);
    }
  }, [customerName, plateNumber, waServiceType, waDueDate, waEnabled]);

  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [existingVehicleFound, setExistingVehicleFound] = useState(false);
  const [isEditingVehicleInfo, setIsEditingVehicleInfo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!jobsheetId);

  // Suggestions states
  const [plateSuggestions, setPlateSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const fetchSuggestions = async (val: string) => {
    const cleanVal = val.trim();
    if (!cleanVal || jobsheetId) return; // Skip if empty or editing existing record
    try {
      const res = await fetch(`/api/vehicles-suggestions?q=${encodeURIComponent(cleanVal)}`);
      if (res.ok) {
        const data = await res.json();
        setPlateSuggestions(data);
      }
    } catch (err) {
      console.error("Error fetching suggestions:", err);
    }
  };

  const handlePlateNumberChange = (val: string) => {
    const formatted = formatPlateNumber(val);
    setPlateNumber(formatted);
    fetchSuggestions(val);
    setExistingVehicleFound(false);
    setIsEditingVehicleInfo(false);
  };

  const handleSelectSuggestion = (vehicle: Vehicle) => {
    setPlateNumber(formatPlateNumber(vehicle.plateNumber));
    setCustomerName(vehicle.customerName);
    setPhoneNumber(formatPhoneNumber(vehicle.phoneNumber));
    setVehicleModel(vehicle.vehicleModel);
    setEngineCapacity(vehicle.engineCapacity);
    setTransmission(vehicle.transmissionType);
    setVehicleYear(vehicle.vehicleYear);
    setVinNumber(vehicle.vinNumber);
    setExistingVehicleFound(true);
    setIsEditingVehicleInfo(false);
    setErrorStatus(null);
    setPlateSuggestions([]);
    setShowSuggestions(false);
  };

  // Customer profile suggestion states
  const [customerSuggestions, setCustomerSuggestions] = useState<any[]>([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);

  const fetchCustomerSuggestions = async (val: string) => {
    const cleanVal = val.trim();
    if (!cleanVal || jobsheetId) return;
    try {
      const res = await fetch(`/api/customers-suggestions?q=${encodeURIComponent(cleanVal)}`);
      if (res.ok) {
        const data = await res.json();
        // Deduplicate customer suggestions based on name and phone key to avoid repeating
        const uniques: any[] = [];
        const seen = new Set<string>();
        for (const item of data) {
          const key = `${item.customerName.toLowerCase().trim()}|${item.phoneNumber.toLowerCase().trim()}`;
          if (!seen.has(key)) {
            seen.add(key);
            uniques.push(item);
          }
        }
        setCustomerSuggestions(uniques);
      }
    } catch (err) {
      console.error("Error fetching customer suggestions:", err);
    }
  };

  const handleSelectCustomerSuggestion = (customer: any) => {
    setCustomerName(customer.customerName);
    setPhoneNumber(formatPhoneNumber(customer.phoneNumber));
    setCustomerSuggestions([]);
    setShowCustomerSuggestions(false);
  };

  // Vehicle model autocomplete suggestion states
  const [modelSuggestions, setModelSuggestions] = useState<string[]>([]);
  const [showModelSuggestions, setShowModelSuggestions] = useState(false);

  const fetchModelSuggestions = async (val: string) => {
    try {
      const res = await fetch(`/api/vehicle-models-suggestions?q=${encodeURIComponent(val)}`);
      if (res.ok) {
        const data = await res.json();
        setModelSuggestions(data);
      }
    } catch (err) {
      console.error("Failed to fetch model suggestions:", err);
    }
  };

  const handleModelInputChange = (val: string) => {
    const uppercaseVal = val.toUpperCase();
    setVehicleModel(uppercaseVal);
    fetchModelSuggestions(uppercaseVal);
  };

  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [showActiveValidation, setShowActiveValidation] = useState(false);
  const [currentStep, setCurrentStep] = useState<1 | 2>(initialStep);

  useEffect(() => {
    setCurrentStep(initialStep);
  }, [initialStep]);

  // Scroll to parts section if starting directly on step 2 (Parts) after loading completes, otherwise scroll to top
  useEffect(() => {
    if (loading) return;

    if (currentStep === 2 && initialStep === 2) {
      let attempts = 0;
      const scrollToParts = () => {
        const partsEl = document.getElementById("parts-section");
        if (partsEl) {
          const rect = partsEl.getBoundingClientRect();
          const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
          const targetY = rect.top + scrollTop - 90;
          
          window.scrollTo({
            top: Math.max(0, targetY),
            behavior: "smooth"
          });
          partsEl.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (attempts < 10) {
          attempts++;
          setTimeout(scrollToParts, 100);
        }
      };

      const timer = setTimeout(scrollToParts, 150);
      return () => clearTimeout(timer);
    } else {
      window.scrollTo(0, 0);
    }
  }, [loading, currentStep, initialStep]);

  const handleNextStep = () => {
    setShowActiveValidation(true);
    const missingFields: string[] = [];
    if (!plateNumber.trim()) missingFields.push("Plate Number");
    if (!customerName.trim()) missingFields.push("Customer Name");
    if (!phoneNumber.trim()) missingFields.push("Phone Number");
    if (!vehicleModel.trim()) missingFields.push("Vehicle Model");
    if (!engineCapacity.trim()) missingFields.push("CC Capacity (Engine)");
    if (!transmission.trim()) missingFields.push("Transmission Type");
    if (!vehicleYear.trim()) missingFields.push("Vehicle Year");
    if (!mileage.trim()) missingFields.push("Current Odometer");
    if (!dueDate.trim()) missingFields.push("Due Date");
    if (!dueTime.trim()) missingFields.push("Target Pick-Up Time");

    if (missingFields.length > 0) {
      setErrorStatus(null);
      const fieldOrder = [
        { condition: !plateNumber.trim(), id: "jobsheet-plate-input" },
        { condition: !customerName.trim(), id: "jobsheet-customer-input" },
        { condition: !phoneNumber.trim(), id: "phone-input-box" },
        { condition: !vehicleModel.trim(), id: "vehicle-model-input" },
        { condition: !engineCapacity.trim(), id: "jobsheet-capacity-select" },
        { condition: !transmission.trim(), id: "jobsheet-transmission-buttons" },
        { condition: !vehicleYear.trim(), id: "jobsheet-year-input" },
        { condition: !mileage.trim(), id: "mileage-input-box" },
        { condition: !dueDate.trim(), id: "jobsheet-duedate-input" },
        { condition: !dueTime.trim(), id: "jobsheet-duetime-input" }
      ];

      const firstInvalid = fieldOrder.find(item => item.condition);
      if (firstInvalid) {
        const element = document.getElementById(firstInvalid.id);
        if (element) {
          let targetToScroll: HTMLElement = element;
          let ancestor = element.parentElement;
          for (let i = 0; i < 3 && ancestor; i++) {
            if (ancestor.querySelector("label")) {
              targetToScroll = ancestor as HTMLElement;
              break;
            }
            ancestor = ancestor.parentElement;
          }
          targetToScroll.scrollIntoView({ behavior: "smooth", block: "center" });
          if (typeof element.focus === "function") {
            element.focus({ preventScroll: true });
          }
        }
      } else {
        const rootDiv = document.getElementById("jobsheet-screen-root");
        if (rootDiv) {
          rootDiv.scrollIntoView({ behavior: "smooth" });
        }
      }
      return;
    }

    setErrorStatus(null);
    setShowActiveValidation(false);
    setCurrentStep(2);
    const rootDiv = document.getElementById("jobsheet-screen-root");
    if (rootDiv) {
      rootDiv.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handlePrevStep = () => {
    setErrorStatus(null);
    setCurrentStep(1);
    const rootDiv = document.getElementById("jobsheet-screen-root");
    if (rootDiv) {
      rootDiv.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Push notifications triggers for administrators
  const [selectTemplate, setSelectTemplate] = useState("ready_pickup");
  const [customNotifyText, setCustomNotifyText] = useState("");
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);
  const [notifySending, setNotifySending] = useState(false);

  const handleSendCustomerNotification = async () => {
    if (!plateNumber.trim()) return;
    setNotifySending(true);
    setNotifyStatus(null);

    let messageBody = "";
    let messageTitle = "PRO 7 AUTOWORKS Update 🚗";
    
    if (selectTemplate === "ready_pickup") {
      messageBody = `Hi ${customerName || "Customer"}, your vehicle (${vehicleModel || "Vehicle"}) is ready for collection! All tests completed successfully. 🎉`;
    } else if (selectTemplate === "waiting_parts") {
      messageBody = `Hi ${customerName || "Customer"}, some parts required for vehicle ${plateNumber} are currently waiting delivery. We will issue updates. 📦`;
    } else if (selectTemplate === "diagnostic") {
      messageBody = `Diagnostic Complete ⚙️: Inspections completed for plate ${plateNumber}. View repair recommendations in our system.`;
    } else {
      messageBody = customNotifyText.trim() || `Workshop status update for Plate: ${plateNumber}. Please reach out.`;
    }

    try {
      const res = await fetch("/api/notifications/send-customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plateNumber: plateNumber.trim().toUpperCase(),
          title: messageTitle,
          body: messageBody
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Broadcast error.");
      setNotifyStatus("ALERT SENT: Customer notified successfully! ✔️");
      setTimeout(() => setNotifyStatus(null), 8500);
    } catch (err: any) {
      setNotifyStatus(`ERROR: ${err.message || "Failed to trigger push."}`);
    } finally {
      setNotifySending(false);
    }
  };

  // Load staff list for mechanic assignment dropdown
  useEffect(() => {
    fetch("/api/staff")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load staff list");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setStaffList(data);
        } else {
          setStaffList([]);
        }
      })
      .catch((e) => {
        console.error("Failed to load staff list:", e);
        setStaffList([]);
      });
  }, []);

  // Fetch jobsheet details if editing
  useEffect(() => {
    if (!jobsheetId) return;
    setLoading(true);
    fetch(`/api/jobsheets/${jobsheetId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Jobsheet not found.");
        return res.json();
      })
      .then((data: Jobsheet) => {
        setPlateNumber(data.plateNumber);
        setDate(data.date);
        
        const rawMechName = data.mechanicName || "";
        if (rawMechName.includes(" & ")) {
          const parts = rawMechName.split(" & ");
          setPrimaryMechanic(parts[0] || "");
          setSecondaryMechanic(parts[1] || "");
          setIsJointJob(true);
        } else {
          setPrimaryMechanic(rawMechName);
          setSecondaryMechanic("");
          setIsJointJob(false);
        }
        setMechanicName(data.mechanicName);
        setCustomerName(data.customerName);
        setPhoneNumber(formatPhoneNumber(data.phoneNumber));
        setVehicleModel(data.vehicleModel);
        setEngineCapacity(data.engineCapacity);
        setTransmission(data.transmission);
        setVehicleYear(data.vehicleYear);
        setVinNumber(data.vinNumber);
        setMileage(formatMileageToDisplay(data.mileage));
        setVehicleCondition(data.vehicleCondition || "");
        setDentPhotoUrl(data.dentPhotoUrl);
        setScannerPhotoUrl(data.scannerPhotoUrl || null);
        setCheckEngineLight(data.checkEngineLight);
        const initialCluster = data.clusterIndicators || [];
        if (data.checkEngineLight === "YES" && !initialCluster.includes("cel")) {
          initialCluster.push("cel");
        }
        setClusterIndicators(initialCluster);
        if (initialCluster.length > 0) {
          setShowClusterWarnings(true);
        }
        setDueDate(data.dueDate || "");
        setDueTime(data.dueTime || "");
        setStatus(data.status);
        setPaymentStatus(data.paymentStatus);

        setComplaints(data.complaints.length > 0 ? data.complaints : [""]);
        setDiagnoseResults(data.diagnoseResults.length > 0 ? data.diagnoseResults : [""]);
        setPartsLabour(data.partsLabour.length > 0 ? data.partsLabour : [{ description: "", quantity: 1, unitPrice: 0, total: 0 }]);
        setRecommendedServices(data.recommendedServices.length > 0 ? data.recommendedServices : [""]);
        
        // Option 1: Load WhatsApp Reminder State
        if (data.whatsappReminder) {
          setWaEnabled(data.whatsappReminder.enabled);
          setWaServiceType(data.whatsappReminder.serviceType || "Engine Oil Change");
          setWaDueDate(data.whatsappReminder.dueDate || "");
          setWaMessageTemplate(data.whatsappReminder.messageTemplate || "");
          setWaSent(data.whatsappReminder.sent || false);
        } else {
          setWaEnabled(false);
          setWaServiceType("Engine Oil Change");
          const future6m = new Date();
          future6m.setMonth(future6m.getMonth() + 6);
          setWaDueDate(future6m.toISOString().split("T")[0]);
          setWaMessageTemplate("");
          setWaSent(false);
        }

        setExistingVehicleFound(true);
        setLoading(false);
      })
      .catch((err) => {
        setErrorStatus(err.message || "Failed to load jobsheet metadata.");
        setLoading(false);
      });
  }, [jobsheetId]);

  // Attempt to auto-populate customer details on plate number exit/completion
  const handlePlateBlur = async () => {
    if (!plateNumber.trim() || jobsheetId) return; // Skip if empty or editing existing record
    const formattedPlate = plateNumber.trim().toUpperCase();

    fetch(`/api/vehicles/${encodeURIComponent(formattedPlate)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not registered yet");
        return res.json();
      })
      .then((vehicle: Vehicle) => {
        setCustomerName(vehicle.customerName);
        setPhoneNumber(formatPhoneNumber(vehicle.phoneNumber));
        setVehicleModel(vehicle.vehicleModel);
        setEngineCapacity(vehicle.engineCapacity);
        setTransmission(vehicle.transmissionType);
        setVehicleYear(vehicle.vehicleYear);
        setVinNumber(vehicle.vinNumber);
        if (vehicle.mileage) {
          setMileage(formatMileageToDisplay(vehicle.mileage));
        }
        setExistingVehicleFound(true);
        setIsEditingVehicleInfo(false);
        setErrorStatus(null);
      })
      .catch(() => {
        // Safe to clear form inputs if they were occupied, preparing for new vehicle creation
        setExistingVehicleFound(false);
      });
  };

  // Pre-load on load if plate exists initially
  useEffect(() => {
    if (initialPlate && !jobsheetId) {
      handlePlateBlur();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPlate]);

  // Calculations for Parts & Labour section
  const calculateRowTotal = (qty: number, price: number, labour: number = 0) => {
    return parseFloat((qty * (price + labour)).toFixed(2));
  };

  const handleRowChange = (index: number, field: keyof PartsLabourItem, val: any) => {
    const updatedRows = [...partsLabour];
    const row = { ...updatedRows[index] };

    if (field === "quantity") {
      row.quantity = parseInt(val as string) || 0;
    } else if (field === "unitPrice") {
      row.unitPrice = parseFloat(val as string) || 0;
    } else if (field === "labourPrice") {
      row.labourPrice = parseFloat(val as string) || 0;
    } else if (field === "isOriginal") {
      row.isOriginal = !!val;
    } else if (field === "hasWarranty") {
      row.hasWarranty = !!val;
      if (row.hasWarranty) {
        setWarrantyModalIdx(index);
      } else {
        row.warrantyPeriod = undefined;
      }
    } else if (typeof val === "string") {
      row[field] = val.toUpperCase() as any;
    } else {
      row[field] = val;
    }

    row.total = calculateRowTotal(row.quantity, row.unitPrice, row.labourPrice || 0);
    updatedRows[index] = row;
    setPartsLabour(updatedRows);

    // Auto-detect engine oil / EO keywords only when description is modified
    if (field === "description") {
      const text = (val as string).toLowerCase().trim();
      const isOilRelated = 
        text.includes("engine oil") || 
        text.includes("minyak enjin") || 
        text.includes("minyak hitam") || 
        text.includes("fully synthetic") || 
        text.includes("semi synthetic") || 
        /\b(eo)\b/.test(text);

      if (isOilRelated && !waEnabled) {
        setWaEnabled(true);
        setWaServiceType("Engine Oil Change (6 Months)");
        const d = new Date();
        d.setMonth(d.getMonth() + 6);
        setWaDueDate(d.toISOString().split("T")[0]);
        setAutoConfiguredReminder(true);
      }
    }
  };

  const addPartsRow = () => {
    if (partsLabour.length < 20) {
      setPartsLabour([...partsLabour, { description: "", quantity: 1, unitPrice: 0, labourPrice: 0, isOriginal: false, hasWarranty: false, total: 0 }]);
    }
  };

  const removePartsRow = (index: number) => {
    if (partsLabour.length > 1) {
      setPartsLabour(partsLabour.filter((_, idx) => idx !== index));
    } else {
      setPartsLabour([{ description: "", quantity: 1, unitPrice: 0, labourPrice: 0, isOriginal: false, hasWarranty: false, total: 0 }]);
    }
  };

  const selectWarrantyPeriod = (period: string) => {
    if (warrantyModalIdx !== null) {
      const updatedRows = [...partsLabour];
      const row = { ...updatedRows[warrantyModalIdx], hasWarranty: true, warrantyPeriod: period };
      updatedRows[warrantyModalIdx] = row;
      setPartsLabour(updatedRows);
      setWarrantyModalIdx(null);
    }
  };

  const cancelWarrantySelection = () => {
    if (warrantyModalIdx !== null) {
      const updatedRows = [...partsLabour];
      const row = { ...updatedRows[warrantyModalIdx] };
      if (!row.warrantyPeriod) {
        row.hasWarranty = false;
      }
      updatedRows[warrantyModalIdx] = row;
      setPartsLabour(updatedRows);
      setWarrantyModalIdx(null);
    }
  };

  // Grand Total calculation
  const grandTotal = parseFloat(
    partsLabour.reduce((sum, item) => sum + (item.total || 0), 0).toFixed(2)
  );

  // Dynamic Array Helper functions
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

  const handleComplaintChange = (
    index: number,
    text: string,
    field: "complaint" | "explanation",
    photoUrl?: string | null,
    videoUrl?: string | null,
    videoThumbnail?: string | null
  ) => {
    const updated = [...complaints];
    const parsed = parseComplaint(updated[index]);
    parsed[field] = text.toUpperCase();
    if (photoUrl !== undefined) {
      if (photoUrl === null) {
        delete parsed.photoUrl;
      } else {
        parsed.photoUrl = photoUrl;
      }
    }
    if (videoUrl !== undefined) {
      if (videoUrl === null) {
        delete parsed.videoUrl;
        delete parsed.videoThumbnail;
      } else {
        parsed.videoUrl = videoUrl;
      }
    }
    if (videoThumbnail !== undefined) {
      if (videoThumbnail === null) {
        delete parsed.videoThumbnail;
      } else {
        parsed.videoThumbnail = videoThumbnail;
      }
    }
    
    // If complaint, explanation, photoUrl, and videoUrl are empty, clear line
    if (!parsed.complaint.trim() && !parsed.explanation.trim() && !parsed.photoUrl && !parsed.videoUrl) {
      updated[index] = "";
    } else {
      updated[index] = JSON.stringify(parsed);
    }
    setComplaints(updated);
  };

  const handleArrayStringChange = (index: number, text: string, type: "complaints" | "diagnose" | "recs") => {
    const uppercaseText = text.toUpperCase();
    if (type === "complaints") {
      const updated = [...complaints];
      updated[index] = uppercaseText;
      setComplaints(updated);
    } else if (type === "diagnose") {
      const updated = [...diagnoseResults];
      updated[index] = uppercaseText;
      setDiagnoseResults(updated);
    } else {
      const updated = [...recommendedServices];
      updated[index] = uppercaseText;
      setRecommendedServices(updated);
    }
  };

  const addArrayRow = (type: "complaints" | "diagnose" | "recs", maxLimit: number) => {
    if (type === "complaints" && complaints.length < maxLimit) {
      setComplaints([...complaints, ""]);
    } else if (type === "diagnose" && diagnoseResults.length < maxLimit) {
      setDiagnoseResults([...diagnoseResults, ""]);
    } else if (type === "recs" && recommendedServices.length < maxLimit) {
      setRecommendedServices([...recommendedServices, ""]);
    }
  };

  const removeArrayRow = (index: number, type: "complaints" | "diagnose" | "recs") => {
    if (type === "complaints") {
      setComplaints(complaints.length > 1 ? complaints.filter((_, idx) => idx !== index) : [""]);
    } else if (type === "diagnose") {
      setDiagnoseResults(diagnoseResults.length > 1 ? diagnoseResults.filter((_, idx) => idx !== index) : [""]);
    } else {
      setRecommendedServices(recommendedServices.length > 1 ? recommendedServices.filter((_, idx) => idx !== index) : [""]);
    }
  };

  // Save workflow
  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowActiveValidation(true);

    const missingFields: string[] = [];
    if (!plateNumber.trim()) missingFields.push("Plate Number");
    if (!customerName.trim()) missingFields.push("Customer Name");
    if (!phoneNumber.trim()) missingFields.push("Phone Number");
    if (!vehicleModel.trim()) missingFields.push("Vehicle Model");
    if (!engineCapacity.trim()) missingFields.push("CC Capacity (Engine)");
    if (!transmission.trim()) missingFields.push("Transmission Type");
    if (!vehicleYear.trim()) missingFields.push("Vehicle Year");
    if (!mileage.trim()) missingFields.push("Current Odometer (Mileage)");
    if (!dueDate.trim()) missingFields.push("Due Date");
    if (!dueTime.trim()) missingFields.push("Target Pick-Up Time");

    if (missingFields.length > 0) {
      setErrorStatus(
        `🚫 INCOMPLETE CUSTOMER & VEHICLE DETAILS! Mechanics must fill in Name, Phone, Car Model, CC, Transmission, Year, Mileage, Due Date, and Target Pick-Up Time before submitting. Missing: ${missingFields.join(", ")}.`
      );
      setCurrentStep(1);
      setTimeout(() => {
        const fieldOrder = [
          { condition: !plateNumber.trim(), id: "jobsheet-plate-input" },
          { condition: !customerName.trim(), id: "jobsheet-customer-input" },
          { condition: !phoneNumber.trim(), id: "phone-input-box" },
          { condition: !vehicleModel.trim(), id: "vehicle-model-input" },
          { condition: !engineCapacity.trim(), id: "jobsheet-capacity-select" },
          { condition: !transmission.trim(), id: "jobsheet-transmission-buttons" },
          { condition: !vehicleYear.trim(), id: "jobsheet-year-input" },
          { condition: !mileage.trim(), id: "mileage-input-box" },
          { condition: !dueDate.trim(), id: "jobsheet-duedate-input" },
          { condition: !dueTime.trim(), id: "jobsheet-duetime-input" }
        ];

        const firstInvalid = fieldOrder.find(item => item.condition);
        if (firstInvalid) {
          const element = document.getElementById(firstInvalid.id);
          if (element) {
            let targetToScroll: HTMLElement = element;
            let ancestor = element.parentElement;
            for (let i = 0; i < 3 && ancestor; i++) {
              if (ancestor.querySelector("label")) {
                targetToScroll = ancestor as HTMLElement;
                break;
              }
              ancestor = ancestor.parentElement;
            }
            targetToScroll.scrollIntoView({ behavior: "smooth", block: "center" });
            if (typeof element.focus === "function") {
              element.focus({ preventScroll: true });
            }
          }
        } else {
          const rootDiv = document.getElementById("jobsheet-screen-root");
          if (rootDiv) {
            rootDiv.scrollIntoView({ behavior: "smooth" });
          }
        }
      }, 100);
      return;
    }

    setSaving(true);
    setErrorStatus(null);

    // Filter out entries that are entirely empty strings to keep clean database JSON
    const cleanComplaints = complaints
      .map(c => {
        const trimmed = c.trim();
        if (!trimmed) return "";
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed === "object" && "complaint" in parsed) {
            if (!parsed.complaint.trim() && !parsed.explanation.trim()) {
              return "";
            }
          }
        } catch (e) {}
        return trimmed;
      })
      .filter(c => c !== "");
    const cleanDiagnostics = diagnoseResults.map(d => d.trim()).filter(d => d !== "");
    const cleanRecs = recommendedServices.map(r => r.trim()).filter(r => r !== "");
    const cleanParts = partsLabour.filter(p => p.description.trim() !== "");

    const payload: Partial<Jobsheet> = {
      plateNumber: plateNumber.trim().toUpperCase(),
      status,
      paymentStatus,
      date,
      mechanicName: mechanicName || currentStaff.name,
      customerName,
      phoneNumber,
      vehicleModel,
      engineCapacity,
      transmission,
      vehicleYear,
      vinNumber,
      mileage: parseInt(String(mileage).replace(/\D/g, ""), 10) || 0,
      vehicleCondition,
      dentPhotoUrl,
      scannerPhotoUrl,
      checkEngineLight,
      clusterIndicators,
      dueDate,
      dueTime,
      complaints: cleanComplaints,
      diagnoseResults: cleanDiagnostics,
      partsLabour: cleanParts,
      recommendedServices: cleanRecs,
      whatsappReminder: {
        enabled: waEnabled,
        serviceType: waServiceType,
        dueDate: waDueDate,
        messageTemplate: waMessageTemplate,
        sent: waSent,
      },
      totalAmount: grandTotal,
    };

    const url = jobsheetId ? `/api/jobsheets/${jobsheetId}` : "/api/jobsheets";
    const method = jobsheetId ? "PUT" : "POST";

    fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Save operation failed.");
        onSaveSuccess();
      })
      .catch((err) => {
        setErrorStatus(err.message || "Failed to commit jobsheet to server storage.");
        setSaving(false);
      });
  };

  // Option 1: WhatsApp Reminder Draft Link Generator
  const getWhatsAppLink = () => {
    let formattedPhone = phoneNumber.replace(/\s/g, "").replace(/-/g, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "60" + formattedPhone.substring(1);
    } else if (formattedPhone.startsWith("+")) {
      formattedPhone = formattedPhone.substring(1);
    } else if (formattedPhone.length > 0 && !formattedPhone.startsWith("60") && formattedPhone.length >= 9 && /^[0-9]+$/.test(formattedPhone)) {
      formattedPhone = "60" + formattedPhone;
    }
    const encodedText = encodeURIComponent(waMessageTemplate);
    return `https://wa.me/${formattedPhone}?text=${encodedText}`;
  };

  if (loading) {
    return (
      <div id="jobsheet-loading" className="flex flex-col items-center justify-center min-h-screen bg-black text-zinc-400">
        <div className="animate-spin text-amber-500 border border-t-transparent w-8 h-8 rounded-full mb-3" />
        <p className="text-xs uppercase tracking-widest font-mono">Assembling telemetry logs...</p>
      </div>
    );
  }

  return (
    <div id="jobsheet-screen-root" className="min-h-screen bg-black text-zinc-100 pb-20 font-sans">
      
      {/* Dynamic Header BAR */}
      <div className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-900 px-4 py-3.5 flex items-center justify-between shadow-xl">
        <button
          onClick={onBack}
          className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 py-2 px-4 rounded border border-zinc-800 transition-colors active:scale-95 flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 shrink-0 text-amber-500" />
          Back
        </button>
        
        <h2 className="text-xs font-mono font-black uppercase text-zinc-200 tracking-widest">
          {jobsheetId ? `Edit Jobsheet [ID: #${jobsheetId}]` : "Register Repair Jobsheet"}
        </h2>

        {currentStep === 1 ? (
          <button
            onClick={handleNextStep}
            className="bg-amber-500 hover:bg-amber-600 text-black font-mono font-black text-xs uppercase py-2 px-4 rounded active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            Next Step
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        ) : (
          <button
            onClick={handleSaveSubmit}
            disabled={saving}
            id="top-save-jobsheet-btn"
            className="bg-amber-500 hover:bg-amber-600 disabled:bg-zinc-800 text-black disabled:text-zinc-500 font-mono font-black text-xs uppercase py-2 px-4 rounded active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? (
              <div className="animate-spin border border-t-transparent w-3.5 h-3.5 rounded-full" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving" : "Commit"}
          </button>
        )}
      </div>

      <form onSubmit={handleSaveSubmit} className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 font-sans">
        
        {errorStatus && (
          <div className="bg-red-950/30 text-red-100 border border-red-800 p-4 rounded text-xs leading-relaxed flex gap-2 font-mono mb-6">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{errorStatus}</span>
          </div>
        )}

        {/* Modern Step Wizard Progress Indicator */}
        <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="space-y-1">
            <span className="text-[10px] font-mono font-black uppercase text-amber-500 tracking-widest block">
              Jobsheet Creation Wizard
            </span>
            <h1 className="text-sm font-sans font-extrabold text-white tracking-tight">
              {currentStep === 1 
                ? "Step 1 of 2: Arrival Profile & Inspections" 
                : "Step 2 of 2: Customer Complaints & Calculations"}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 max-w-md w-full">
            {/* Step 1 badge */}
            <button 
              type="button"
              onClick={() => {
                if (currentStep === 2) handlePrevStep();
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border font-mono text-[10px] font-bold uppercase transition-all tracking-wide cursor-pointer ${
                currentStep === 1 
                  ? "bg-amber-500 border-amber-400 text-black shadow-lg" 
                  : "bg-zinc-900/65 border-zinc-800 text-emerald-400 hover:border-zinc-700"
              }`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
                currentStep === 1 ? "bg-black text-amber-500" : "bg-emerald-500/20 text-emerald-400"
              }`}>
                1
              </span>
              <span>Inspection</span>
            </button>

            {/* Progress Line */}
            <div className={`w-8 h-0.5 rounded ${currentStep === 2 ? "bg-emerald-550" : "bg-zinc-800"}`} />

            {/* Step 2 badge */}
            <button 
              type="button"
              onClick={() => {
                if (currentStep === 1) handleNextStep();
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border font-mono text-[10px] font-bold uppercase transition-all tracking-wide cursor-pointer ${
                currentStep === 2 
                  ? "bg-amber-500 border-amber-400 text-black shadow-lg" 
                  : "bg-black/30 border-zinc-900 text-zinc-500 hover:border-zinc-805"
              }`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
                currentStep === 2 ? "bg-black text-amber-500" : "bg-zinc-900 text-zinc-500"
              }`}>
                2
              </span>
              <span>Worksheet</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* Column 1: Profile & Symptoms/Diagnostics */}
          <div className="space-y-6">

            {currentStep === 1 && (
              /* SECTION 1: VEHICLE ARRIVAL AND OWNER DETAILS */
              <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
          <h3 className="text-xs font-mono font-black uppercase tracking-widest text-zinc-350 border-b border-zinc-800 pb-2.5 mb-1 flex items-center gap-2">
            <Car className="w-4 h-4 text-amber-500" />
            Vehicle & Owner Profile
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="col-span-1 sm:col-span-2 relative">
              <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                Plate Number <span className="text-red-500">*</span>
              </label>
              {/* Unified Premium Card for Plate Number */}
              <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center gap-2 shadow-inner animate-fadeIn min-w-0 text-center">
                <span className="text-[9px] font-mono font-extrabold text-zinc-500 uppercase tracking-widest leading-none mb-1.5 whitespace-nowrap">
                  REGISTERED PLATE
                </span>

                <div className="flex items-center justify-center gap-2 w-full min-w-0">
                  {/* Left spacer to perfectly balance the Edit button on desktop so the plate is perfectly centered */}
                  {!jobsheetId && existingVehicleFound && (
                    <div className="w-8 sm:w-[72px] shrink-0" />
                  )}

                  <div className="flex-1 min-w-0 flex justify-center">
                    {existingVehicleFound && !isEditingVehicleInfo ? (
                      <span className="text-2xl sm:text-3xl font-mono font-black text-amber-400 uppercase tracking-widest leading-none select-all whitespace-nowrap truncate">
                        {plateNumber || "--"}
                      </span>
                    ) : (
                      <div className="relative w-full max-w-xs flex justify-center">
                        <input
                          id="jobsheet-plate-input"
                          type="text"
                          placeholder="e.g. WDF 1234"
                          value={plateNumber}
                          onChange={(e) => handlePlateNumberChange(e.target.value)}
                          onFocus={() => {
                            setShowSuggestions(true);
                            fetchSuggestions(plateNumber);
                          }}
                          onBlur={() => {
                            setTimeout(() => setShowSuggestions(false), 250);
                            handlePlateBlur();
                          }}
                          disabled={!!jobsheetId}
                          className={`w-full bg-transparent border-b border-zinc-850 focus:border-amber-500 text-center text-2xl sm:text-3xl font-mono font-black text-amber-400 uppercase tracking-widest leading-none focus:outline-none py-1 scroll-mt-24 placeholder-zinc-800 ${
                            showActiveValidation && !plateNumber.trim()
                              ? "border-red-500 text-red-500 focus:border-red-500"
                              : ""
                          }`}
                        />
                      </div>
                    )}
                  </div>

                  {/* Edit / Done Button Inline */}
                  {!jobsheetId && existingVehicleFound && (
                    <div className="shrink-0 flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingVehicleInfo(!isEditingVehicleInfo);
                        }}
                        className="flex items-center justify-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 text-[10px] font-mono font-black text-zinc-400 hover:text-white hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 rounded-lg transition duration-200 uppercase cursor-pointer"
                        title={isEditingVehicleInfo ? "Done" : "Edit"}
                      >
                        {isEditingVehicleInfo ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            <span className="hidden sm:inline">Done</span>
                          </>
                        ) : (
                          <>
                            <Edit2 className="w-3.5 h-3.5 text-amber-500" />
                            <span className="hidden sm:inline">Edit</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Autocomplete Suggestions Popup */}
              {showSuggestions && plateSuggestions.length > 0 && !jobsheetId && (
                <div className="absolute z-50 left-0 right-0 mt-1 bg-zinc-950 border border-zinc-500/25 rounded shadow-2xl max-h-56 overflow-y-auto font-mono text-zinc-200 text-xs divide-y divide-zinc-900">
                  {plateSuggestions.map((veh: Vehicle) => (
                    <button
                      key={veh.plateNumber}
                      type="button"
                      onMouseDown={(e) => {
                        // Prevent losing input focus before click registers
                        e.preventDefault();
                      }}
                      onClick={() => handleSelectSuggestion(veh)}
                      className="w-full text-left px-4 py-3 hover:bg-amber-500/10 hover:text-amber-400 flex justify-between items-center transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <span className="font-extrabold text-sm text-neutral-105 tracking-wider">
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

              {existingVehicleFound && !jobsheetId && (
                <span className="text-[10px] text-emerald-400 font-mono font-bold block mt-1.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Customer found!
                </span>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-black border border-zinc-800 rounded py-2.5 px-3 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>

            <div className="space-y-3 p-3 bg-zinc-950 border border-zinc-800 rounded">
              <label className="block text-[10px] font-mono font-black uppercase text-amber-500">🛠️ Service Crew Allocation</label>
              
              <div>
                <label className="block text-[9px] font-mono font-black uppercase text-zinc-400 mb-1">
                  Primary Mechanic <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={primaryMechanic}
                    onChange={(e) => setPrimaryMechanic(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded py-2 px-2.5 text-xs text-white focus:outline-none focus:border-amber-500 appearance-none font-mono cursor-pointer"
                  >
                    <option value="">-- Select Primary --</option>
                    {staffList.map((staff) => (
                      <option key={staff.username} value={staff.name}>
                        {staff.name}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-amber-500 text-[10px]">
                    ▼
                  </div>
                </div>
              </div>

              {/* Joint/co-assigned check */}
              <div className="flex items-center gap-2 pt-0.5 pb-0.5">
                <input
                  type="checkbox"
                  id="checkbox-joint-job"
                  checked={isJointJob}
                  onChange={(e) => {
                    setIsJointJob(e.target.checked);
                    if (!e.target.checked) setSecondaryMechanic("");
                  }}
                  className="w-3.5 h-3.5 accent-amber-500 bg-zinc-950 rounded border-zinc-800 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                <label htmlFor="checkbox-joint-job" className="text-[10px] font-mono font-bold text-zinc-350 select-none cursor-pointer hover:text-white transition">
                  👥 Joint Job (2 Mechanics)
                </label>
              </div>

              {isJointJob && (
                <div className="animate-fadeIn">
                  <label className="block text-[9px] font-mono font-black uppercase text-zinc-400 mb-1">
                    Secondary Mechanic (Shares 50/50 Sales) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={secondaryMechanic}
                      onChange={(e) => setSecondaryMechanic(e.target.value)}
                      className="w-full bg-black border border-zinc-850 rounded py-2 px-2.5 text-xs text-white focus:outline-none focus:border-amber-500 appearance-none font-mono cursor-pointer"
                    >
                      <option value="">-- Select Secondary --</option>
                      {staffList
                        .filter((staff) => staff.name !== primaryMechanic)
                        .map((staff) => (
                          <option key={staff.username} value={staff.name}>
                            {staff.name}
                          </option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-amber-500 text-[10px]">
                      ▼
                    </div>
                  </div>
                </div>
              )}
            </div>

            {existingVehicleFound && !isEditingVehicleInfo ? (
              <div className="col-span-1 sm:col-span-2 bg-zinc-950/40 border border-zinc-800/80 rounded-xl p-5 space-y-4 relative animate-fadeIn">
                <div className="flex justify-between items-center border-b border-zinc-850 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-mono font-black uppercase text-emerald-400 tracking-widest">
                      MATCHED VEHICLE LEDGER PROFILE
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditingVehicleInfo(true)}
                    className="px-3 py-1.5 text-[10px] font-mono font-black text-amber-500 hover:text-black border border-amber-500/30 hover:bg-amber-500 rounded transition duration-200 uppercase cursor-pointer"
                  >
                    Edit Profile
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs font-sans">
                  <div className="space-y-1">
                    <span className="block text-[9px] font-mono font-black uppercase text-zinc-500 tracking-wider">Customer Name</span>
                    <span className="text-zinc-100 uppercase tracking-wide font-bold text-sm block">
                      {customerName || "UNSPECIFIED"}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[9px] font-mono font-black uppercase text-zinc-500 tracking-wider">Phone Number</span>
                    <span className="text-zinc-100 font-mono text-sm block">
                      {phoneNumber || "UNSPECIFIED"}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[9px] font-mono font-black uppercase text-zinc-500 tracking-wider">Vehicle Model & Year</span>
                    <span className="text-zinc-100 uppercase font-bold text-sm block">
                      {vehicleModel || "-"} <span className="text-zinc-500">({vehicleYear || "-"})</span>
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[9px] font-mono font-black uppercase text-zinc-500 tracking-wider">CC Capacity / Transmission</span>
                    <span className="text-zinc-100 font-mono text-sm block">
                      {engineCapacity ? `${engineCapacity} CC` : "-"} &bull; <span className="uppercase">{transmission || "-"}</span>
                    </span>
                  </div>
                  <div className="space-y-1 col-span-1 sm:col-span-2 border-t border-zinc-850/50 pt-3">
                    <span className="block text-[9px] font-mono font-black uppercase text-zinc-500 tracking-wider">VIN / Chassis Number</span>
                    <span className="text-zinc-300 font-mono uppercase tracking-widest text-xs block">
                      {vinNumber || "NOT RECORDED"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="relative">
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                    Customer Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="jobsheet-customer-input"
                    type="text"
                    placeholder="e.g. TAN AH KOW"
                    value={customerName}
                    onChange={(e) => {
                      const cleanedValue = e.target.value.replace(/\d/g, "").toUpperCase();
                      setCustomerName(cleanedValue);
                      fetchCustomerSuggestions(cleanedValue);
                    }}
                    onFocus={() => {
                      setShowCustomerSuggestions(true);
                      fetchCustomerSuggestions(customerName);
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowCustomerSuggestions(false), 250);
                    }}
                    className={`w-full bg-black border rounded py-2.5 px-3 text-xs text-white placeholder-zinc-700 focus:outline-none uppercase scroll-mt-24 ${
                      showActiveValidation && !customerName.trim()
                        ? "border-red-500 bg-red-950/10 focus:border-red-500 text-red-100 placeholder-red-400/60"
                        : "border-zinc-800 focus:border-amber-500"
                    }`}
                  />
                  {/* Autocomplete suggestions by customer name */}
                  {showCustomerSuggestions && customerSuggestions.length > 0 && !jobsheetId && (
                    <div className="absolute z-50 left-0 right-0 mt-1 bg-zinc-950 border border-zinc-500/25 rounded shadow-2xl max-h-56 overflow-y-auto font-mono text-zinc-200 text-xs divide-y divide-zinc-900">
                      {customerSuggestions.map((item: any, idx: number) => (
                        <button
                          key={`cust-name-${idx}`}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelectCustomerSuggestion(item)}
                          className="w-full text-left px-3 py-2.5 hover:bg-amber-500/10 hover:text-amber-400 flex justify-between items-center transition-colors cursor-pointer"
                        >
                          <div className="flex flex-col">
                            <span className="font-extrabold text-xs text-neutral-100">
                              {item.customerName}
                            </span>
                            <span className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
                              📞 {item.phoneNumber}
                            </span>
                          </div>
                          <div className="text-right flex flex-col">
                            <span className="text-amber-500 text-[10px]">
                              🚗 {item.plateNumber}
                            </span>
                            <span className="text-[9px] text-zinc-500">
                              {item.vehicleModel}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="phone-input-box"
                    type="text"
                    placeholder="e.g. 016 207 4700"
                    value={phoneNumber}
                    onChange={(e) => {
                      const inputVal = e.target.value.replace(/[a-zA-Z]/g, '');
                      if (!inputVal) {
                        setPhoneNumber("");
                        fetchCustomerSuggestions("");
                        return;
                      }
                      const prevDigits = phoneNumber.replace(/\D/g, "");
                      let newDigits = inputVal.replace(/\D/g, "");
                      // If we deleted a character but the digit count is the same, delete the last digit to prevent getting stuck
                      if (prevDigits.length > 0 && newDigits.length === prevDigits.length && inputVal.length < phoneNumber.length) {
                        newDigits = newDigits.slice(0, -1);
                      }
                      
                      const formatted = formatPhoneNumber(newDigits);
                      setPhoneNumber(formatted);
                      fetchCustomerSuggestions(formatted);
                    }}
                    onFocus={() => {
                      setShowCustomerSuggestions(true);
                      fetchCustomerSuggestions(phoneNumber);
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowCustomerSuggestions(false), 250);
                    }}
                    className={`w-full bg-black border rounded py-2.5 px-3 text-xs text-white placeholder-zinc-700 focus:outline-none font-mono scroll-mt-24 ${
                      showActiveValidation && !phoneNumber.trim()
                        ? "border-red-500 bg-red-950/10 focus:border-red-500 text-red-100 placeholder-red-400/60"
                        : "border-zinc-800 focus:border-amber-500"
                    }`}
                  />
                  {/* Autocomplete suggestions by phone number */}
                  {showCustomerSuggestions && customerSuggestions.length > 0 && !jobsheetId && (
                    <div className="absolute z-50 left-0 right-0 mt-1 bg-zinc-950 border border-zinc-500/25 rounded shadow-2xl max-h-56 overflow-y-auto font-mono text-zinc-200 text-xs divide-y divide-zinc-900">
                      {customerSuggestions.map((item: any, idx: number) => (
                        <button
                          key={`cust-phone-${idx}`}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelectCustomerSuggestion(item)}
                          className="w-full text-left px-3 py-2.5 hover:bg-amber-500/10 hover:text-amber-400 flex justify-between items-center transition-colors cursor-pointer"
                        >
                          <div className="flex flex-col">
                            <span className="font-extrabold text-xs text-neutral-100">
                              {item.customerName}
                            </span>
                            <span className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
                              📞 {item.phoneNumber}
                            </span>
                          </div>
                          <div className="text-right flex flex-col">
                            <span className="text-amber-500 text-[10px]">
                              🚗 {item.plateNumber}
                            </span>
                            <span className="text-[9px] text-zinc-500">
                              {item.vehicleModel}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                    Vehicle Model <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="vehicle-model-input"
                    type="text"
                    placeholder="e.g. HONDA CIVIC CBU"
                    value={vehicleModel}
                    onChange={(e) => handleModelInputChange(e.target.value)}
                    onFocus={() => {
                      setShowModelSuggestions(true);
                      handleModelInputChange(vehicleModel);
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowModelSuggestions(false), 250);
                    }}
                    className={`w-full bg-black border rounded py-2.5 px-3 text-xs text-white placeholder-zinc-700 focus:outline-none uppercase scroll-mt-24 ${
                      showActiveValidation && !vehicleModel.trim()
                        ? "border-red-500 bg-red-950/10 focus:border-red-500 text-red-100 placeholder-red-400/60"
                        : "border-zinc-800 focus:border-amber-500"
                    }`}
                  />
                  {/* Autocomplete suggestions by model */}
                  {showModelSuggestions && modelSuggestions.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-1 bg-zinc-950 border border-zinc-500/25 rounded shadow-2xl max-h-56 overflow-y-auto font-mono text-zinc-200 text-xs divide-y divide-zinc-900">
                      {modelSuggestions.map((item: string, idx: number) => (
                        <button
                          key={`model-suggestion-${idx}`}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setVehicleModel(item);
                            setModelSuggestions([]);
                            setShowModelSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2.5 hover:bg-amber-500/10 hover:text-amber-400 flex justify-between items-center transition-colors cursor-pointer font-bold"
                        >
                          <span className="text-zinc-100">{item}</span>
                          <span className="text-[9px] text-zinc-500 uppercase tracking-tight">Select 🚗</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                    CC Capacity <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="jobsheet-capacity-select"
                      value={engineCapacity}
                      onChange={(e) => setEngineCapacity(e.target.value)}
                      className={`w-full bg-black border rounded py-2.5 pl-3 pr-8 text-xs text-white focus:outline-none font-mono appearance-none cursor-pointer scroll-mt-24 ${
                        showActiveValidation && !engineCapacity.trim()
                          ? "border-red-500 bg-red-950/10 focus:border-red-500 text-red-100"
                          : "border-zinc-800 focus:border-amber-500"
                      }`}
                    >
                      <option value="">-- Select CC Capacity --</option>
                      {["660", "850", "1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9", "2.0", "2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "3.0"].map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      {engineCapacity && !["660", "850", "1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9", "2.0", "2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "3.0"].includes(engineCapacity) && (
                        <option value={engineCapacity}>{engineCapacity}</option>
                      )}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-amber-500 text-[10px]">
                      ▼
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                    Transmission <span className="text-red-500">*</span>
                  </label>
                  <div
                    id="jobsheet-transmission-buttons"
                    className={`grid grid-cols-3 gap-1 bg-black border p-1 rounded font-bold scroll-mt-24 ${
                      showActiveValidation && !transmission.trim()
                      ? "border-red-500 bg-red-950/10"
                      : "border-zinc-805"
                  }`}>
                    {["Auto", "Manual", "CVT", "D-CVT", "DCT / DSG"].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setTransmission(type)}
                        className={`py-2 rounded text-[10px] sm:text-xs font-mono font-black uppercase transition-colors cursor-pointer text-center ${
                          type === "DCT / DSG" ? "col-span-2" : ""
                        } ${
                          transmission === type
                            ? "bg-amber-500 text-black"
                            : "text-zinc-500 hover:text-white bg-zinc-950/40"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                    Vehicle Year <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="jobsheet-year-input"
                    type="text"
                    placeholder="e.g. 2018"
                    value={vehicleYear}
                    onChange={(e) => setVehicleYear(e.target.value.replace(/\D/g, ""))}
                    className={`w-full bg-black border rounded py-2.5 px-3 text-xs text-white placeholder-zinc-700 focus:outline-none font-mono uppercase scroll-mt-24 ${
                      showActiveValidation && !vehicleYear.trim()
                        ? "border-red-500 bg-red-950/10 focus:border-red-500 text-red-100 placeholder-red-400/60"
                        : "border-zinc-800 focus:border-amber-500"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">VIN Number</label>
                  <input
                    type="text"
                    placeholder="Chassis / VIN Code"
                    value={vinNumber}
                    onChange={(e) => setVinNumber(e.target.value.toUpperCase())}
                    className="w-full bg-black border border-zinc-800 rounded py-2.5 px-3 text-xs font-mono text-zinc-100 uppercase placeholder-zinc-800 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1">
                Current Odometer <span className="text-red-500">*</span>
              </label>
              <div className="relative flex flex-col">
                <div className="relative flex items-center">
                  <input
                    id="mileage-input-box"
                    type="text"
                    placeholder={isOdometerScanning ? "Scanning odometer... please wait" : "e.g. 90, 877 KM"}
                    value={mileage}
                    disabled={isOdometerScanning}
                    onChange={(e) => {
                      const inputVal = e.target.value;
                      if (!inputVal) {
                        setMileage("");
                        return;
                      }
                      const prevDigits = mileage.replace(/\D/g, "");
                      let newDigits = inputVal.replace(/\D/g, "");
                      if (prevDigits.length > 0 && newDigits.length === prevDigits.length && inputVal.length < mileage.length) {
                        newDigits = newDigits.slice(0, -1);
                      }
                      if (!newDigits) {
                        setMileage("");
                      } else {
                        const num = parseInt(newDigits, 10);
                        const formatted = num.toLocaleString("en-US").replace(/,/g, ", ");
                        setMileage(`${formatted} KM`);
                      }
                    }}
                    className={`w-full bg-black border rounded py-2.5 pl-3 pr-10 text-xs font-mono text-zinc-100 placeholder-zinc-700 focus:outline-none scroll-mt-24 ${
                      isOdometerScanning ? "opacity-60 border-amber-500/50" : ""
                    } ${
                      showActiveValidation && !mileage.trim()
                        ? "border-red-500 bg-red-950/10 focus:border-red-500 placeholder-red-400/60"
                        : "border-zinc-800 focus:border-amber-500"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => odoCameraInputRef.current?.click()}
                    disabled={isOdometerScanning}
                    className="absolute right-2.5 text-zinc-400 hover:text-amber-500 p-1 rounded transition duration-200 cursor-pointer disabled:opacity-50"
                    title="Scan Odometer with Camera"
                  >
                    {isOdometerScanning ? (
                      <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {isOdometerScanning && (
                  <div className="text-[10px] text-amber-500 font-mono mt-1 flex items-center gap-1.5 animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></div>
                    <span>AI is reading odometer digits from photo... please wait</span>
                  </div>
                )}

                {odometerScanError && (
                  <div className="text-[10px] text-red-400 font-mono mt-1 bg-red-950/10 border border-red-900/20 rounded px-2 py-1 flex items-center justify-between">
                    <span>⚠️ {odometerScanError}</span>
                    <button 
                      type="button" 
                      onClick={() => setOdometerScanError(null)} 
                      className="text-[9px] uppercase font-bold text-zinc-400 hover:text-white ml-2"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[10px] font-mono font-black uppercase text-zinc-400">
                  Due Date <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      const yyyy = today.getFullYear();
                      const mm = String(today.getMonth() + 1).padStart(2, '0');
                      const dd = String(today.getDate()).padStart(2, '0');
                      setDueDate(`${yyyy}-${mm}-${dd}`);
                    }}
                    className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded border transition-colors ${
                      dueDate === (() => {
                        const today = new Date();
                        const yyyy = today.getFullYear();
                        const mm = String(today.getMonth() + 1).padStart(2, '0');
                        const dd = String(today.getDate()).padStart(2, '0');
                        return `${yyyy}-${mm}-${dd}`;
                      })()
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    TODAY
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      const yyyy = tomorrow.getFullYear();
                      const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
                      const dd = String(tomorrow.getDate()).padStart(2, '0');
                      setDueDate(`${yyyy}-${mm}-${dd}`);
                    }}
                    className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded border transition-colors ${
                      dueDate === (() => {
                        const tomorrow = new Date();
                        tomorrow.setDate(tomorrow.getDate() + 1);
                        const yyyy = tomorrow.getFullYear();
                        const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
                        const dd = String(tomorrow.getDate()).padStart(2, '0');
                        return `${yyyy}-${mm}-${dd}`;
                      })()
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    TOMORROW
                  </button>
                </div>
              </div>
              <input
                id="jobsheet-duedate-input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`w-full bg-black border rounded py-2.5 px-3 text-xs text-white focus:outline-none font-mono scroll-mt-24 ${
                  showActiveValidation && !dueDate.trim()
                    ? "border-red-500 bg-red-950/10 focus:border-red-500"
                    : "border-zinc-800 focus:border-amber-500"
                }`}
                style={{ colorScheme: "dark" }}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[10px] font-mono font-black uppercase text-zinc-400">
                  Customer Pick-Up Time <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-1 flex-wrap justify-end max-w-[80%]">
                  <button
                    type="button"
                    onClick={() => setDueTime("WAITING")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "WAITING" || dueTime === "WAITING IN WORKSHOP"
                        ? "bg-rose-600 text-white border-rose-600 animate-pulse"
                        : "bg-zinc-900 text-rose-400 border-zinc-800 hover:text-rose-300 hover:border-zinc-700"
                    }`}
                  >
                    ⏱️ WAITING
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("09:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "09:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    9AM
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("11:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "11:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    11AM
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("13:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "13:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    1PM
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("15:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "15:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    3PM
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("17:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "17:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    5PM
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("19:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "19:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    7PM
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueTime("21:00")}
                    className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded border transition-colors ${
                      dueTime === "21:00"
                        ? "bg-amber-500 text-black border-amber-500"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    9PM
                  </button>
                </div>
              </div>
              <input
                id="jobsheet-duetime-input"
                type={/^\d{2}:\d{2}$/.test(dueTime) || !dueTime ? "time" : "text"}
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className={`w-full bg-black border rounded py-2.5 px-3 text-xs text-white focus:outline-none font-mono scroll-mt-24 ${
                  showActiveValidation && !dueTime.trim()
                    ? "border-red-500 bg-red-950/10 focus:border-red-500"
                    : "border-zinc-800 focus:border-amber-500"
                }`}
                style={/^\d{2}:\d{2}$/.test(dueTime) || !dueTime ? { colorScheme: "dark" } : undefined}
              />
            </div>

            {/* INSTRUMENT CLUSTER WARNING METER LIGHT PANEL */}
            <div className="col-span-1 sm:col-span-2 border-t border-zinc-805/60 pt-4 mt-2">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[10px] font-mono font-black uppercase text-amber-500 tracking-wider">
                  ⚠️ INSTRUMENT CLUSTER WARNING INDICATORS (Dashboard Status Checked On Arrival)
                </label>
                <div className="text-[9px] font-mono font-black text-black bg-amber-500 px-2 py-0.5 rounded flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-black rounded-full animate-ping" />
                  {clusterIndicators.length} ACTIVE
                </div>
              </div>

              <div id="cluster-indicators-grid" className="grid grid-cols-3 sm:grid-cols-5 gap-2 bg-black border border-zinc-900 p-3 rounded-lg">
                {WARNING_INDICATORS.map((indicator) => {
                  const isActive = clusterIndicators.includes(indicator.id);
                  return (
                    <button
                      key={indicator.id}
                      type="button"
                      onClick={() => {
                        let updated = [...clusterIndicators];
                        if (isActive) {
                          updated = updated.filter(id => id !== indicator.id);
                        } else {
                          updated.push(indicator.id);
                        }
                        setClusterIndicators(updated);
                        
                        // Keep Check Engine Light synchronized with the main database checkEngineLight YES/NO field
                        if (indicator.id === "cel") {
                          setCheckEngineLight(!isActive ? "YES" : "NO");
                        }
                      }}
                      className={`relative flex flex-col items-center justify-center p-3 sm:p-4 rounded-lg border transition-all cursor-pointer text-center select-none ${
                        isActive
                          ? indicator.color === "red"
                            ? "bg-red-950/20 border-red-500 text-red-500 hover:bg-red-950/25 shadow-sm shadow-red-500/20"
                            : "bg-amber-950/20 border-amber-500 text-amber-500 hover:bg-amber-950/25 shadow-sm shadow-amber-500/20"
                          : "border-zinc-855 bg-zinc-950 text-zinc-500 hover:border-zinc-800 hover:text-zinc-305"
                      }`}
                    >
                      {/* Dashboard Warning Icon */}
                      <div className={`mb-2 transition-all duration-300 ${
                        isActive 
                          ? indicator.color === "red"
                            ? "scale-110 drop-shadow-[0_0_8px_rgba(239,68,68,0.7)] text-red-500"
                            : "scale-110 drop-shadow-[0_0_8px_rgba(245,158,11,0.7)] text-amber-500"
                          : "text-zinc-600 scale-100"
                      }`}>
                        {renderAutomotiveIcon(indicator.id, isActive)}
                      </div>

                      <div className="flex items-center gap-1.5 mb-1 justify-center">
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          isActive 
                            ? indicator.color === "red" ? "bg-red-500 animate-pulse" : "bg-amber-500 animate-pulse"
                            : "bg-zinc-800"
                        }`} />
                        <span className="text-[9px] font-mono uppercase font-black tracking-wider">
                          {indicator.label}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono leading-tight uppercase font-black block truncate w-full text-center">
                        {indicator.name}
                      </span>
                      <span className="text-[8.5px] font-mono leading-tight text-zinc-500 mt-1 uppercase block h-6 overflow-hidden text-center leading-[10px]">
                        {indicator.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {clusterIndicators.length > 0 && (
                <div className="mt-4 border-t border-zinc-900 pt-4 space-y-2 animate-in fade-in duration-300">
                  <div className="flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-amber-500" />
                    <span className="block text-[10px] font-mono font-black uppercase text-amber-500 tracking-wider">
                      Scanner Diagnostic Result Photo Verification
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-450 font-mono leading-relaxed">
                    Because warning lights were checking active on arrival, capture/upload diagnostic scan tool error readouts as visual proof to confirm the client complaints.
                  </p>
                  <ScannerPhotoUploader
                    value={scannerPhotoUrl}
                    onChange={setScannerPhotoUrl}
                  />
                </div>
              )}
            </div>


          </div>
        </section>
        )}

        {currentStep === 2 && (
          <>
            {/* SECTION 3: COMPLAINTS REGISTER (ALLOW UP TO 10) */}
            <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-3.5">
          <div className="flex justify-between items-center border-b border-zinc-900 pb-2.5">
            <h3 className="text-xs font-mono font-black uppercase tracking-widest text-zinc-350 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              Owner Complaints ({complaints.length}/10)
            </h3>
          </div>

          <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
            Record customer reported symptoms, sound, vibration, or performance issues upon sign-in.
          </p>

          <div className="space-y-3">
            {complaints.map((comp, idx) => {
              const parsed = parseComplaint(comp);
              return (
                <div key={idx} className="space-y-2 bg-black/40 p-3 rounded border border-zinc-850">
                  <div className="flex gap-2 items-center text-[10px] font-mono font-black uppercase tracking-widest text-zinc-500 mb-1">
                    <span>Complaint Row #{idx + 1}</span>
                    <div className="flex-1 h-px bg-zinc-850/60" />
                    <button
                      type="button"
                      onClick={() => removeArrayRow(idx, "complaints")}
                      className="text-zinc-500 hover:text-red-405 p-1 focus:outline-none cursor-pointer flex items-center gap-1.5 text-[9px] font-mono font-extrabold uppercase tracking-tight"
                      title="Remove complaint row"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> REMOVE
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[9px] font-mono font-bold uppercase text-zinc-400 mb-1">
                        Owner Complaint
                      </label>
                      <input
                        type="text"
                        placeholder="E.G. GEARBOX NOISE WHEN SHIFTING TO REVERSE"
                        value={parsed.complaint}
                        onChange={(e) => handleComplaintChange(idx, e.target.value, "complaint")}
                        className="w-full bg-black border border-zinc-800 rounded py-2 px-3 text-xs text-zinc-150 focus:outline-none focus:border-amber-500 font-mono placeholder-zinc-700 uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-mono font-bold uppercase text-zinc-400 mb-1">
                        Mechanic Explanation / Notes
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          placeholder="E.G. TEST DROVE / SUSPECTED WORN INTERMEDIATE GEAR BLOCK"
                          value={parsed.explanation}
                          onChange={(e) => handleComplaintChange(idx, e.target.value, "explanation")}
                          className="w-full bg-black border border-zinc-800 rounded py-2 pl-3 pr-16 text-xs text-zinc-150 focus:outline-none focus:border-amber-500 font-mono placeholder-zinc-700 uppercase"
                        />
                        <div className="absolute right-1.5 flex items-center gap-1 z-10">
                          <button
                            type="button"
                            onClick={() => triggerExplanationCamera(idx)}
                            disabled={scanningExplanationIdx === idx}
                            className="p-1 text-zinc-400 hover:text-amber-400 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors cursor-pointer flex items-center justify-center"
                            title="Capture photo or scan notes with camera"
                          >
                            {scanningExplanationIdx === idx ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                            ) : (
                              <Camera className="w-3.5 h-3.5 text-amber-500" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerExplanationVideo(idx)}
                            disabled={isUploadingVideoIdx === idx}
                            className="p-1 text-zinc-400 hover:text-sky-400 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors cursor-pointer flex items-center justify-center"
                            title="Record or attach video note"
                          >
                            {isUploadingVideoIdx === idx ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                            ) : (
                              <Video className="w-3.5 h-3.5 text-sky-400" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Photo Attachment Thumbnail Preview */}
                      {parsed.photoUrl && (
                        <div className="mt-2 flex items-center gap-2.5 bg-zinc-950 p-2 rounded border border-zinc-800 animate-in fade-in duration-200">
                          <img
                            src={parsed.photoUrl}
                            alt="Mechanic Note Attachment"
                            onClick={() => setPreviewImageUrl(parsed.photoUrl!)}
                            className="w-12 h-12 object-cover rounded border border-zinc-700 cursor-pointer hover:border-amber-500 transition-all hover:scale-105"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-mono font-bold text-amber-400 block truncate uppercase">
                              📷 PHOTO ATTACHMENT
                            </span>
                            <span className="text-[9px] font-mono text-zinc-500 block">
                              Click image to enlarge photo
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(parsed.photoUrl!)}
                            className="px-2 py-1 text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded cursor-pointer transition-colors"
                          >
                            VIEW
                          </button>
                          <button
                            type="button"
                            onClick={() => handleComplaintChange(idx, parsed.explanation, "explanation", null)}
                            className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded transition-colors cursor-pointer"
                            title="Remove attached photo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Video Attachment Thumbnail Preview */}
                      {parsed.videoUrl && (
                        <div className="mt-2 flex items-center gap-2.5 bg-zinc-950 p-2 rounded border border-zinc-800 animate-in fade-in duration-200">
                          <div 
                            onClick={() => setPreviewVideoUrl(parsed.videoUrl!)}
                            className="relative w-12 h-12 bg-zinc-900 rounded border border-zinc-700 overflow-hidden cursor-pointer hover:border-sky-400 transition-all hover:scale-105 flex items-center justify-center group"
                          >
                            <VideoThumbnailPreview
                              videoUrl={parsed.videoUrl}
                              videoThumbnail={parsed.videoThumbnail}
                              onThumbnailGenerated={(thumb) => {
                                handleComplaintChange(idx, parsed.explanation, "explanation", undefined, undefined, thumb);
                              }}
                            />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                              <Play className="w-4 h-4 text-sky-400 fill-sky-400" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-mono font-bold text-sky-400 block truncate uppercase flex items-center gap-1">
                              🎥 VIDEO RECORDING ATTACHED
                            </span>
                            <span className="text-[9px] font-mono text-zinc-500 block">
                              Click to play recorded video
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPreviewVideoUrl(parsed.videoUrl!)}
                            className="px-2 py-1 text-[9px] font-mono font-bold text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 rounded cursor-pointer transition-colors flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-sky-400" /> PLAY
                          </button>
                          <button
                            type="button"
                            onClick={() => handleComplaintChange(idx, parsed.explanation, "explanation", undefined, null)}
                            className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded transition-colors cursor-pointer"
                            title="Remove attached video"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => addArrayRow("complaints", 10)}
              className="w-full py-2.5 border border-dashed border-zinc-800 hover:border-[#F59E0B]/50 hover:bg-[#F59E0B]/5 text-[#F59E0B] hover:text-amber-400 text-xs font-mono font-black flex items-center justify-center gap-1.5 rounded focus:outline-none cursor-pointer transition-all duration-200"
            >
              <Plus className="w-4 h-4" /> ADD NEW COMPLAINT ROW ({complaints.length}/10)
            </button>
          </div>
        </section>

          </>
        )}

          </div> {/* End Column 1 */}

          {/* Column 2: Estimations, Recommendations, Payments, Actions and Logs */}
          <div className="space-y-6">

            {currentStep === 1 ? (
              /* SECTION 2: PHOTO Walkaround */
              <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl">
                <h3 className="text-xs font-mono font-black uppercase tracking-widest text-[#F59E0B] border-b border-zinc-800 pb-2.5 mb-4 flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  Dent / Scratches Walkaround Photos
                </h3>
                
                <DentPhotoUploader
                  value={dentPhotoUrl}
                  onChange={setDentPhotoUrl}
                  vehicleCondition={vehicleCondition}
                  onConditionChange={setVehicleCondition}
                />
              </section>
            ) : (
              <>
                {/* SECTION 5: ESTIMATES FOR PARTS AND LABOUR (ALLOW UP TO 20) */}
                <section id="parts-section" className="scroll-mt-24 bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-900 pb-2.5">
            <h3 className="text-xs font-mono font-black uppercase tracking-widest text-zinc-350 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#10B981]" />
              Parts Only ({partsLabour.length}/20)
            </h3>
          </div>

          <div className="space-y-3.5">
            {partsLabour.map((item, idx) => (
              <div key={idx} className="p-3.5 bg-black border border-zinc-850 rounded space-y-3.5 relative">
                
                {/* Row deletion button */}
                <button
                  type="button"
                  onClick={() => removePartsRow(idx)}
                  className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-red-400 p-1.5 focus:outline-none cursor-pointer"
                  title="Remove Part Line"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="text-zinc-500 text-[9px] uppercase font-mono font-bold tracking-wider">Line Item [{idx + 1}]</div>

                <div>
                  <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase mb-1">Description</label>
                  <input
                    type="text"
                    placeholder="E.G. WS ATF FLUID, DRIVE SHAFT SEAL..."
                    value={item.description}
                    onChange={(e) => handleRowChange(idx, "description", e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded py-1.5 px-2.5 text-xs text-zinc-100 placeholder-zinc-800 focus:outline-none focus:border-amber-500 uppercase font-mono"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase mb-0.5">Qty</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleRowChange(idx, "quantity", e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded py-1.5 px-2.5 text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase mb-0.5">Unit Price (MYR)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={item.unitPrice}
                      onChange={(e) => handleRowChange(idx, "unitPrice", e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded py-1.5 px-2.5 text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase mb-0.5">Labour Price (MYR)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={item.labourPrice || ""}
                      onChange={(e) => handleRowChange(idx, "labourPrice", e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded py-1.5 px-2.5 text-xs text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-1 items-center">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!!item.isOriginal}
                      onChange={(e) => handleRowChange(idx, "isOriginal", e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-zinc-800 text-amber-500 focus:ring-amber-500 bg-zinc-950"
                    />
                    <span className="text-[10px] font-mono uppercase font-bold text-zinc-400">Original Part</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!item.hasWarranty}
                        onChange={(e) => handleRowChange(idx, "hasWarranty", e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-zinc-800 text-amber-500 focus:ring-amber-500 bg-zinc-950"
                      />
                      <span className="text-[10px] font-mono uppercase font-bold text-zinc-400">Has Warranty</span>
                    </label>
                    {item.hasWarranty && item.warrantyPeriod && (
                      <button
                        type="button"
                        onClick={() => setWarrantyModalIdx(idx)}
                        className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded hover:bg-emerald-500/20 transition-colors animate-pulse"
                      >
                        ⏱️ {item.warrantyPeriod.toUpperCase()}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs font-mono border-t border-zinc-900 pt-2.5 text-zinc-500">
                  <span>Line Total:</span>
                  <span className="font-extrabold text-amber-500">
                    {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(item.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={addPartsRow}
              className="w-full py-2.5 border border-dashed border-zinc-800 hover:border-[#F59E0B]/50 hover:bg-[#F59E0B]/5 text-[#F59E0B] hover:text-amber-400 text-xs font-mono font-black flex items-center justify-center gap-1.5 rounded focus:outline-none cursor-pointer transition-all duration-200"
            >
              <Plus className="w-4 h-4" /> ADD NEW PARTS & LABOR ROW ({partsLabour.length}/20)
            </button>
          </div>

          {/* BILLING GRAND TOTAL BOX */}
          <div className="bg-black p-4 rounded border border-zinc-800 flex justify-between items-center">
            <div>
              <span className="text-[10px] uppercase font-mono font-bold text-zinc-400 block tracking-widest leading-3">Invoice Quote Total</span>
              <span className="text-[10px] text-zinc-650 font-mono">Includes parts and workshop labor hours</span>
            </div>
            <span className="text-xl font-black text-amber-500 font-mono">
              {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(grandTotal)}
            </span>
          </div>
        </section>

        {/* SECTION 6: FUTURE ADVISED RECOMMENDATIONS (ALLOW UP TO 5) */}
        <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-3.5">
          <div className="flex justify-between items-center border-b border-zinc-900 pb-2.5">
            <h3 className="text-xs font-mono font-black uppercase tracking-widest text-[#F59E0B] flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Advised Recommendations ({recommendedServices.length}/5)
            </h3>
          </div>

          <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
            Record maintenance observations key to vehicle health, but deferred for secondary attention.
          </p>

          <div className="space-y-2.5">
            {recommendedServices.map((rec, idx) => (
              <div key={idx} className="flex gap-2.5 items-center">
                <span className="text-[11px] font-mono text-zinc-650 w-5 text-right">{idx + 1}.</span>
                <input
                  type="text"
                  placeholder="E.G. ENGINE OIL SERVICE DUE IN 5,000 KM, SPARK PLUGS WEAR OUT"
                  value={rec}
                  onChange={(e) => handleArrayStringChange(idx, e.target.value, "recs")}
                  className="flex-1 bg-black border border-zinc-800 rounded py-2 px-3 text-xs text-zinc-150 focus:outline-none focus:border-amber-500 uppercase font-mono placeholder-zinc-700"
                />
                <button
                  type="button"
                  onClick={() => removeArrayRow(idx, "recs")}
                  className="text-zinc-600 hover:text-red-400 p-1.5 focus:outline-none cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => addArrayRow("recs", 5)}
              className="w-full py-2.5 border border-dashed border-zinc-800 hover:border-[#F59E0B]/50 hover:bg-[#F59E0B]/5 text-[#F59E0B] hover:text-amber-400 text-xs font-mono font-black flex items-center justify-center gap-1.5 rounded focus:outline-none cursor-pointer transition-all duration-200"
            >
              <Plus className="w-4 h-4" /> ADD NEW RECOMMENDATION ROW ({recommendedServices.length}/5)
            </button>
          </div>
        </section>

        {/* SECTION 6.5: WHATSAPP MAINTENANCE REMINDERS */}
        <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-950 pb-2.5">
            <h3 className="text-xs font-mono font-black uppercase tracking-widest text-[#25D366] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#25D366]" />
              WhatsApp Service Reminders
            </h3>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={waEnabled} 
                onChange={(e) => setWaEnabled(e.target.checked)}
                className="sr-only peer" 
              />
              <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#25D366] peer-checked:after:bg-black peer-checked:after:border-black"></div>
              <span className="ml-2 text-[10px] font-mono font-black uppercase tracking-wide text-zinc-400 peer-checked:text-[#25D366]">
                {waEnabled ? "ACTIVE" : "INACTIVE"}
              </span>
            </label>
          </div>

          <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
            Automate high-touch user retention. Set the targeted periodic maintenance, precompute their 6-month engine oil interval, and launch an action-oriented WhatsApp chat message.
          </p>

          {autoConfiguredReminder && (
            <div className="bg-[#25D366]/10 border border-[#25D366]/20 rounded p-3 flex items-start gap-2.5 animate-fadeIn">
              <span className="text-base text-[#25D366]">✨</span>
              <div className="space-y-0.5">
                <p className="text-[10px] font-mono font-black text-[#25D366] uppercase tracking-wide">
                  Auto-Configured Oil Change Reminder!
                </p>
                <p className="text-[9px] font-mono text-zinc-400">
                  Detected "Engine Oil" / "EO" / "Minyak Enjin" in parts bill. Pre-scheduled 6-month CRM invite automatically.
                </p>
              </div>
            </div>
          )}

          {waEnabled && (
            <div className="space-y-4 pt-1 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1.5">Scheduled Care Type</label>
                  <div className="relative">
                    <select
                      value={waServiceType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWaServiceType(val);
                        // Auto-calculate exact interval dates for premium user UX
                        const d = new Date();
                        if (val.includes("6 Months")) {
                          d.setMonth(d.getMonth() + 6);
                        } else if (val.includes("12 Months") || val.includes("Year")) {
                          d.setFullYear(d.getFullYear() + 1);
                        } else if (val.includes("3 Months")) {
                          d.setMonth(d.getMonth() + 3);
                        } else {
                          d.setMonth(d.getMonth() + 6); // default standard
                        }
                        setWaDueDate(d.toISOString().split("T")[0]);
                      }}
                      className="w-full bg-black border border-zinc-800 rounded py-2.5 px-3 text-xs text-white font-bold tracking-wide focus:outline-none focus:border-[#25D366] appearance-none shadow-md cursor-pointer font-mono"
                    >
                      <option value="Engine Oil Change (6 Months)">Engine Oil Change (6 Months)</option>
                      <option value="Major Service & Tune Up (12 Months)">Major Service & Tune Up (12 Months)</option>
                      <option value="Brake Pads & Safety Check (6 Months)">Brake Pads & Safety Check (6 Months)</option>
                      <option value="Spark Plugs & Coils Repl. (12 Months)">Spark Plugs Repl. (12 Months)</option>
                      <option value="Aircond Care & Refill (6 Months)">Aircond Filter & Gas (6 Months)</option>
                      <option value="Custom Maintenance Schedule">Custom Maintenance Schedule</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#25D366]">
                      ▼
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1.5">Targeted Care Date</label>
                  <input
                    type="date"
                    value={waDueDate}
                    onChange={(e) => setWaDueDate(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded py-2 px-3 text-xs text-zinc-150 focus:outline-none focus:border-[#25D366] font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-[10px] font-mono font-black uppercase text-zinc-400">
                    Drafted WhatsApp Message (Editable)
                  </label>
                  {waSent && (
                    <span className="text-[9px] font-mono bg-emerald-950/40 text-emerald-400 border border-emerald-900 px-1.5 py-0.5 rounded flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#25D366]" /> DRAFT FIRED
                    </span>
                  )}
                </div>
                <textarea
                  rows={5}
                  value={waMessageTemplate}
                  onChange={(e) => setWaMessageTemplate(e.target.value)}
                  placeholder="Prepopulated WhatsApp invite details..."
                  className="w-full bg-black border border-zinc-800 rounded p-3 text-xs text-zinc-150 focus:outline-none focus:border-[#25D366] font-mono leading-relaxed"
                />
              </div>

              {/* Launcher block */}
              <div className="pt-1.5">
                <a
                  href={getWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWaSent(true)}
                  className="w-full bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/30 hover:border-[#25D366]/50 text-white font-mono font-bold text-xs py-3 rounded flex items-center justify-center gap-2 transition duration-200 shadow-lg cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#25D366]" />
                  <span>LAUNCH WHATSAPP REMINDER DRAFT</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60 ml-0.5" />
                </a>
                <p className="text-[9px] text-zinc-550 font-mono text-center mt-2">
                  Launches WhatsApp Web or Desktop application with the customer's phone number + pre-compiled text draft. No backend costs.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 7: STATUS & PAYMENTS */}
        <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl space-y-4">
          <h3 className="text-xs font-mono font-black uppercase tracking-widest text-zinc-350 border-b border-zinc-950 pb-2.5 mb-1 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-amber-500" />
            Repair & Payment Telemetry
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1.5">Repair Status</label>
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as JobsheetStatus)}
                  className="w-full bg-black border border-zinc-800 rounded py-2.5 px-3 text-xs text-white font-bold tracking-wide focus:outline-none focus:border-amber-500 appearance-none shadow-md cursor-pointer font-mono"
                >
                  <option value="Pending">Pending (Arrival)</option>
                  <option value="In Progress">In Progress (Lift)</option>
                  <option value="Waiting Parts">Waiting Parts</option>
                  <option value="Completed">Completed (Testing)</option>
                  <option value="Delivered">Delivered (Handback)</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-amber-500">
                  ▼
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-black uppercase text-zinc-400 mb-1.5">Settlement Status</label>
              <div className="relative">
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full bg-black border border-zinc-800 rounded py-2.5 px-3 text-xs text-white font-bold tracking-wide focus:outline-none focus:border-amber-500 appearance-none shadow-md cursor-pointer font-mono"
                >
                  <option value="UNPAID">UNPAID</option>
                  <option value="PARTIAL PAID">PARTIAL PAID</option>
                  <option value="PAID">PAID</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-amber-500">
                  ▼
                </div>
              </div>
            </div>
          </div>

          {/* Trigger Alert Notification Box (Only for Admins on Saved Vehicles) */}
          {currentStaff.role === "ADMIN" && (
            <div className="border-t border-zinc-950 pt-4 mt-2 space-y-3">
              <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-amber-500">
                ADMIN ACCESS: Dispatch Customer Push Alert (FCM)
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-mono uppercase text-zinc-400 mb-1">Message Template</label>
                  <select
                    value={selectTemplate}
                    onChange={(e) => setSelectTemplate(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded py-2 px-3 text-xs text-white font-mono cursor-pointer"
                  >
                    <option value="ready_pickup">Ready for Collection 🎉</option>
                    <option value="waiting_parts">Waiting on Parts Update 📦</option>
                    <option value="diagnostic">Diagnostic Complete ⚙️</option>
                    <option value="custom">-- CUSTOM DISPATCH --</option>
                  </select>
                </div>

                {selectTemplate === "custom" && (
                  <div>
                    <label className="block text-[9px] font-mono uppercase text-zinc-400 mb-1">Custom Message Body</label>
                    <input
                      type="text"
                      placeholder="TYPE CUSTOM TEXT ALERT UNIFIED..."
                      value={customNotifyText}
                      onChange={(e) => setCustomNotifyText(e.target.value.toUpperCase())}
                      className="w-full bg-black border border-zinc-800 rounded py-2 px-2.5 text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-amber-500 uppercase font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={notifySending || !plateNumber.trim()}
                  onClick={handleSendCustomerNotification}
                  className="bg-zinc-950 border border-amber-500 hover:bg-amber-500 hover:text-black disabled:bg-zinc-900 disabled:border-zinc-850 disabled:text-zinc-500 text-amber-500 font-mono font-black text-[10px] uppercase py-2 px-4 rounded active:scale-97 transition-all cursor-pointer"
                >
                  {notifySending ? "BROADCASTING FCM MESSAGE..." : "SEND CUSTOMER PUSH (FCM)"}
                </button>

                {notifyStatus && (
                  <span className={`text-[11px] font-mono font-bold ${
                    notifyStatus.startsWith("ERROR") ? "text-red-400" : "text-emerald-400"
                  }`}>
                    {notifyStatus}
                  </span>
                )}
              </div>
              <p className="text-[9px] font-mono text-zinc-500 italic">
                * Triggers system broadcast to registered customer device tokens mapped to Plate #{plateNumber || "(Specify Plate)"}
              </p>
            </div>
          )}
        </section>

        {/* SECTION 8: SERVICE VISIT TIMELINE HISTORICAL LOGS */}
        {plateNumber.trim() && (
          <section className="bg-zinc-900 border border-zinc-800 rounded p-5 shadow-xl">
            <VehicleHistory plateNumber={plateNumber} />
          </section>
        )}

              </>
            )}

          </div> {/* End Column 2 */}
        </div> {/* End Grid */}

        {/* BOTTOM SAVE/RECORD SUBMIT ACTION TARGETS (Glove touch point) */}
        <div className="pt-4 pb-8 space-y-3.5">
          {currentStep === 1 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="w-full bg-amber-500 hover:bg-amber-600 text-black font-mono font-black text-xs uppercase py-4 rounded shadow-xl transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              Continue to Owner Complaints & Estimates ➜
            </button>
          ) : (
            <>
              <button
                id="bottom-submit-jobsheet-btn"
                type="submit"
                disabled={saving}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-zinc-800 text-black font-mono font-black text-xs uppercase py-4 rounded shadow-xl transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <div className="animate-spin border border-t-transparent w-4 h-4 rounded-full" />
                ) : (
                  <Save className="w-5 h-5 shrink-0" />
                )}
                {saving ? "SAVING VISIT DATA..." : "COMMIT & SAVE JOBSHEET"}
              </button>

              <button
                type="button"
                onClick={handlePrevStep}
                className="w-full bg-zinc-900 border border-zinc-850 hover:bg-zinc-805 text-zinc-350 font-bold font-mono tracking-wider text-[11px] uppercase py-3 rounded active:scale-95 transition-all cursor-pointer"
              >
                ← Back to Profile & Inspection
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onBack}
            className="w-full bg-black border border-zinc-900 hover:bg-zinc-950 text-zinc-500 font-bold font-mono tracking-wider text-[11px] uppercase py-3 rounded active:scale-95 transition-all cursor-pointer"
          >
            DISCARD CHANGES & GO BACK
          </button>
        </div>
      </form>

      {/* WARRANTY SELECTION MODAL POPUP */}
      {warrantyModalIdx !== null && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4" id="warranty-modal">
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="border-b border-zinc-900 px-4 py-3 flex justify-between items-center bg-black">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400 animate-bounce" />
                <span className="text-[11px] font-mono font-black tracking-widest text-zinc-350 uppercase">
                  Select Warranty Duration
                </span>
              </div>
              <button
                type="button"
                onClick={cancelWarrantySelection}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              {partsLabour[warrantyModalIdx]?.description ? (
                <p className="text-[10px] font-mono text-zinc-400">
                  Item: <span className="text-amber-500 font-bold uppercase">{partsLabour[warrantyModalIdx].description}</span>
                </p>
              ) : (
                <p className="text-[10px] font-mono text-zinc-500 italic">
                  Specify duration for the selected part.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: "1 WEEK", value: "1 week" },
                  { label: "2 WEEKS", value: "2 weeks" },
                  { label: "1 MONTH", value: "1 month" },
                  { label: "3 MONTHS", value: "3 months" },
                  { label: "6 MONTHS", value: "6 months" },
                  { label: "1 YEAR", value: "1 year" }
                ].map((opt) => {
                  const isSelected = partsLabour[warrantyModalIdx]?.warrantyPeriod === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => selectWarrantyPeriod(opt.value)}
                      className={`py-3 px-4 text-xs font-mono font-bold rounded border transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer hover:scale-102 ${
                        isSelected
                          ? "bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-900/10"
                          : "bg-zinc-900/60 text-zinc-300 border-zinc-800 hover:bg-zinc-900 hover:border-zinc-700 hover:text-white"
                      }`}
                    >
                      <span className="text-[9px] text-zinc-500 uppercase">Duration</span>
                      <span className="tracking-wide text-[11px]">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="bg-black/60 border-t border-zinc-900 px-5 py-3 flex gap-2 justify-end">
              <button
                type="button"
                onClick={cancelWarrantySelection}
                className="px-4 py-2 text-[10px] font-mono font-bold uppercase bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-white rounded border border-zinc-850 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Mechanic Note Photo Attachment Preview */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImageUrl(null)}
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
                onClick={() => setPreviewImageUrl(null)}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-black overflow-auto">
              <img
                src={previewImageUrl}
                alt="Enlarged Note Attachment"
                className="max-h-[80vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* Hidden Native File Input for Odometer camera auto-scanning */}
      <input
        ref={odoCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleOdometerFileChange}
      />

      {/* Hidden Native File Input for Mechanic Explanation camera capture */}
      <input
        ref={explanationCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleExplanationFileChange}
      />

      {/* Hidden Native File Input for Mechanic Explanation video recording/capture */}
      <input
        ref={explanationVideoInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={handleVideoFileChange}
      />

      {/* In-App HD Live Camera Video Recorder Modal */}
      <HDVideoRecorderModal
        isOpen={hdVideoRecorderOpen}
        onClose={() => setHdVideoRecorderOpen(false)}
        onCapture={({ videoUrl, videoThumbnail }) => {
          if (activeVideoIdx !== null) {
            const parsed = parseComplaint(complaints[activeVideoIdx] || "");
            const existing = parsed.explanation ? parsed.explanation.trim() : "";
            handleComplaintChange(activeVideoIdx, existing, "explanation", undefined, videoUrl, videoThumbnail);
          }
        }}
        onFallbackToFileInput={() => {
          explanationVideoInputRef.current?.click();
        }}
      />

      {/* Video Modal Lightbox */}
      {previewVideoUrl && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewVideoUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-zinc-800 bg-black/60">
              <span className="text-xs font-mono font-black uppercase text-sky-400 tracking-wider flex items-center gap-2">
                <Video className="w-4 h-4" /> Mechanic Video Recording Playback
              </span>
              <button
                type="button"
                onClick={() => setPreviewVideoUrl(null)}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-black overflow-auto">
              <video
                src={previewVideoUrl}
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
