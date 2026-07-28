import React, { useState, useEffect, useRef } from "react";
import { 
  X, Camera, Video, Square, RefreshCw, Check, AlertCircle, 
  Sparkles, Zap, ZapOff, Play, Pause, Volume2, ShieldCheck, FileVideo
} from "lucide-react";
import { generateVideoThumbnail, generateFallbackPoster, isCanvasBlack, isValidRealThumbnail, isBase64ImageBlack } from "./VideoThumbnailPreview.tsx";

interface HDVideoRecorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (result: { videoUrl: string; videoThumbnail: string }) => void;
  onFallbackToFileInput?: () => void;
}

export const HDVideoRecorderModal: React.FC<HDVideoRecorderModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  onFallbackToFileInput,
}) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [previewThumbnail, setPreviewThumbnail] = useState<string>("");
  const [recordingTime, setRecordingTime] = useState(0);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [targetQuality, setTargetQuality] = useState<"4k" | "1080p">("1080p");
  const [activeResolution, setActiveResolution] = useState<string>("Initializing...");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Camera Stream when modal opens or settings change
  useEffect(() => {
    if (!isOpen) {
      cleanupStream();
      resetRecordingState();
      return;
    }

    startCamera();

    return () => {
      cleanupStream();
    };
  }, [isOpen, facingMode, targetQuality]);

  const cleanupStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const resetRecordingState = () => {
    setRecording(false);
    setIsPaused(false);
    setRecordedChunks([]);
    setRecordedVideoUrl(null);
    setPreviewThumbnail("");
    setRecordingTime(0);
    setCameraError(null);
    setTorchOn(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const startCamera = async () => {
    setCameraError(null);
    cleanupStream();

    const idealW = targetQuality === "4k" ? 3840 : 1920;
    const idealH = targetQuality === "4k" ? 2160 : 1080;

    // Ordered list of constraints from highest quality to most flexible fallback
    const constraintCandidates: MediaStreamConstraints[] = [
      // 1. Full HD / 4K with audio
      {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: idealW },
          height: { ideal: idealH },
          frameRate: { ideal: 60 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      },
      // 2. Full HD / 4K without audio (if microphone permission is missing/blocked)
      {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: idealW },
          height: { ideal: idealH },
        },
        audio: false,
      },
      // 3. Flexible facing mode with audio
      {
        video: {
          facingMode: facingMode,
        },
        audio: true,
      },
      // 4. Flexible facing mode without audio
      {
        video: {
          facingMode: facingMode,
        },
        audio: false,
      },
      // 5. Basic video fallback
      {
        video: true,
        audio: false,
      },
    ];

    let mediaStream: MediaStream | null = null;
    let lastError: any = null;

    for (const constraints of constraintCandidates) {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        if (mediaStream) break;
      } catch (err: any) {
        console.warn("getUserMedia attempt failed with constraints:", constraints, err);
        lastError = err;
      }
    }

    if (!mediaStream) {
      console.error("All camera getUserMedia attempts failed:", lastError);
      setCameraError(
        "Camera access failed. Please ensure camera and microphone permissions are allowed for this site, or use the native camera option below."
      );
      return;
    }

    setStream(mediaStream);

    if (videoRef.current) {
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play().catch(() => {});
    }

    // Check capabilities for resolution & torch support
    const videoTrack = mediaStream.getVideoTracks()[0];
    if (videoTrack) {
      const settings = videoTrack.getSettings();
      const actualW = settings.width || 1280;
      const actualH = settings.height || 720;
      const fps = settings.frameRate ? Math.round(settings.frameRate) : 30;
      setActiveResolution(`${actualW}x${actualH} @ ${fps}fps`);

      // Check torch capabilities
      const capabilities = (videoTrack.getCapabilities ? videoTrack.getCapabilities() : {}) as any;
      setHasTorch(!!capabilities.torch);
    }
  };

  const toggleTorch = async () => {
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      try {
        const nextState = !torchOn;
        await (videoTrack as any).applyConstraints({
          advanced: [{ torch: nextState }]
        });
        setTorchOn(nextState);
      } catch (e) {
        console.warn("Torch failed to toggle:", e);
      }
    }
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  const startRecording = () => {
    if (!stream) return;

    setPreviewThumbnail("");
    setRecordedChunks([]);
    setRecordingTime(0);

    // Pick best MIME type with high bitrate
    const mimeTypes = [
      "video/mp4;codecs=avc1",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType = mimeTypes.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));

    try {
      const recorder = new MediaRecorder(stream, {
        mimeType: mimeType || undefined,
        videoBitsPerSecond: targetQuality === "4k" ? 25000000 : 12000000, // 12-25 Mbps for crystal clear HD
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType || "video/mp4" });
        const videoUrl = URL.createObjectURL(blob);
        setRecordedVideoUrl(videoUrl);

        // Capture high quality preview thumbnail
        setTimeout(async () => {
          try {
            if (previewVideoRef.current && previewVideoRef.current.videoWidth > 0) {
              const vid = previewVideoRef.current;
              const canvas = document.createElement("canvas");
              const vw = vid.videoWidth || 640;
              const vh = vid.videoHeight || 480;
              canvas.width = Math.min(vw, 480);
              canvas.height = Math.round((canvas.width / vw) * vh);
              const ctx = canvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
                if (dataUrl && dataUrl.length > 300) {
                  setPreviewThumbnail(dataUrl);
                  return;
                }
              }
            }
            const thumb = await generateVideoThumbnail(videoUrl);
            if (thumb) setPreviewThumbnail(thumb);
          } catch (e) {
            console.warn("Failed to generate preview thumbnail:", e);
          }
        }, 150);
      };

      recorder.start(1000); // collect 1s data chunks
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setIsPaused(false);

      // Instantly capture initial frame from live camera stream
      if (videoRef.current && videoRef.current.videoWidth > 0) {
        try {
          const vid = videoRef.current;
          const canvas = document.createElement("canvas");
          const vw = vid.videoWidth || 640;
          const vh = vid.videoHeight || 480;
          canvas.width = Math.min(vw, 480);
          canvas.height = Math.round((canvas.width / vw) * vh);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            if (!isCanvasBlack(ctx, canvas.width, canvas.height)) {
              const thumb = canvas.toDataURL("image/jpeg", 0.85);
              if (thumb && thumb.length > 300) {
                setPreviewThumbnail(thumb);
              }
            }
          }
        } catch (e) {}
      }

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          if (videoRef.current && videoRef.current.videoWidth > 0) {
            try {
              const vid = videoRef.current;
              const canvas = document.createElement("canvas");
              const vw = vid.videoWidth || 640;
              const vh = vid.videoHeight || 480;
              canvas.width = Math.min(vw, 480);
              canvas.height = Math.round((canvas.width / vw) * vh);
              const ctx = canvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
                if (!isCanvasBlack(ctx, canvas.width, canvas.height)) {
                  const thumb = canvas.toDataURL("image/jpeg", 0.85);
                  if (thumb && thumb.length > 300) {
                    setPreviewThumbnail(thumb);
                  }
                }
              }
            } catch (e) {}
          }
          return next;
        });
      }, 1000);
    } catch (e: any) {
      console.error("MediaRecorder start error:", e);
      setCameraError("Failed to start HD recording recorder: " + e.message);
    }
  };

  const stopRecording = () => {
    if (videoRef.current && videoRef.current.videoWidth > 0) {
      try {
        const vid = videoRef.current;
        const canvas = document.createElement("canvas");
        const vw = vid.videoWidth || 640;
        const vh = vid.videoHeight || 480;
        canvas.width = Math.min(vw, 480);
        canvas.height = Math.round((canvas.width / vw) * vh);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          if (!isCanvasBlack(ctx, canvas.width, canvas.height)) {
            const thumb = canvas.toDataURL("image/jpeg", 0.85);
            if (thumb && thumb.length > 300) {
              setPreviewThumbnail(thumb);
            }
          }
        }
      } catch (e) {
        console.warn("Failed live frame capture on stopRecording:", e);
      }
    }

    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      setIsPaused(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleUseVideo = async () => {
    if (!recordedVideoUrl) return;
    setIsProcessing(true);

    try {
      let finalThumb = "";
      if (isValidRealThumbnail(previewThumbnail)) {
        const isBlack = await isBase64ImageBlack(previewThumbnail);
        if (!isBlack) finalThumb = previewThumbnail;
      }

      // 1. Try capturing from active video preview player if available
      if (!isValidRealThumbnail(finalThumb) && previewVideoRef.current && previewVideoRef.current.videoWidth > 0) {
        try {
          const vid = previewVideoRef.current;
          const canvas = document.createElement("canvas");
          const vw = vid.videoWidth || 640;
          const vh = vid.videoHeight || 480;
          canvas.width = Math.min(vw, 480);
          canvas.height = Math.round((canvas.width / vw) * vh);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            if (!isCanvasBlack(ctx, canvas.width, canvas.height)) {
              const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
              if (isValidRealThumbnail(dataUrl)) {
                finalThumb = dataUrl;
              }
            }
          }
        } catch (e) {}
      }

      // 2. Extract frame directly from the recorded video URL
      if (!isValidRealThumbnail(finalThumb)) {
        const extracted = await generateVideoThumbnail(recordedVideoUrl);
        if (isValidRealThumbnail(extracted)) {
          finalThumb = extracted;
        }
      }

      // 3. Fallback to poster if still empty
      if (!isValidRealThumbnail(finalThumb)) {
        finalThumb = generateFallbackPoster();
      }

      // Convert recorded blob to Base64 Data URL for persistent storage in job sheets
      const response = await fetch(recordedVideoUrl);
      const blob = await response.blob();
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result as string;
        onCapture({
          videoUrl: base64Data,
          videoThumbnail: finalThumb,
        });
        setIsProcessing(false);
        onClose();
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      console.error("Failed to convert video to data URL:", err);
      // Fallback: send object URL
      onCapture({
        videoUrl: recordedVideoUrl,
        videoThumbnail: previewThumbnail,
      });
      setIsProcessing(false);
      onClose();
    }
  };

  const handleRetake = () => {
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl(null);
    setPreviewThumbnail("");
    setRecordingTime(0);
    startCamera();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-between overflow-hidden select-none animate-in fade-in duration-150">
      {/* Native Camera Viewfinder - Full Bleed Edge-to-Edge */}
      <div className="absolute inset-0 w-full h-full bg-black overflow-hidden">
        {cameraError ? (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="p-6 max-w-xs text-center bg-zinc-900/90 border border-zinc-800 rounded-2xl text-white space-y-4 shadow-2xl backdrop-blur-xl">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <p className="text-sm text-zinc-300 leading-relaxed">{cameraError}</p>
              {onFallbackToFileInput && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackToFileInput();
                  }}
                  className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                >
                  Use Device File Picker
                </button>
              )}
            </div>
          </div>
        ) : recordedVideoUrl ? (
          <video
            ref={previewVideoRef}
            src={recordedVideoUrl}
            controls
            autoPlay
            playsInline
            onLoadedData={() => {
              if (previewVideoRef.current) {
                try {
                  const vid = previewVideoRef.current;
                  const canvas = document.createElement("canvas");
                  const vw = vid.videoWidth || 640;
                  const vh = vid.videoHeight || 480;
                  canvas.width = Math.min(vw, 480);
                  canvas.height = Math.round((canvas.width / vw) * vh);
                  const ctx = canvas.getContext("2d");
                  if (ctx) {
                    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
                    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
                    if (dataUrl && dataUrl.length > 300) {
                      setPreviewThumbnail(dataUrl);
                    }
                  }
                } catch (e) {
                  console.warn("Error capturing frame from preview video:", e);
                }
              }
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Top Header Controls Bar Overlay (Native Camera Top Bar) */}
      <div className="relative w-full p-4 pt-6 flex items-center justify-between z-30 bg-gradient-to-b from-black/80 via-black/30 to-transparent">
        {/* Left: Flash/Torch Toggle */}
        <div className="flex items-center gap-2">
          {hasTorch && !recordedVideoUrl ? (
            <button
              type="button"
              onClick={toggleTorch}
              className={`p-2.5 rounded-full backdrop-blur-md border border-white/10 transition-all cursor-pointer ${
                torchOn ? "bg-amber-400 text-black border-amber-300 shadow-md shadow-amber-500/20" : "bg-black/40 text-white hover:bg-black/60"
              }`}
              title="Toggle Flashlight"
            >
              {torchOn ? <Zap className="w-5 h-5 fill-black" /> : <ZapOff className="w-5 h-5" />}
            </button>
          ) : (
            <div className="w-10 h-10" />
          )}
        </div>

        {/* Center: Recording Timer or 1080p/4K Resolution Toggle */}
        <div className="flex items-center gap-2">
          {recording ? (
            /* Native Recording Timer Pill */
            <div className="flex items-center gap-2 bg-red-600 text-white px-3.5 py-1 rounded-full text-xs font-mono font-bold shadow-lg animate-pulse">
              <span className="w-2 h-2 rounded-full bg-white" />
              <span>{formatTime(recordingTime)}</span>
            </div>
          ) : !recordedVideoUrl ? (
            /* Native Quality Toggle Pill (1080p / 4K) */
            <button
              type="button"
              onClick={() => setTargetQuality(targetQuality === "1080p" ? "4k" : "1080p")}
              className={`px-3 py-1 rounded-full text-xs font-mono font-bold border backdrop-blur-md transition-all cursor-pointer ${
                targetQuality === "4k"
                  ? "bg-amber-400 text-black border-amber-300 shadow-md"
                  : "bg-black/40 text-amber-300 border-amber-400/30 hover:bg-black/60"
              }`}
              title="Switch 1080p / 4K Quality"
            >
              {targetQuality === "4k" ? "4K • 60" : "HD • 60"}
            </button>
          ) : null}
        </div>

        {/* Right: Close Camera Button */}
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 rounded-full bg-black/40 text-white hover:bg-black/60 border border-white/10 backdrop-blur-md transition-all cursor-pointer"
          title="Close camera"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Action Bar Overlay (Native Camera Controls) */}
      <div className="relative w-full pb-8 pt-4 px-6 flex flex-col items-center justify-end z-30 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
        {recordedVideoUrl ? (
          /* Native Video Review Actions */
          <div className="w-full max-w-xs flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleRetake}
              disabled={isProcessing}
              className="flex-1 py-3 px-4 bg-zinc-800/90 hover:bg-zinc-700 text-white font-semibold text-sm rounded-full transition-all cursor-pointer border border-white/10 backdrop-blur-md text-center"
            >
              Retake
            </button>

            <button
              type="button"
              onClick={handleUseVideo}
              disabled={isProcessing}
              className="flex-1 py-3 px-4 bg-amber-400 hover:bg-amber-300 text-black font-bold text-sm rounded-full shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? "Saving..." : "Use Video"}
            </button>
          </div>
        ) : (
          /* Native Camera View Controls */
          <div className="w-full max-w-xs flex flex-col items-center gap-4">
            {/* Native Camera Mode Selector */}
            <div className="flex items-center gap-6 text-xs font-semibold tracking-wider">
              <span className="text-amber-400 font-bold border-b-2 border-amber-400 pb-0.5">VIDEO</span>
            </div>

            {/* Shutter Row (3-column layout: Thumbnail | Shutter | Switch Camera) */}
            <div className="w-full flex items-center justify-between px-4">
              {/* Left Column: Preview Thumbnail or Empty Spacer */}
              <div className="w-12 h-12 flex items-center justify-center">
                {previewThumbnail ? (
                  <img
                    src={previewThumbnail}
                    alt="Last thumbnail"
                    className="w-10 h-10 rounded-lg object-cover border border-white/30 shadow"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20" />
                )}
              </div>

              {/* Center Column: Native Shutter Button */}
              {!recording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={!stream}
                  className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-transparent transition-all cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-50"
                  title="Start Recording"
                >
                  <div className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 transition-colors shadow-lg" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-transparent transition-all cursor-pointer hover:scale-105 active:scale-95"
                  title="Stop Recording"
                >
                  <div className="w-8 h-8 bg-red-600 rounded-sm shadow-lg" />
                </button>
              )}

              {/* Right Column: Camera Switch Button */}
              <button
                type="button"
                onClick={toggleCameraFacing}
                disabled={recording}
                className="w-12 h-12 rounded-full bg-zinc-800/80 text-white border border-white/10 hover:bg-zinc-700/80 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer disabled:opacity-40"
                title="Switch Camera"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
