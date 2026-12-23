export type CompanionStep = 'overview' | 'quiet' | 'next' | 'camera';

export interface CompanionSession {
  taskId?: number;
  step: CompanionStep;
}

export const companionStorageKey = 'caian.homecare.v2.companion';
export const companionStepLabels: Record<CompanionStep, string> = {
  overview: '采样陪伴',
  quiet: '休息页',
  next: '下一步怎么做',
  camera: '摄像头预览',
};

export function readCompanion(): CompanionSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(companionStorageKey) ?? 'null');
    const step = value?.step === 'feelings' || value?.step === 'rest' ? 'quiet' : value?.step;
    if (!value || !Object.hasOwn(companionStepLabels, step) ||
      (value.taskId !== undefined && !Number.isSafeInteger(value.taskId))) return null;
    return { taskId: value.taskId, step };
  } catch {
    return null;
  }
}

export function saveCompanion(value: CompanionSession | null) {
  try {
    if (value) localStorage.setItem(companionStorageKey, JSON.stringify(value));
    else localStorage.removeItem(companionStorageKey);
  } catch {
    return;
  }
}
