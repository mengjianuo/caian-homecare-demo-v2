import { useCallback, useEffect, useRef, useState } from "react";

type CameraStatus = "idle" | "requesting" | "on" | "error";

function cameraError(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "摄像头权限未开启。请在浏览器的站点设置中允许后重试。";
    case "NotFoundError":
    case "OverconstrainedError":
      return "未找到摄像头。连接摄像头后再试。";
    case "NotReadableError":
    case "AbortError":
      return "摄像头暂时不可用。请关闭可能正在使用摄像头的应用后重试。";
    default:
      return "暂时无法打开摄像头，请重试。";
  }
}

export function useCamera() {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attemptRef = useRef(0);
  const requesting = useRef(false);

  const release = useCallback(() => {
    attemptRef.current += 1;
    requesting.current = false;
    if (videoRef.current) videoRef.current.srcObject = null;
    streamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    release();
    setError("");
    setStatus("idle");
  }, [release]);

  useEffect(() => {
    function onVisibilityChange() {
      if (document.hidden && (streamRef.current || requesting.current)) stop();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", stop);
      release();
    };
  }, [release, stop]);

  async function start() {
    release();
    setError("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setError("当前页面无法访问摄像头。请用支持摄像头的浏览器打开安全链接。");
      return;
    }

    const attempt = attemptRef.current;
    requesting.current = true;
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "user" } },
      });
      if (attempt !== attemptRef.current || document.hidden || !videoRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        if (attempt === attemptRef.current) stop();
        return;
      }

      const preview = videoRef.current;
      streamRef.current = stream;
      stream.getVideoTracks().forEach((track) => {
        track.onended = () => {
          if (stream !== streamRef.current) return;
          release();
          setStatus("error");
          setError("摄像头已断开。检查连接后可以重新开启。");
        };
      });
      preview.srcObject = stream;
      try {
        await preview.play();
      } catch {
        if (attempt !== attemptRef.current) return;
        release();
        setStatus("error");
        setError("画面暂时无法显示，请重新开启摄像头。");
        return;
      }
      if (attempt === attemptRef.current) {
        requesting.current = false;
        setStatus("on");
      }
    } catch (cause) {
      if (attempt !== attemptRef.current) return;
      release();
      setStatus("error");
      setError(cameraError(cause));
    }
  }

  return { status, error, videoRef, start, stop };
}
