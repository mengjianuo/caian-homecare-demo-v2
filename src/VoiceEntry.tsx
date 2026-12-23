import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Mic, MicOff } from "lucide-react";
import { localRecognitionConstructor, localVoiceOptions, matchVoiceCommand, speechLanguage, voiceErrorMessage } from "./localVoice";
import type { LocalRecognition, VoiceCommand } from "./localVoice";
import { Dialog } from "./ui";
import "./voice.css";

export type { VoiceCommand } from "./localVoice";

type Capability = "checking" | "ready" | "downloadable" | "installing" | "missing-pack" | "unsupported";
type Listening = "idle" | "starting" | "listening";
type FollowUp = VoiceCommand | "feelings";

const statuses: Record<Exclude<Capability, "ready">, string> = {
  checking: "正在检查本机语音…",
  downloadable: "启用后，语音在此设备上识别。首次使用可能需要下载普通话语音包。",
  installing: "正在准备普通话语音包…",
  "missing-pack": "设备上没有可用的普通话语音包。你可以使用下方按钮。",
  unsupported: "当前浏览器无法使用本机语音。你可以使用下方按钮。",
};

export function VoiceEntry({ onFallback, onCommand, available, contactAvailable }: {
  onFallback: () => void;
  onCommand: (command: VoiceCommand) => string;
  available: boolean;
  contactAvailable: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [capability, setCapability] = useState<Capability>("checking");
  const [listening, setListening] = useState<Listening>("idle");
  const [feedback, setFeedback] = useState("");
  const deferred = useRef<FollowUp | null>(null);
  const active = useRef<LocalRecognition | null>(null);
  const timeout = useRef<number | undefined>(undefined);
  const capabilityAttempt = useRef(0);
  const commandHandler = useRef(onCommand);
  const commandAvailability = useRef({ available, contactAvailable });

  useEffect(() => {
    commandHandler.current = onCommand;
    commandAvailability.current = { available, contactAvailable };
  }, [onCommand, available, contactAvailable]);

  const release = useCallback(() => {
    window.clearTimeout(timeout.current);
    timeout.current = undefined;
    const instance = active.current;
    active.current = null;
    if (!instance) return;
    instance.onstart = null;
    instance.onresult = null;
    instance.onerror = null;
    instance.onend = null;
    try { instance.abort(); } catch { return; }
  }, []);

  const stop = useCallback(() => {
    release();
    setListening("idle");
  }, [release]);

  useEffect(() => {
    if (!open) return;
    const attempt = ++capabilityAttempt.current;
    async function check() {
      const Recognizer = localRecognitionConstructor();
      if (!Recognizer) { setCapability("unsupported"); return; }
      try {
        const state = await Recognizer.available(localVoiceOptions());
        if (attempt !== capabilityAttempt.current) return;
        setCapability(state === "available" ? "ready" : state === "unavailable" ? "unsupported"
          : typeof Recognizer.install === "function" ? "downloadable" : "missing-pack");
      } catch {
        if (attempt === capabilityAttempt.current) setCapability("unsupported");
      }
    }
    function whenHidden() { if (document.hidden) stop(); }
    document.addEventListener("visibilitychange", whenHidden);
    window.addEventListener("pagehide", stop);
    void check();
    return () => {
      capabilityAttempt.current++;
      document.removeEventListener("visibilitychange", whenHidden);
      window.removeEventListener("pagehide", stop);
      release();
    };
  }, [open, release, stop]);

  useEffect(() => {
    if (open || !deferred.current) return;
    const next = deferred.current;
    deferred.current = null;
    if (next === "feelings") onFallback();
    else onCommand(next);
  }, [open, onFallback, onCommand]);

  function showVoice() {
    setCapability("checking");
    setFeedback("");
    setOpen(true);
  }

  function dismiss() {
    capabilityAttempt.current++;
    stop();
    setOpen(false);
  }

  function followUp(next: FollowUp) {
    deferred.current = next;
    dismiss();
  }

  function runCommand(command: VoiceCommand) {
    stop();
    if (command === "schedule") {
      setFeedback(commandHandler.current(command));
    } else if (command === "pause" && !commandAvailability.current.available) {
      setFeedback("现在没有需要暂停的陪伴。");
    } else if (command === "contact" && !commandAvailability.current.contactAvailable) {
      setFeedback("当前任务没有可拨打的号码，可在任务详情中查看联系方法。");
    } else {
      followUp(command);
    }
  }

  async function enableLocalVoice() {
    if (capability !== "downloadable") return;
    const Recognizer = localRecognitionConstructor();
    if (!Recognizer?.install) { setCapability("unsupported"); return; }
    const attempt = ++capabilityAttempt.current;
    setCapability("installing");
    setFeedback("");
    try {
      const ready = await Recognizer.install(localVoiceOptions());
      if (attempt !== capabilityAttempt.current) return;
      setCapability(ready ? "ready" : "downloadable");
      if (!ready) setFeedback("普通话语音包暂时无法启用。你可以稍后重试，或使用下方按钮。");
    } catch {
      if (attempt !== capabilityAttempt.current) return;
      setCapability("downloadable");
      setFeedback("普通话语音包暂时无法启用。你可以稍后重试，或使用下方按钮。");
    }
  }

  function startListening() {
    if (capability !== "ready" || active.current || document.hidden) return;
    const Recognizer = localRecognitionConstructor();
    if (!Recognizer) { setCapability("unsupported"); return; }
    setFeedback("");
    try {
      const instance = new Recognizer();
      instance.processLocally = true;
      if (instance.processLocally !== true) { setCapability("unsupported"); return; }
      instance.lang = speechLanguage;
      instance.continuous = false;
      instance.interimResults = false;
      instance.maxAlternatives = 1;
      active.current = instance;
      setListening("starting");
      const isActive = () => active.current === instance;
      const waitForSpeech = (millis: number) => {
        window.clearTimeout(timeout.current);
        timeout.current = window.setTimeout(() => {
          if (!isActive()) return;
          stop();
          setFeedback(voiceErrorMessage("no-speech"));
        }, millis);
      };
      instance.onstart = () => {
        if (!isActive()) return;
        setListening("listening");
        waitForSpeech(12_000);
      };
      instance.onresult = (event) => {
        if (!isActive()) return;
        const result = event.results[event.resultIndex];
        if (!result?.isFinal) return;
        const command = matchVoiceCommand(result[0]?.transcript ?? "");
        if (command) runCommand(command);
        else { stop(); setFeedback("没听懂这句话。请按页面上的提示再说一次，或使用下方按钮。"); }
      };
      instance.onerror = (event) => {
        if (!isActive()) return;
        stop();
        if (event.error !== "aborted") setFeedback(voiceErrorMessage(event.error));
      };
      instance.onend = () => {
        if (!isActive()) return;
        stop();
        setFeedback(voiceErrorMessage("no-speech"));
      };
      waitForSpeech(25_000);
      instance.start();
    } catch (error) {
      stop();
      const denied = error instanceof DOMException && ["NotAllowedError", "SecurityError"].includes(error.name);
      setFeedback(voiceErrorMessage(denied ? "not-allowed" : "other"));
    }
  }

  const example = available ? "、「稍后继续」" : "";
  const contactExample = contactAvailable ? "、「帮我找联系人」" : "";

  return <div className="voice-entry">
    <button type="button" className="care-card voice-entry-button" aria-haspopup="dialog" onClick={showVoice}>
      <span className="care-card-icon"><Mic size={23} aria-hidden="true" /></span>
      <span>语音助手</span><ChevronRight size={19} aria-hidden="true" />
    </button>
    {open && <Dialog title="语音助手" close={dismiss}>
      {capability === "ready" ? <div className="voice-controls">
        <p>你可以说「今天几点」{example}{contactExample}。</p>
        <button type="button" className="btn btn-primary" onClick={listening === "idle" ? startListening : stop}>
          {listening === "idle" ? <><Mic size={19} aria-hidden="true" />开始说话</> : <><MicOff size={19} aria-hidden="true" />停止收音</>}
        </button>
      </div> : <div className="voice-controls">
        <p role="status" className="voice-capability">{statuses[capability]}</p>
        {capability === "downloadable" && <button type="button" className="btn btn-outline" onClick={() => void enableLocalVoice()}>启用本机语音</button>}
      </div>}
      <div className="voice-feedback" role="status" aria-atomic="true">
        {listening === "starting" ? "正在开启麦克风…" : listening === "listening" ? "请说话" : feedback}
      </div>
      <div className="voice-alternatives" role="group" aria-label="快捷操作">
        <button type="button" className="btn btn-outline" onClick={() => runCommand("schedule")}>查看安排</button>
        {available && <button type="button" className="btn btn-outline" onClick={() => runCommand("pause")}>稍后继续</button>}
        {contactAvailable && <button type="button" className="btn btn-outline" onClick={() => runCommand("contact")}>联系医护人员</button>}
      </div>
      <button type="button" className="btn btn-text voice-feelings" onClick={() => followUp("feelings")}>选择现在的感受</button>
    </Dialog>}
  </div>;
}
