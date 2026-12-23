export type VoiceCommand = "schedule" | "pause" | "contact";

type VoiceResult = {
  isFinal: boolean;
  0?: { transcript: string };
};

export interface LocalRecognition extends EventTarget {
  processLocally: boolean;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: Event & { resultIndex: number; results: ArrayLike<VoiceResult> }) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

type LocalOptions = { langs: string[]; processLocally: true };

type RecognitionConstructor = {
  new (): LocalRecognition;
  available(options: LocalOptions): Promise<string>;
  install?(options: LocalOptions): Promise<boolean>;
};

export const speechLanguage = "zh-CN";
export const localVoiceOptions = (): LocalOptions => ({ langs: [speechLanguage], processLocally: true });

export function localRecognitionConstructor(): RecognitionConstructor | undefined {
  if (!window.isSecureContext) return;
  const speech = window as Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return [speech.SpeechRecognition, speech.webkitSpeechRecognition].find((candidate) =>
    typeof candidate === "function" && typeof candidate.available === "function" && "processLocally" in candidate.prototype);
}

export function matchVoiceCommand(transcript: string): VoiceCommand | undefined {
  const phrase = transcript.normalize("NFKC").replace(/[\p{P}\p{Z}\s]/gu, "");
  if (/^(今天几点|今天是几点|今天什么时间采样|今天几点采样|今天的安排|查看安排|查看今天的安排|今天有什么安排|查看采样安排|采样几点开始)$/.test(phrase)) return "schedule";
  if (/^(稍后继续|我想稍后再做|先暂停|暂停陪伴|先休息一会儿|稍后再做)$/.test(phrase)) return "pause";
  if (/^(联系医护人员|帮我联系医护人员|帮我找联系人|打开联系方式|帮我打开联系方式|查看医护电话|找采样联系人)$/.test(phrase)) return "contact";
}

export function voiceErrorMessage(error: string) {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "请在浏览器的站点权限里允许使用麦克风。";
    case "language-not-supported":
      return "设备上没有可用的普通话语音包。";
    case "audio-capture":
      return "麦克风暂时无法使用。";
    case "no-speech":
      return "没听清。你可以再说一次，或使用下方按钮。";
    default:
      return "这次没能识别语音。你可以使用下方按钮。";
  }
}
