export type CompanionStep = 'overview' | 'feelings' | 'rest' | 'camera';

export interface CompanionSession {
  taskId?: number;
  step: CompanionStep;
}

export const companionStorageKey = 'caian.homecare.v2.companion';
export const companionStepLabels: Record<CompanionStep, string> = {
  overview: '采样陪伴',
  feelings: '感受选择',
  rest: '休息一下',
  camera: '摄像头预览',
};

export function readCompanion(): CompanionSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(companionStorageKey) ?? 'null');
    if (!value || !Object.hasOwn(companionStepLabels, value.step) ||
      (value.taskId !== undefined && !Number.isSafeInteger(value.taskId))) return null;
    return { taskId: value.taskId, step: value.step };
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
