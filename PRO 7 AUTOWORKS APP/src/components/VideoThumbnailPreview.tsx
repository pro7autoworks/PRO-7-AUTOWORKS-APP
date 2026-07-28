import React, { useState, useEffect, useRef } from "react";
import { Video } from "lucide-react";

/**
 * Helper to convert Base64 data URLs to Blob URLs so iOS Safari / Mobile browsers
 * can hardware-decode video frames without memory or canvas security taints.
 */
export function getBlobUrlFromDataUrl(dataUrl: string): string {
  if (!dataUrl) return "";
  if (!dataUrl.startsWith("data:")) return dataUrl;

  try {
    const parts = dataUrl.split(",");
    if (parts.length < 2) return dataUrl;

    const meta = parts[0]; // e.g. "data:video/mp4;codecs=avc1;base64"
    let mime = "video/mp4";
    const mimeMatch = meta.match(/data:([^;]+)/);
    if (mimeMatch && mimeMatch[1]) {
      mime = mimeMatch[1].split(";")[0]; // strip codecs parameter
    }

    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    const blob = new Blob([u8arr], { type: mime });
    return URL.createObjectURL(blob);
  } catch (err) {
    console.warn("Failed to convert dataUrl to Blob URL:", err);
    return dataUrl;
  }
}

/**
 * Checks if a canvas context contains a pitch-black / blank video frame.
 */
export function isCanvasBlack(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    if (!data || data.length === 0) return true;

    let totalBrightness = 0;
    let validPixelCount = 0;
    const step = Math.max(1, Math.floor(data.length / (4 * 80)));

    for (let i = 0; i < data.length; i += 4 * step) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a > 10) {
        validPixelCount++;
        totalBrightness += (r + g + b) / 3;
      }
    }

    if (validPixelCount < 5) return true;
    const avg = totalBrightness / validPixelCount;
    return avg < 2; // RGB average brightness < 2 out of 255 is pitch black
  } catch (e) {
    return false;
  }
}

/**
 * Asynchronously checks if a Base64 / URL image is pitch black.
 */
export function isBase64ImageBlack(dataUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== "string" || dataUrl.length < 100) {
      return resolve(true);
    }
    // Generated fallback posters are vibrant posters and definitely not black
    if (dataUrl.includes("VIDEO RECORDING")) {
      return resolve(false);
    }

    const img = new Image();
    if (dataUrl.startsWith("http://") || dataUrl.startsWith("https://")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      try {
        const w = img.width || 160;
        const h = img.height || 120;
        if (w <= 0 || h <= 0) return resolve(true);

        const canvas = document.createElement("canvas");
        canvas.width = Math.min(w, 160);
        canvas.height = Math.round((canvas.width / w) * h);
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(false);

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const black = isCanvasBlack(ctx, canvas.width, canvas.height);
        resolve(black);
      } catch (e) {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
}

/**
 * Validates whether a stored thumbnail string is a usable thumbnail.
 */
export function isValidRealThumbnail(t?: string): boolean {
  if (!t || typeof t !== "string" || t.length < 100) return false;
  if (t.includes("RECORDING") || t.includes("POSTER")) return false;
  return true;
}

/**
 * Generates a vibrant high-contrast video poster canvas image Data URL.
 */
export function generateFallbackPoster(): string {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // Vibrant deep blue to violet background gradient
    const grad = ctx.createLinearGradient(0, 0, 320, 240);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(0.5, "#0f172a");
    grad.addColorStop(1, "#311b92");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 320, 240);

    // Subtle decorative grid
    ctx.strokeStyle = "rgba(245, 158, 11, 0.2)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 320; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 240);
      ctx.stroke();
    }
    for (let y = 0; y < 240; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(320, y);
      ctx.stroke();
    }

    // Glowing circle behind play icon
    ctx.fillStyle = "rgba(245, 158, 11, 0.25)";
    ctx.beginPath();
    ctx.arc(160, 105, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f59e0b"; // Amber-500
    ctx.beginPath();
    ctx.arc(160, 105, 32, 0, Math.PI * 2);
    ctx.fill();

    // White play triangle
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(153, 91);
    ctx.lineTo(175, 105);
    ctx.lineTo(153, 119);
    ctx.closePath();
    ctx.fill();

    // Text badge
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("HD VIDEO RECORDING", 160, 172);

    return canvas.toDataURL("image/jpeg", 0.85);
  } catch (e) {
    return "";
  }
}

