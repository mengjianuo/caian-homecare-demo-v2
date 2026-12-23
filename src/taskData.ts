export type TaskStatus = '待进行' | '进行中' | '已完成';

export interface Task {
  id: number;
  title: string;
  kind: string;
  date: string;
  time: string;
  status: TaskStatus;
  note: string;
  serviceMode?: string;
  provider?: string;
  phone?: string;
  location?: string;
  completedAt?: number;
}

export type TaskFields = Pick<Task, 'title' | 'kind' | 'date' | 'time' | 'note' | 'serviceMode' | 'provider' | 'phone' | 'location'>;

export const storageKey = 'caian.homecare.v2.tasks';
export const taskKinds = ['常规采样', '定期复查', '其他安排'];
export const serviceModes = ['医护上门', '到机构采样', '送交样本', '其他方式'];

export function phoneHref(phone?: string) {
  const value = phone?.trim();
  if (!value || !/^\+?[0-9() -]+$/.test(value)) return undefined;
  const number = value.replace(/[() -]/g, '');
  return /^\+?\d{5,15}$/.test(number) ? `tel:${number}` : undefined;
}

export function locationLabel(serviceMode?: string) {
  if (serviceMode === '医护上门') return '上门地址';
  if (serviceMode === '到机构采样') return '采样地点';
  if (serviceMode === '送交样本') return '送样地点';
  return '地点';
}

export function loadTasks(): Task[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((task): task is Task => {
      return task && Number.isSafeInteger(task.id) && typeof task.title === 'string' &&
        typeof task.kind === 'string' && typeof task.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.date) &&
        typeof task.time === 'string' && /^\d{2}:\d{2}$/.test(task.time) && typeof task.note === 'string' &&
        [task.serviceMode, task.provider, task.phone, task.location].every((field) => field === undefined || typeof field === 'string') &&
        Number.isFinite(new Date(`${task.date}T${task.time}:00`).getTime()) &&
        (task.completedAt === undefined || (typeof task.completedAt === 'number' && Number.isFinite(new Date(task.completedAt).getTime()))) &&
        ['待进行', '进行中', '已完成'].includes(task.status);
    });
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]) {
  try {
    if (tasks.length) localStorage.setItem(storageKey, JSON.stringify(tasks));
    else localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' });
const fullDateFormat = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
const weekdayFormat = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' });
const finishedFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export const dateLabel = (date: Date) => dateFormat.format(date);
export const weekdayLabel = (date: Date) => weekdayFormat.format(date);
export const taskTime = (task: Task) => new Date(`${task.date}T${task.time}:00`);
export const scheduleLabel = (task: Task, full = false) => `${(full ? fullDateFormat : dateFormat).format(taskTime(task))} ${task.time}`;
export const finishedLabel = (task: Task) => task.completedAt === undefined ? undefined : finishedFormat.format(task.completedAt);
