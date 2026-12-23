import { useEffect, useState } from "react";
import { CalendarDays, Camera, CameraOff, ChevronDown, Video, VideoOff } from "lucide-react";
import { CompanionSupport } from "./CompanionSupport";
import type { SupportView } from "./CompanionSupport";
import type { Hospital } from "./HospitalContact";
import { companionStepLabels } from "./companionSession";
import type { CompanionStep } from "./companionSession";
import { useCamera } from "./useCamera";
import { VoiceEntry } from "./VoiceEntry";
import type { VoiceCommand } from "./VoiceEntry";
import "./companion.css";

function supportView(step?: CompanionStep): SupportView {
  if (step === "next") return "next";
  if (step === "quiet") return "quiet";
  return "overview";
}

export function CompanionPage({ taskTitle, resumeAt, bookmark, hospital, onSetHospital, onStep, onMedicalContact, onPause, onEnd, onVoiceCommand }: {
  taskTitle?: string; resumeAt?: CompanionStep; bookmark?: CompanionStep; onStep: (step: CompanionStep) => void;
  hospital?: Hospital & { href: string }; onSetHospital: () => void;
  onMedicalContact?: () => void; onPause: () => void; onEnd: () => void; onVoiceCommand: (command: VoiceCommand) => string;
}) {
  const [view, setView] = useState(() => supportView(resumeAt));
  const [toolsOpen, setToolsOpen] = useState(resumeAt === "camera");
  const camera = useCamera();

  function changeView(next: SupportView) {
    camera.stop();
    setToolsOpen(false);
    setView(next);
    if (next !== "unwell") onStep(next);
    window.requestAnimationFrame(() => document.getElementById("care-support-heading")?.focus());
  }

  useEffect(() => {
    if (!resumeAt || resumeAt === "overview") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(resumeAt === "camera" ? "camera-heading" : "care-support-heading")?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [resumeAt]);

  return <div className="care-companion">
    <header className="care-heading">
      <h1 id="page-title" tabIndex={-1}>采样陪伴</h1>
    </header>

    <CompanionSupport view={view} onView={changeView} hospital={hospital} onAddHospital={onSetHospital} onEditHospital={onSetHospital}
      onDial={camera.stop} onAppointmentContact={onMedicalContact} />

    {view === "overview" && taskTitle && <div className="care-task">
      <CalendarDays size={19} aria-hidden="true" />
      <span>当前任务</span>
      <strong>{taskTitle}</strong>
    </div>}

    {view === "overview" && bookmark && bookmark !== "overview" && !resumeAt && !(bookmark === "camera" && toolsOpen) && <button type="button" className="btn btn-outline care-resume" onClick={() => {
      if (bookmark === "camera") {
        setToolsOpen(true);
        window.requestAnimationFrame(() => document.getElementById("camera-heading")?.focus());
      } else changeView(supportView(bookmark));
    }}>继续{companionStepLabels[bookmark]}</button>}

    {view === "overview" && <div className="care-tools">
      <button type="button" className="btn btn-outline care-tools-toggle" aria-expanded={toolsOpen} aria-controls="care-tools-panel" onClick={() => {
        if (toolsOpen) camera.stop();
        setToolsOpen(!toolsOpen);
      }}>语音助手和摄像头<ChevronDown size={19} aria-hidden="true" /></button>
      <div className="care-media" id="care-tools-panel" hidden={!toolsOpen}>
        {toolsOpen && <><VoiceEntry available contactAvailable={!!onMedicalContact} onFallback={() => changeView("quiet")} onCommand={(command) => {
          if (command !== "schedule") camera.stop();
          return onVoiceCommand(command);
        }} />
        <section className="care-card care-camera" aria-labelledby="camera-heading">
          <div className="care-card-head">
            <span className="care-card-icon"><Camera size={23} aria-hidden="true" /></span>
            <h2 id="camera-heading" tabIndex={-1}>摄像头</h2>
          </div>
          <p className="care-card-intro">开启后可在这里查看实时画面。采安不会录像、保存或上传画面。</p>
          <div className="care-camera-actions">
            <button type="button" className="btn btn-outline" onClick={camera.status === "on" || camera.status === "requesting" ? camera.stop : () => { onStep("camera"); void camera.start(); }}>
              {camera.status === "on" || camera.status === "requesting" ? <VideoOff size={19} aria-hidden="true" /> : <Video size={19} aria-hidden="true" />}
              {camera.status === "on" ? "关闭摄像头" : camera.status === "requesting" ? "取消开启" : camera.status === "error" ? "重试开启" : "开启摄像头"}
            </button>
          </div>
          <div className="care-camera-preview" data-state={camera.status}>
            <video ref={camera.videoRef} muted playsInline autoPlay aria-label="本机摄像头画面" aria-hidden={camera.status !== "on"} />
            <span className="care-camera-status" role="status" aria-atomic="true">
              {camera.status !== "on" && <CameraOff size={19} aria-hidden="true" />}
              {camera.status === "on" ? "预览中" : camera.status === "requesting" ? "正在开启摄像头…" : "摄像头已关闭"}
            </span>
          </div>
          {camera.error && <p className="care-camera-error" role="alert">{camera.error}</p>}
        </section></>}
      </div>
    </div>}

    <div className="care-session-actions">
      <button type="button" className="btn btn-text" onClick={() => { camera.stop(); onPause(); }}>稍后继续</button>
      <button type="button" className="btn btn-text" onClick={() => { camera.stop(); onEnd(); }}>结束陪伴</button>
    </div>
  </div>;
}
