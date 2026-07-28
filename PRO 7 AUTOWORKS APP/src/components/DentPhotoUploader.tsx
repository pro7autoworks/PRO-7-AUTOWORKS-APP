import React, { useState, useRef, useEffect } from "react";
import { Camera, Image as ImageIcon, Trash2, X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface DentPhotoUploaderProps {
  value: string | null;
  onChange: (base64OrUrl: string | null) => void;
  vehicleCondition?: string;
  onConditionChange?: (condition: string) => void;
}

export default function DentPhotoUploader({
  value,
  onChange,
  vehicleCondition,
  onConditionChange,
}: DentPhotoUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  // Reset zoom whenever preview window changes
  useEffect(() => {
    if (!previewPhotoUrl) {
      setZoom(1);
    }
  }, [previewPhotoUrl]);

  const photos = React.useMemo(() => {
    if (!value) return [];
    if (value.startsWith("[") && value.endsWith("]")) {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          return parsed.filter((p) => typeof p === "string" && p.length > 0);
        }
      } catch (e) {
        // Fallback
      }
    }
    return [value];
  }, [value]);

  const handleAddNewPhotos = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const fileLoadPromises = Array.from(files).map((file) => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result as string);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    Promise.all(fileLoadPromises)
      .then((newBase64s) => {
        const updatedPhotos = [...photos, ...newBase64s];
        onChange(JSON.stringify(updatedPhotos));
      })
      .catch((err) => {
        console.error("Error reading some photo files:", err);
      });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleAddNewPhotos(e.target.files);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleAddNewPhotos(e.dataTransfer.files);
    }
  };

  return (
    <div id="dent-uploader-section" className="space-y-5">
      {/* Real Dent Photo Uploader */}
      <div className="bg-zinc-900 border border-zinc-800 p-5 rounded shadow-xl">
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-300 mb-2">
          Dent / Scratches Walkaround Photos ({photos.length})
        </label>
        
        {photos.length > 0 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((photoUrl, index) => (
                <div 
                  key={index} 
                  onClick={() => setPreviewPhotoUrl(photoUrl)}
                  className="relative aspect-[4/3] rounded overflow-hidden border border-zinc-800 bg-black group shadow-md hover:border-amber-500 hover:scale-[1.02] transition-all cursor-pointer"
                  title="Click to view larger"
                >
                  <img
                    src={photoUrl}
                    alt={`Vehicle Walkaround Photo ${index + 1}`}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/35 flex flex-col justify-between p-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <span className="text-[8px] font-mono font-black tracking-widest bg-zinc-900/90 text-amber-500 px-1.5 py-0.5 rounded uppercase self-start border border-zinc-800">
                      Photo {index + 1} (Tap to Zoom)
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const updated = photos.filter((_, idx) => idx !== index);
                        onChange(updated.length > 0 ? JSON.stringify(updated) : null);
                      }}
                      className="self-end bg-red-650 hover:bg-red-700 hover:scale-110 text-white p-1.5 rounded shadow-lg active:scale-95 transition-transform cursor-pointer"
                      title="Remove this photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Incremental upload trigger item in grid with camera + gallery options */}
              <div className="aspect-[4/3] rounded border border-dashed border-zinc-800 bg-black/45 flex flex-col items-center justify-center p-2 text-center">
                <span className="text-[9px] font-mono font-black uppercase text-zinc-400 tracking-wider mb-2">
                  + Add Photo
                </span>
                <div className="grid grid-cols-2 gap-1 w-full">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="py-2 bg-zinc-900 hover:bg-zinc-800 text-amber-500 rounded border border-zinc-800 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all text-[8px] font-mono font-black uppercase tracking-tight cursor-pointer"
                    title="Open Camera"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="py-2 bg-zinc-900 hover:bg-zinc-800 text-amber-500 rounded border border-zinc-800 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all text-[8px] font-mono font-black uppercase tracking-tight cursor-pointer"
                    title="Select from Gallery"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Gallery</span>
                  </button>
                </div>
              </div>
            </div>
            
            <p className="text-[10px] text-zinc-500 font-mono tracking-wide">
              * Tap "Camera" to snap a live photo, or "Gallery" to append existing pictures.
            </p>
          </div>
        ) : (
          /* Empty state - big drop-zone with camera + gallery options */
          <div
            className={`border border-dashed rounded p-6 flex flex-col items-center justify-center text-center transition-colors ${
              dragActive
                ? "border-amber-500 bg-amber-500/5 text-zinc-300"
                : "border-zinc-800 bg-black/60 text-zinc-500 hover:bg-zinc-900/60 hover:border-zinc-700"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <div className="p-3 bg-zinc-900/85 border border-zinc-800 text-amber-500 rounded-lg mb-2">
              <Camera className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1">
              Add Dent / Scratches Photos
            </p>
            <p className="text-[10px] text-zinc-500 mb-4 max-w-[210px] font-mono">
              Drag-and-drop images or choose camera vs gallery instant options below
            </p>

            <div className="flex gap-2 w-full max-w-[280px] justify-center">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-[10px] font-mono font-bold uppercase tracking-wider py-2.5 px-3 rounded border border-zinc-700 active:scale-95 transition-transform cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-amber-500" />
                Camera
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-[10px] font-mono font-bold uppercase tracking-wider py-2.5 px-3 rounded border border-zinc-700 active:scale-95 transition-transform cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                Gallery
              </button>
            </div>
          </div>
        )}

        {/* Hidden inputs tailored for split workflows */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Lightbox Modal */}
      {previewPhotoUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm overscroll-contain touch-none transition-all animate-in fade-in duration-200"
          onClick={() => setPreviewPhotoUrl(null)}
        >
          <div 
            className="relative max-w-4xl w-full max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden shadow-2xl flex flex-col overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-b border-zinc-800">
              <span className="text-xs font-mono font-black uppercase text-amber-500 tracking-wider">
                Photo Preview (Tap Image to Zoom)
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 p-1 rounded-md transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Image Body with Scroll and Zoom support */}
            <div className="flex-1 overflow-auto p-8 flex items-center justify-center bg-black min-h-[300px] overscroll-contain relative">
              <div 
                className="transition-transform duration-200 ease-out origin-center"
                style={{ transform: `scale(${zoom})` }}
              >
                <img
                  src={previewPhotoUrl}
                  alt="Enlarged walkaround damage"
                  className="max-w-full max-h-[60vh] object-contain rounded border border-zinc-900 shadow-xl cursor-zoom-in active:cursor-grabbing select-none"
                  referrerPolicy="no-referrer"
                  onClick={() => {
                    // Tap on image to cycle zoom comfortably on mobile
                    setZoom((prev) => {
                      if (prev === 1) return 1.5;
                      if (prev === 1.5) return 2.5;
                      if (prev === 2.5) return 4;
                      return 1;
                    });
                  }}
                />
              </div>

              {/* Float Zoom status and buttons overlay */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-zinc-900/90 border border-zinc-700 px-4 py-2 rounded-full flex items-center gap-3 shadow-2xl backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setZoom((prev) => Math.max(1, prev - 0.5))}
                  disabled={zoom <= 1}
                  className="text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                
                <span className="text-[10px] font-mono font-black uppercase text-amber-500 tracking-wider min-w-[36px] text-center">
                  {zoom.toFixed(1)}x
                </span>

                <button
                  type="button"
                  onClick={() => setZoom((prev) => Math.min(4, prev + 0.5))}
                  disabled={zoom >= 4}
                  className="text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <div className="w-[1px] h-3 bg-zinc-800" />

                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  disabled={zoom === 1}
                  className="text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-zinc-900 border-t border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setZoom(1)}
                disabled={zoom === 1}
                className="mr-auto px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[9px] font-mono font-black uppercase tracking-wider rounded disabled:opacity-30 transition-all cursor-pointer"
              >
                Reset Zoom
              </button>
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-mono font-black uppercase tracking-wider rounded active:scale-95 transition-all cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