/**
 * Extract a real non-black frame directly from a video URL using an offscreen video element.
 */
export function generateVideoThumbnail(videoSrc: string): Promise<string> {
  return new Promise((resolve) => {
    if (!videoSrc) return resolve(generateFallbackPoster());

    const cleanSrc = videoSrc.startsWith("data:") ? getBlobUrlFromDataUrl(videoSrc) : videoSrc;

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    if (cleanSrc.startsWith("http://") || cleanSrc.startsWith("https://")) {
      video.crossOrigin = "anonymous";
    }

    // Must have non-zero dimension so GPU video decoder allocates frame buffer
    video.style.position = "fixed";
    video.style.top = "-9999px";
    video.style.left = "-9999px";
    video.style.width = "320px";
    video.style.height = "240px";
    video.style.opacity = "0.01";
    video.style.pointerEvents = "none";
    video.style.zIndex = "-100";

    document.body.appendChild(video);

    let resolved = false;
    let attemptIndex = 0;
    const timestamps = [0.2, 0.6, 1.2, 0.0, 2.0];

    const cleanup = () => {
      try {
        video.pause();
        if (document.body.contains(video)) {
          document.body.removeChild(video);
        }
      } catch (e) {}
    };

    const tryCaptureFrame = (): boolean => {
      if (resolved) return true;
      try {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw > 0 && vh > 0) {
          const canvas = document.createElement("canvas");
          const targetW = Math.min(vw, 480);
          const targetH = Math.round((targetW / vw) * vh);
          canvas.width = targetW;
          canvas.height = targetH;

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, targetW, targetH);
            if (!isCanvasBlack(ctx, targetW, targetH)) {
              const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
              if (dataUrl && dataUrl.length > 300) {
                resolved = true;
                cleanup();
                resolve(dataUrl);
                return true;
              }
            }
          }
        }
      } catch (err) {
        console.warn("Canvas video thumbnail capture error:", err);
      }
      return false;
    };

    const nextSeek = () => {
      if (resolved) return;
      if (attemptIndex >= timestamps.length) {
        resolved = true;
        cleanup();
        resolve(generateFallbackPoster());
        return;
      }

      const targetTime = timestamps[attemptIndex];
      attemptIndex++;

      try {
        if (video.duration && !isNaN(video.duration)) {
          video.currentTime = Math.min(targetTime, Math.max(0, video.duration - 0.1));
        } else {
          video.currentTime = targetTime;
        }
      } catch (e) {}

      // Play briefly to force hardware video decoder to render frame
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setTimeout(() => {
              if (!tryCaptureFrame()) {
                video.pause();
                nextSeek();
              }
            }, 80);
          })
          .catch(() => {
            if (!tryCaptureFrame()) {
              nextSeek();
            }
          });
      } else {
        setTimeout(() => {
          if (!tryCaptureFrame()) {
            nextSeek();
          }
        }, 80);
      }
    };

    video.onloadedmetadata = () => {
      nextSeek();
    };

    video.onseeked = () => {
      if (!resolved) {
        if (!tryCaptureFrame()) {
          setTimeout(nextSeek, 60);
        }
      }
    };

    video.onerror = () => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(generateFallbackPoster());
      }
    };

    video.src = cleanSrc;
    video.load();

    setTimeout(() => {
      if (!resolved) {
        if (!tryCaptureFrame()) {
          resolved = true;
          cleanup();
          resolve(generateFallbackPoster());
        }
      }
    }, 3000);
  });
}

interface VideoThumbnailPreviewProps {
  videoUrl: string;
  videoThumbnail?: string;
  className?: string;
  onThumbnailGenerated?: (thumb: string) => void;
}

