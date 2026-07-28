import { useState, useEffect } from "react";
import { Jobsheet } from "../types.ts";
import { formatMileageToDisplay, formatDateToDisplay } from "../utils/format.ts";
import { 
  Calendar, Wrench, AlertCircle, CheckSquare, 
  Clock, DollarSign, ListTodo, Activity, Camera, Video, Play, X
} from "lucide-react";
import { VideoThumbnailPreview } from "./VideoThumbnailPreview.tsx";

interface VehicleHistoryProps {
  plateNumber: string;
}

export default function VehicleHistory({ plateNumber }: VehicleHistoryProps) {
  const [historyItems, setHistoryItems] = useState<Jobsheet[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<string | null>(null);

  useEffect(() => {
    if (!plateNumber) return;
    setLoading(true);
    fetch(`/api/vehicles/${encodeURIComponent(plateNumber.trim().toUpperCase())}/history`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setHistoryItems(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load visit history:", err);
        setLoading(false);
      });
  }, [plateNumber]);

  if (loading) {
    return (
      <div id="history-loading" className="flex items-center justify-center py-8 text-zinc-500">
        <div className="animate-spin text-amber-500 border border-t-transparent w-5 h-5 rounded-full mr-2" />
        <span className="text-xs font-mono uppercase tracking-widest">Retrieving service logs...</span>
      </div>
    );
  }

  if (historyItems.length === 0) {
    return (
      <div id="no-history-alert" className="text-center py-6 bg-zinc-905 rounded border border-zinc-850 p-4">
        <Activity className="w-7 h-7 text-zinc-700 mx-auto mb-2" />
        <p className="text-xs font-mono font-black text-zinc-400 uppercase tracking-wide">First Visit On File</p>
        <p className="text-[10px] text-zinc-500 leading-relaxed mt-0.5 font-mono">
          This vehicle does not have any previous service visits stored in the Cloud database.
        </p>
      </div>
    );
  }

  return (
    <div id="vehicle-history-timeline" className="space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-850 pb-2.5">
        <h4 className="text-xs font-mono font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-amber-500" />
          Service Repair Ledger ({historyItems.length})
        </h4>
        <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider font-bold">Timeline records</span>
      </div>

      <div className="relative pl-5 border-l border-zinc-800 space-y-6 pt-2">
        {historyItems.map((visit, index) => {
          const complaints = Array.isArray(visit.complaints) ? visit.complaints : [];
          const diagnostics = Array.isArray(visit.diagnoseResults) ? visit.diagnoseResults : [];
          const parts = Array.isArray(visit.partsLabour) ? visit.partsLabour : [];
          const recs = Array.isArray(visit.recommendedServices) ? visit.recommendedServices : [];

          const parsePhotos = (value: string | null | undefined): string[] => {
            if (!value) return [];
            const trimmed = value.trim();
            if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
              try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                  return parsed.filter((p) => typeof p === "string" && p.length > 0);
                }
              } catch (e) {}
            }
            return [trimmed];
          };
          const scannerPhotos = parsePhotos(visit.scannerPhotoUrl);

          return (
            <div key={visit.id || index} className="relative group animate-fade-in">
              {/* Timeline Pin Node */}
              <div className="absolute -left-[25.5px] top-1.5 w-2 h-2 rounded-full border border-amber-500 bg-black group-hover:bg-amber-500 transition-colors" />

              <div className="bg-black border border-zinc-850 rounded p-4 shadow-lg hover:border-zinc-700 transition-colors">
                
                {/* TIMELINE VISIT HEADER CARD */}
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div>
                    <span className="text-[9px] font-mono font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded mr-1.5 uppercase">
                      Jobsheet #{visit.id}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-300 font-mono inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                      {formatDateToDisplay(visit.date)}
                    </span>
                  </div>

                  {/* Pricing and status info */}
                  <div className="text-right">
                    <p className="font-mono text-xs font-black text-amber-500">
                      {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(visit.totalAmount)}
                    </p>
                    <p className="text-[9px] text-zinc-550 font-mono tracking-tight mt-0.5">
                      {formatMileageToDisplay(visit.mileage)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[9px] text-zinc-400 mb-4 bg-zinc-950 p-2 border border-zinc-880 rounded font-mono">
                  <p>Mechanic: <span className="font-semibold text-zinc-200">{visit.mechanicName}</span></p>
                  <p className="text-right">Payment: <span className={`font-extrabold text-[8px] tracking-widest ${visit.paymentStatus === 'PAID' ? 'text-emerald-450' : 'text-red-450'}`}>{visit.paymentStatus}</span></p>
                </div>

                <div className="space-y-3 pt-1.5 text-xs text-zinc-300">
                  {/* Complaints Row */}
                  {complaints.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase tracking-widest text-red-400 font-mono font-black flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Complaints
                      </p>
                      <ul className="list-disc pl-4 space-y-2 text-zinc-450 text-xs leading-relaxed">
                        {complaints.map((c, i) => {
                          let complaintText = c;
                          let explanationText = "";
                          let photoUrl = "";
                          let videoUrl = "";
                          let videoThumbnail = "";
                          try {
                            const parsed = JSON.parse(c);
                            if (parsed && typeof parsed === "object" && "complaint" in parsed) {
                              complaintText = parsed.complaint || "";
                              explanationText = parsed.explanation || "";
                              photoUrl = parsed.photoUrl || "";
                              videoUrl = parsed.videoUrl || "";
                              videoThumbnail = parsed.videoThumbnail || "";
                            }
                          } catch (e) {}

                          // If it was just an empty item somehow, skip it
                          if (!complaintText && !explanationText && !photoUrl && !videoUrl) return null;

                          return (
                            <li key={i} className="text-zinc-400 space-y-1">
                              <div>
                                <span className="text-zinc-300 font-medium">{complaintText || "(No owner comment)"}</span>
                                {explanationText && (
                                  <span className="block text-[10px] text-zinc-500 font-mono mt-0.5">
                                    ↳ Diagnosis: <span className="text-amber-500/80 font-medium">{explanationText}</span>
                                  </span>
                                )}
                              </div>
                              {photoUrl && (
                                <div className="mt-1 flex items-center gap-2">
                                  <div 
                                    onClick={() => setPreviewImage(photoUrl)}
                                    className="w-10 h-10 bg-black rounded border border-zinc-750 overflow-hidden cursor-pointer hover:border-amber-400 transition-all hover:scale-105"
                                  >
                                    <img src={photoUrl} alt="Photo attachment" className="w-full h-full object-cover" />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImage(photoUrl)}
                                    className="text-[9px] font-mono text-amber-500/90 hover:underline cursor-pointer flex items-center gap-1"
                                  >
                                    <Camera className="w-3 h-3" /> View Photo
                                  </button>
                                </div>
                              )}
                              {videoUrl && (
                                <div className="mt-1 flex items-center gap-2">
                                  <div 
                                    onClick={() => setPreviewVideo(videoUrl)}
                                    className="relative w-10 h-10 bg-zinc-900 rounded border border-zinc-750 overflow-hidden cursor-pointer hover:border-sky-400 transition-all hover:scale-105 flex items-center justify-center group"
                                  >
                                    <VideoThumbnailPreview
                                      videoUrl={videoUrl}
                                      videoThumbnail={videoThumbnail}
                                    />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                      <Play className="w-3 h-3 text-sky-400 fill-sky-400" />
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewVideo(videoUrl)}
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
                    </div>
                  )}

                  {/* Recommended Services */}
                  {recs.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase tracking-widest text-[#F59E0B] font-mono font-black flex items-center gap-1">
                        <ListTodo className="w-3.5 h-3.5" />
                        Next Service Recommendations
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {recs.map((rec, i) => (
                          <span key={i} className="bg-amber-950/15 text-amber-400 border border-amber-900/10 text-[9px] px-2 py-0.5 font-mono">
                            {rec}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Repairs / Parts & Labor Items */}
                  {parts.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase tracking-widest text-emerald-400 font-mono font-black flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5" />
                        Repairs Performed
                      </p>
                      <div className="border border-zinc-850 rounded overflow-hidden bg-black/60 font-mono">
                        {parts.map((p, i) => (
                          <div 
                            key={i} 
                            className="flex justify-between items-center text-[10px] py-1.5 px-2.5 border-b border-zinc-850/40 last:border-0"
                          >
                            <span className="text-zinc-300 truncate max-w-[180px] flex items-center gap-1.5 flex-wrap">
                              <span className="text-rose-500 font-mono font-bold text-[10px] shrink-0 min-w-[14px]">{i + 1}.</span>
                              <span>{p.description}</span>
                              <span className="text-zinc-650 font-mono">x{p.quantity}</span>
                              {p.isOriginal && (
                                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[7.5px] px-1 py-[0.5px] rounded scale-90 origin-left">
                                  ORIGINAL
                                </span>
                              )}
                              {p.hasWarranty && (
                                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[7.5px] px-1 py-[0.5px] rounded scale-90 origin-left">
                                  WARRANTY{p.warrantyPeriod ? `: ${p.warrantyPeriod.toUpperCase()}` : ""}
                                </span>
                              )}
                            </span>
                            <div className="text-right flex flex-col justify-center">
                              <span className="text-zinc-350 font-mono text-[9px] block">
                                Part: {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format((p.unitPrice || 0) * p.quantity)}
                              </span>
                              <span className="text-zinc-450 font-mono text-[9px] block mt-0.5">
                                Labor: {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format((p.labourPrice || 0) * p.quantity)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Scanner Diagnostic Proof Photos */}
                  {scannerPhotos.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <p className="text-[9px] uppercase tracking-widest text-amber-500 font-mono font-black flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5" />
                        Scanner Diagnostics Proof ({scannerPhotos.length})
                      </p>
                      <div className="flex gap-2 overflow-x-auto py-1">
                        {scannerPhotos.map((photoUrl, i) => (
                          <div 
                            key={i} 
                            className="relative w-20 h-16 rounded border border-zinc-800 overflow-hidden bg-black flex-shrink-0 cursor-pointer hover:border-amber-500 transition-colors"
                            onClick={() => window.open(photoUrl, "_blank")}
                            title="Open scanner photo in new tab"
                          >
                            <img
                              src={photoUrl}
                              alt="Scan Diagnostic Result"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal for Photo Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-zinc-800 bg-black/60">
              <span className="text-xs font-mono font-black uppercase text-amber-500 tracking-wider flex items-center gap-2">
                <Camera className="w-4 h-4" /> Mechanic Photo Attachment
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-black overflow-auto">
              <img
                src={previewImage}
                alt="Attachment"
                className="max-h-[80vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Video Playback */}
      {previewVideo && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewVideo(null)}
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
                onClick={() => setPreviewVideo(null)}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-black overflow-auto">
              <video
                src={previewVideo}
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
