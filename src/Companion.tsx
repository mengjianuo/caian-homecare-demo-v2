import { useEffect, useState } from "react";
import {
  CalendarDays, Camera, CameraOff, Check, Coffee, HeartHandshake,
  Leaf, Pause, Phone, Play, Smile, Timer, Video, VideoOff,
} from "lucide-react";
import { companionStepLabels } from "./companionSession";
import type { CompanionStep } from "./companionSession";
import { useCamera } from "./useCamera";
import { VoiceEntry } from "./VoiceEntry";
import type { VoiceCommand } from "./VoiceEntry";
import "./companion.css";

const exercises = [
  { label: "准备好了", icon: Smile, title: "按自己的节奏来", text: "先看看手边的安排。准备好了，再继续下一步。" },
  { label: "有点紧张", icon: HeartHandshake, title: "可以先停一停", text: "找个舒服的位置坐一会儿。身边有人时，也可以请对方陪陪你。" },
  { label: "想歇一会儿", icon: Coffee, title: "给自己一点时间", text: "先放下手边的事。等你愿意，再继续。" },
] as const;

const restDuration = 30_000;

export function CompanionPage({ taskTitle, resumeAt, bookmark, onStep, onMedicalContact, onPause, onEnd, onVoiceCommand }: {
  taskTitle?: string; resumeAt?: CompanionStep; bookmark?: CompanionStep; onStep: (step: CompanionStep) => void;
  onMedicalContact?: () => void; onPause: () => void; onEnd: () => void; onVoiceCommand: (command: VoiceCommand) => string;
}) {
  const [selected, setSelected] = useState<number | null>(resumeAt === "rest" ? 2 : null);
  const camera = useCamera();
  const exercise = selected === null ? null : exercises[selected];
  const focusStep = (step: CompanionStep) => {
    document.getElementById(step === "camera" ? "camera-heading" : step === "overview" ? "page-title" : "care-feelings-heading")?.focus();
  };

  useEffect(() => {
    if (!resumeAt || resumeAt === "overview") return;
    const frame = window.requestAnimationFrame(() => focusStep(resumeAt));
    return () => window.cancelAnimationFrame(frame);
  }, [resumeAt]);

  return <div className="care-companion">
    <header className="care-heading">
      <div>
        <h1 id="page-title" tabIndex={-1}>采样陪伴</h1>
        <p>准备好了再继续，按自己的节奏来。</p>
      </div>
      <div className="care-session-actions">
        <button type="button" className="btn btn-outline" onClick={() => { camera.stop(); onPause(); }}>稍后继续</button>
        <button type="button" className="btn btn-outline" onClick={() => { camera.stop(); onEnd(); }}>结束陪伴</button>
      </div>
    </header>

    {onMedicalContact && <button type="button" className="btn care-medical-link" aria-haspopup="dialog" onClick={() => { camera.stop(); onMedicalContact(); }}>
      <Phone size={21} aria-hidden="true" />联系医护人员
    </button>}

    {taskTitle && <div className="care-task">
      <CalendarDays size={19} aria-hidden="true" />
      <span>当前任务</span>
      <strong>{taskTitle}</strong>
    </div>}

    {bookmark && bookmark !== "overview" && !resumeAt && <button type="button" className="btn btn-outline care-resume" onClick={() => {
      if (bookmark === "rest") setSelected(2);
      focusStep(bookmark);
    }}>继续{companionStepLabels[bookmark]}</button>}

    <div className="care-grid">
      <div className="care-media">
        <VoiceEntry available contactAvailable={!!onMedicalContact} onFallback={() => focusStep("feelings")} onCommand={(command) => {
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
        </section>
      </div>
      <section className="care-card" aria-labelledby="care-feelings-heading">
        <div className="care-card-head">
          <span className="care-card-icon"><HeartHandshake size={23} aria-hidden="true" /></span>
          <h2 id="care-feelings-heading" tabIndex={-1}>现在感觉怎么样？</h2>
        </div>
        <div className="care-feelings" aria-label="现在的感受" role="group">
          {exercises.map(({ label, icon: Icon }, i) => <button type="button" key={label} aria-pressed={selected === i} onClick={() => { setSelected(i); onStep(i === 2 ? "rest" : "feelings"); }}>
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
            {selected === i && <Check className="care-feeling-check" size={18} aria-hidden="true" />}
          </button>)}
        </div>
        <div className="care-response" role="status" aria-atomic="true">
          {exercise && <><strong>{exercise.title}</strong><p>{exercise.text}</p></>}
        </div>
        {selected === 2 && <details className="care-rest"><summary>设置休息提醒</summary><RestTimer /></details>}
      </section>
    </div>
  </div>;
}

function RestTimer() {
  const [remaining, setRemaining] = useState(restDuration);
  const [finishAt, setFinishAt] = useState<number | null>(null);
  const seconds = Math.ceil(remaining / 1_000);

  useEffect(() => {
    if (finishAt === null) return;
    const pauseOnHide = () => {
      if (!document.hidden) return;
      setRemaining(Math.max(0, finishAt - Date.now()));
      setFinishAt(null);
    };
    const tick = window.setInterval(() => {
      const left = Math.max(0, finishAt - Date.now());
      setRemaining(left);
      if (left === 0) setFinishAt(null);
    }, 200);
    document.addEventListener("visibilitychange", pauseOnHide);
    return () => { window.clearInterval(tick); document.removeEventListener("visibilitychange", pauseOnHide); };
  }, [finishAt]);

  function toggleTimer() {
    if (finishAt !== null) {
      setRemaining(Math.max(0, finishAt - Date.now()));
      setFinishAt(null);
      return;
    }
    const duration = remaining || restDuration;
    setRemaining(duration);
    setFinishAt(Date.now() + duration);
  }

  function resetTimer() {
    setFinishAt(null);
    setRemaining(restDuration);
  }

  return <section className="care-rest-body" aria-label="休息计时">
    <div className="care-rest-label">
      <span><Leaf size={19} aria-hidden="true" />30 秒提醒</span>
      <span className="care-rest-time"><Timer size={17} aria-hidden="true" />00:{String(seconds).padStart(2, "0")}</span>
    </div>
    <div className="care-rest-actions">
      <button type="button" className="btn btn-outline" onClick={toggleTimer}>
        {finishAt !== null ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
        {finishAt !== null ? "暂停" : remaining === 0 ? "再休息一次" : remaining < restDuration ? "继续计时" : "开始计时"}
      </button>
      {(remaining !== restDuration || finishAt !== null) && <button type="button" className="btn btn-outline" onClick={resetTimer}>重置</button>}
    </div>
    <div className="care-rest-status" role="status">{remaining === 0 && "时间到了，想多休息一会儿也可以。"}</div>
  </section>;
}