export const VideoThumbnailPreview: React.FC<VideoThumbnailPreviewProps> = ({
  videoUrl,
  videoThumbnail,
  className = "w-full h-full object-cover",
  onThumbnailGenerated,
}) => {
  // Initialize state with valid real thumbnail if available
  const [thumb, setThumb] = useState<string>(() => {
    if (isValidRealThumbnail(videoThumbnail)) return videoThumbnail!;
    return "";
  });

  const [stableSrcUrl, setStableSrcUrl] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Manage stable object URL for video player
  useEffect(() => {
    if (!videoUrl) {
      setStableSrcUrl("");
      return;
    }
    let createdBlobUrl = "";
    if (videoUrl.startsWith("data:")) {
      createdBlobUrl = getBlobUrlFromDataUrl(videoUrl);
      setStableSrcUrl(createdBlobUrl);
    } else {
      setStableSrcUrl(videoUrl);
    }

    return () => {
      if (createdBlobUrl && createdBlobUrl.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(createdBlobUrl);
        } catch (e) {}
      }
    };
  }, [videoUrl]);

  useEffect(() => {
    let isMounted = true;

    const evaluateAndLoad = async () => {
      // 1. Check if provided videoThumbnail exists and is non-black
      if (isValidRealThumbnail(videoThumbnail)) {
        const isBlack = await isBase64ImageBlack(videoThumbnail!);
        if (isMounted && !isBlack) {
          setThumb(videoThumbnail!);
          return;
        }
      }

      if (!videoUrl) {
        if (isMounted) setThumb("");
        return;
      }

      // 2. Extract a fresh frame from the video URL
      const cleanUrl = stableSrcUrl || (videoUrl.startsWith("data:") ? getBlobUrlFromDataUrl(videoUrl) : videoUrl);
      const generated = await generateVideoThumbnail(cleanUrl);

      if (isMounted) {
        if (generated && isValidRealThumbnail(generated)) {
          setThumb(generated);
          if (onThumbnailGenerated && generated !== videoThumbnail) {
            onThumbnailGenerated(generated);
          }
        }
      }
    };

    evaluateAndLoad();

    return () => {
      isMounted = false;
    };
  }, [videoUrl, videoThumbnail, stableSrcUrl]);

  const captureFrameFromInlineVideo = () => {
    if (!videoRef.current) return;

    try {
      const vid = videoRef.current;
      if (vid.videoWidth > 0 && vid.videoHeight > 0) {
        const canvas = document.createElement("canvas");
        const vw = vid.videoWidth;
        const vh = vid.videoHeight;
        canvas.width = Math.min(vw, 480);
        canvas.height = Math.round((canvas.width / vw) * vh);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          if (!isCanvasBlack(ctx, canvas.width, canvas.height)) {
            const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
            if (isValidRealThumbnail(dataUrl)) {
              setThumb(dataUrl);
              if (onThumbnailGenerated) {
                onThumbnailGenerated(dataUrl);
              }
            }
          }
        }
      }
    } catch (e) {
      console.warn("Inline video frame capture error:", e);
    }
  };

  // If a valid captured image thumbnail exists, render the <img> tag directly
  if (thumb) {
    return (
      <img
        src={thumb}
        alt="Video Thumbnail"
        className={className}
      />
    );
  }

  const videoSrcWithFragment = stableSrcUrl
    ? (stableSrcUrl.includes("#t=") ? stableSrcUrl : `${stableSrcUrl}#t=0.5`)
    : "";

  return (
    <div className={`relative w-full h-full bg-zinc-900 overflow-hidden flex items-center justify-center ${className}`}>
      {videoSrcWithFragment ? (
        <video
          ref={videoRef}
          src={videoSrcWithFragment}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onLoadedData={captureFrameFromInlineVideo}
          onLoadedMetadata={captureFrameFromInlineVideo}
          onTimeUpdate={captureFrameFromInlineVideo}
          onSeeked={captureFrameFromInlineVideo}
          onPlay={captureFrameFromInlineVideo}
          onPlaying={captureFrameFromInlineVideo}
          onCanPlay={captureFrameFromInlineVideo}
          className="w-full h-full object-cover pointer-events-none"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-zinc-500">
          <Video className="w-5 h-5 text-amber-500 mb-1" />
          <span className="text-[9px] font-mono font-bold text-amber-400">HD VIDEO</span>
        </div>
      )}
    </div>
  );
};
