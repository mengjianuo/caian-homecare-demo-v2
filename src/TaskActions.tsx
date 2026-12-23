import { useRef, useState } from 'react';
import { CalendarPlus, Copy, Share2 } from 'lucide-react';
import { scheduleLabel, taskTime } from './taskData';
import type { Task } from './taskData';
import { Dialog } from './ui';
import './task-actions.css';

export function ShareTaskDialog({ task, close }: { task: Task; close: () => void }) {
  const [includeLocation, setIncludeLocation] = useState(false);
  const [note, setNote] = useState('到时候能陪我一下吗？');
  const [feedback, setFeedback] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const text = [`我在 ${scheduleLabel(task, true)} 有个安排。`,
    includeLocation && task.location ? `地点在${task.location}。` : '', note.trim()].filter(Boolean).join('\n');
  const shared = typeof navigator.share === 'function';

  async function share() {
    setFeedback('');
    try {
      await navigator.share({ text });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFeedback('无法打开分享。你可以复制后发送。');
    }
  }

  async function copy() {
    setFeedback('');
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(text);
      setFeedback('已复制，可以粘贴到聊天中。');
    } catch {
      textRef.current?.focus();
      textRef.current?.select();
      setFeedback('无法自动复制，请手动复制选中的文字。');
    }
  }

  return <Dialog title="请家人帮忙" close={close}>
    <div className="task-action-fields">
      <label>想请家人做什么<textarea rows={2} maxLength={120} value={note} onChange={(event) => { setNote(event.target.value); setFeedback(''); }} /></label>
      {task.location && <label className="task-action-check"><input type="checkbox" checked={includeLocation} onChange={(event) => { setIncludeLocation(event.target.checked); setFeedback(''); }} />同时分享地点</label>}
      <label>发送内容预览<textarea ref={textRef} rows={4} readOnly value={text} /></label>
    </div>
    <p className="task-action-feedback" role="status">{feedback}</p>
    <div className="dialog-actions">
      <button type="button" className={`btn ${shared ? 'btn-outline' : 'btn-primary'}`} onClick={copy}><Copy size={19} aria-hidden="true" />复制内容</button>
      {shared && <button type="button" className="btn btn-primary" onClick={share}><Share2 size={19} aria-hidden="true" />选择分享对象</button>}
    </div>
  </Dialog>;
}

const utcCalendarDate = (date: Date) => date.toISOString().replace(/[:-]|\.\d{3}/g, '');

export function makeTaskCalendar(task: Task, reminder: boolean, now = new Date()) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Caian//Task Calendar//ZH-CN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${task.id}@caian-homecare.invalid`,
    `DTSTAMP:${utcCalendarDate(now)}`,
    `DTSTART:${utcCalendarDate(taskTime(task))}`,
    'SUMMARY:今日安排',
    'CLASS:PRIVATE',
    ...(reminder ? ['BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:今日安排', 'END:VALARM'] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function CalendarTaskDialog({ task, close }: { task: Task; close: () => void }) {
  const [reminder, setReminder] = useState(true);
  const [downloaded, setDownloaded] = useState(false);

  function download() {
    const file = new Blob([makeTaskCalendar(task, reminder)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = '今日安排.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    setDownloaded(true);
  }

  return <Dialog title="加到手机日历" close={close}>
    <div className="task-action-calendar-preview"><CalendarPlus size={24} aria-hidden="true" /><div><strong>今日安排</strong><p>{scheduleLabel(task, true)}</p></div></div>
    <label className="task-action-check"><input type="checkbox" checked={reminder} onChange={(event) => { setReminder(event.target.checked); setDownloaded(false); }} />提前 30 分钟提醒</label>
    <p className="task-action-feedback" role="status">{downloaded ? '下载已发起。请用日历打开文件并保存。' : '下载后用日历打开文件，就可以保存这项安排。'}</p>
    <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={download}>下载日历文件</button></div>
  </Dialog>;
}
