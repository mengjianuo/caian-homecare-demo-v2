import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, CalendarPlus, Check, ChevronRight, ClipboardList, Clock3, HeartHandshake, History, MapPin, Phone, Plus, Share2, Stethoscope } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Dialog, Heading } from './ui';
import { dateKey, dateLabel, finishedLabel, locationLabel, phoneHref, scheduleLabel, serviceModes, taskKinds, taskTime, weekdayLabel } from './taskData';
import type { Task, TaskFields } from './taskData';
import './task-expansion.css';

function Status({ status }: { status: Task['status'] }) {
  const tone = status === '待进行' ? 'waiting' : status === '进行中' ? 'active' : 'finished';
  return <span className={`status status-${tone}`}>{status}</span>;
}

function Week({ tasks, today, open }: { tasks: Task[]; today: Date; open: (id: number) => void }) {
  const [selectedKey, setSelectedKey] = useState(() => dateKey(today));
  const start = new Date(today);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const dates = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(start);
    date.setDate(date.getDate() + offset);
    return date;
  });
  const todayKey = dateKey(today);
  const datesWithTasks = new Set(tasks.map((task) => task.date));
  const selectedDate = dates.find((date) => dateKey(date) === selectedKey) ?? today;
  const activeKey = dateKey(selectedDate);
  const dayTasks = tasks.filter((task) => task.date === activeKey);
  return <section className="week-card" aria-labelledby="week-title">
    <div className="week-heading"><span className="tile-icon"><CalendarDays size={22} /></span><h2 id="week-title">本周安排</h2></div>
    <div className="week-days" role="group" aria-label="选择日期">{dates.map((day) => {
      const key = dateKey(day);
      const isToday = key === todayKey;
      const hasTasks = datesWithTasks.has(key);
      return <button type="button" className="week-day" key={key} aria-pressed={key === activeKey} aria-current={isToday ? 'date' : undefined}
        aria-controls="week-schedule" aria-label={`${dateLabel(day)} ${weekdayLabel(day)}${isToday ? '，今天' : ''}${hasTasks ? '，有安排' : ''}`} onClick={() => setSelectedKey(key)}>
        <span aria-hidden="true">{weekdayLabel(day).slice(-1)}</span>
        <b aria-hidden="true">{day.getDate()}</b>
        <i className={hasTasks ? 'has-tasks' : ''} aria-hidden="true" />
      </button>;
    })}</div>
    <section className="week-schedule" id="week-schedule" aria-labelledby="week-schedule-title">
      <h3 id="week-schedule-title">{activeKey === todayKey ? '今天' : dateLabel(selectedDate)}的安排</h3>
      <p className={dayTasks.length ? 'sr-only' : 'week-empty'} role="status">{dateLabel(selectedDate)}{dayTasks.length ? `有 ${dayTasks.length} 项安排` : '暂无安排'}</p>
      {dayTasks.length > 0 && <ul className="week-task-list">{dayTasks.map((task) => <li key={task.id}>
        <button type="button" className="week-task" onClick={() => open(task.id)}>
          <time dateTime={`${task.date}T${task.time}`}>{task.time}</time><span>{task.title}{task.status === '已完成' && <small>已完成</small>}</span><ChevronRight size={17} aria-hidden="true" />
        </button>
      </li>)}</ul>}
    </section>
  </section>;
}

export function HomePage({ tasks, calendarTasks, open, resume, continuation, edit, contact }: {
  tasks: Task[]; calendarTasks: Task[]; open: (id: number) => void; resume: () => void;
  continuation?: { label: string; taskTitle?: string }; edit: (id: number) => void; contact: (id: number) => void;
}) {
  const today = new Date();
  const todaysTasks = tasks.filter((task) => task.date === dateKey(today));
  const upcoming = tasks.find((task) => taskTime(task).getTime() >= today.getTime());
  const next = todaysTasks.find((task) => task.status === '进行中') ??
    todaysTasks.find((task) => taskTime(task).getTime() >= today.getTime()) ?? todaysTasks[0] ?? upcoming ?? tasks[0];
  return <>
    <Heading title="首页" detail={`${dateLabel(today)}　${weekdayLabel(today)}`} />
    <div className="home-grid">
      <div className="home-task-stack">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-rings" aria-hidden="true"><span /><span /><span /><CalendarDays size={74} strokeWidth={1.1} /></div>
          <div className="hero-body">
            <span className="hero-label"><span />{todaysTasks.length ? '今日采样安排' : next && !upcoming ? '待办任务' : '下一项安排'}</span>
            <h2 id="hero-title">{next?.title ?? '还没有采样安排'}</h2>
            {next && <>
              <p><Clock3 size={18} aria-hidden="true" /><span>{todaysTasks.length ? next.time : scheduleLabel(next)} · {next.serviceMode || next.kind}{next.status === '进行中' && ' · 进行中'}</span></p>
              {next.provider && <p><Stethoscope size={18} aria-hidden="true" /><span>{next.provider}</span></p>}
              {next.location && <p><MapPin size={18} aria-hidden="true" /><span>{next.location}</span></p>}
              <div className="hero-task-actions">
                <button type="button" className="btn hero-action" onClick={() => open(next.id)}>查看安排<ArrowRight size={19} aria-hidden="true" /></button>
                {todaysTasks.length > 0 && <button type="button" className="btn hero-task-secondary" onClick={() => edit(next.id)}>修改时间</button>}
                {!!phoneHref(next.phone) && <button type="button" className="btn hero-task-secondary" onClick={() => contact(next.id)}><Phone size={17} aria-hidden="true" />联系医护人员</button>}
              </div>
            </>}
          </div>
        </section>
        {continuation && <button type="button" className="home-continuation" onClick={resume}>
          <span className="tile-icon"><HeartHandshake size={22} aria-hidden="true" /></span>
          <span><strong>继续陪伴</strong><small>{continuation.taskTitle ? `${continuation.taskTitle} · ` : ''}{continuation.label}</small></span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>}
      </div>
      <Week tasks={calendarTasks} today={today} open={open} />
    </div>
  </>;
}

function Empty({ title, detail, icon: Icon }: { title: string; detail: string; icon: LucideIcon }) {
  return <div className="empty-state"><span className="tile-icon"><Icon size={25} /></span><h2>{title}</h2><p>{detail}</p></div>;
}

export function TasksPage({ tasks, open, add }: { tasks: Task[]; open: (id: number) => void; add: () => void }) {
  const [filter, setFilter] = useState<'全部' | '待进行' | '进行中'>('全部');
  const filtered = tasks.filter((task) => filter === '全部' || task.status === filter);
  return <>
    <Heading title="采样任务" detail="添加和管理待办安排。" action={<button className="btn btn-primary" onClick={add}><Plus size={20} />新建任务</button>} />
    <div className="filter-row" role="group" aria-label="按状态筛选">{(['全部', '待进行', '进行中'] as const).map((item) =>
      <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
    )}</div>
    {filtered.length ? <ul className="item-list">{filtered.map((task) => <li key={task.id}>
      <button className="list-row" onClick={() => open(task.id)}>
        <span className="tile-icon"><CalendarDays size={22} /></span><span className="row-main"><b>{task.title}</b><small>{scheduleLabel(task)} · {task.kind}</small></span>
        <Status status={task.status} /><ChevronRight className="row-arrow" size={19} />
      </button>
    </li>)}</ul> : <Empty icon={ClipboardList} title={filter === '全部' ? '还没有采样任务' : `暂无${filter}的任务`} detail={filter === '全部' ? '可以在这里记下下次采样的日期和时间。' : '试试查看全部任务。'} />}
  </>;
}

export function RecordsPage({ tasks, open }: { tasks: Task[]; open: (id: number) => void }) {
  const [period, setPeriod] = useState<'all' | 'month'>('all');
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 29);
  cutoff.setHours(0, 0, 0, 0);
  const filtered = tasks.filter((task) => period === 'all' || (task.completedAt ?? taskTime(task).getTime()) >= cutoff.getTime());
  return <>
    <Heading title="采样记录" detail="查看已完成的任务。" />
    {!!tasks.length && <div className="filter-row" role="group" aria-label="按完成时间筛选">
      <button aria-pressed={period === 'all'} onClick={() => setPeriod('all')}>全部</button>
      <button aria-pressed={period === 'month'} onClick={() => setPeriod('month')}>近 30 天</button>
    </div>}
    {filtered.length ? <ul className="item-list">{filtered.map((task) => <li key={task.id}>
      <button className="list-row" onClick={() => open(task.id)}>
        <span className="tile-icon"><Check size={22} /></span><span className="row-main"><b>{task.title}</b><small>{[finishedLabel(task), '你已标记完成'].filter(Boolean).join(' · ')}</small></span><ChevronRight className="row-arrow" size={19} />
      </button>
    </li>)}</ul> : <Empty icon={History} title={tasks.length ? '近 30 天没有完成记录' : '还没有采样记录'} detail={tasks.length ? '可以切换到全部，查看更早的记录。' : '完成任务后，就可以在这里查看。'} />}
  </>;
}

export function TaskForm({ task, close, save }: { task?: Task; close: () => void; save: (fields: TaskFields) => void }) {
  const [fields, setFields] = useState<TaskFields>(() => {
    if (task) return task;
    const now = new Date();
    const morning = new Date(now);
    morning.setHours(9, 0, 0, 0);
    if (morning <= now) morning.setDate(morning.getDate() + 1);
    return { title: '居家采样', kind: taskKinds[0], date: dateKey(morning), time: '09:00', note: '' };
  });
  const [bookingOpen, setBookingOpen] = useState(() => !!(task?.serviceMode || task?.provider || task?.phone || task?.location));
  const phoneInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  function update(key: keyof TaskFields, value: string) { setFields((prev) => ({ ...prev, [key]: value })); setError(''); }
  return <Dialog title={task ? '编辑任务' : '新建任务'} close={close}>
    <form className="task-form" onSubmit={(event) => {
      event.preventDefault();
      if (!fields.title.trim() || !fields.date || !fields.time) { setError('请填写任务名称、日期和时间。'); return; }
      if (fields.phone?.trim() && !phoneHref(fields.phone)) {
        setError('请填写有效的联系电话。');
        setBookingOpen(true);
        window.requestAnimationFrame(() => phoneInput.current?.focus());
        return;
      }
      save({ title: fields.title.trim(), kind: fields.kind, date: fields.date, time: fields.time, note: fields.note.trim(),
        serviceMode: fields.serviceMode || undefined, provider: fields.provider?.trim() || undefined,
        phone: fields.phone?.trim() || undefined, location: fields.location?.trim() || undefined });
    }}>
      {task && (task.provider || phoneHref(task.phone)) && <p className="task-reschedule-tip">更改预约时间前，请先和预约机构或联系人确认。</p>}
      <label>任务名称<input value={fields.title} onChange={(event) => update('title', event.target.value)} maxLength={40} required /></label>
      <label>任务类型<select value={fields.kind} onChange={(event) => update('kind', event.target.value)}>{taskKinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
      <div className="form-split"><label>日期<input type="date" value={fields.date} onChange={(event) => update('date', event.target.value)} required /></label><label>时间<input type="time" value={fields.time} onChange={(event) => update('time', event.target.value)} required /></label></div>
      <details className="task-booking-fields" open={bookingOpen} onToggle={(event) => setBookingOpen(event.currentTarget.open)}>
        <summary>机构、电话与地点 <small>选填</small></summary>
        <div className="form-split">
          <label>采样方式<select value={fields.serviceMode ?? ''} onChange={(event) => update('serviceMode', event.target.value)}>
            <option value="">请选择</option>{serviceModes.map((mode) => <option key={mode}>{mode}</option>)}
          </select></label>
          <label>机构或联系人<input value={fields.provider ?? ''} onChange={(event) => update('provider', event.target.value)} maxLength={60} /></label>
        </div>
        <label>联系电话<input ref={phoneInput} type="tel" inputMode="tel" value={fields.phone ?? ''} onChange={(event) => update('phone', event.target.value)} maxLength={32} aria-invalid={error === '请填写有效的联系电话。' || undefined} aria-describedby={error === '请填写有效的联系电话。' ? 'task-form-error' : undefined} /></label>
        <label>{locationLabel(fields.serviceMode)}<input value={fields.location ?? ''} onChange={(event) => update('location', event.target.value)} maxLength={100} /></label>
      </details>
      <label><span>备注 <small>选填</small></span><textarea rows={2} maxLength={120} value={fields.note} onChange={(event) => update('note', event.target.value)} placeholder="例如，提前把用品放在桌上" /></label>
      {error && <p id="task-form-error" role="alert" className="form-error">{error}</p>}
      <div className="dialog-actions"><button type="button" className="btn btn-outline" onClick={close}>取消</button><button className="btn btn-primary" type="submit">保存任务</button></div>
    </form>
  </Dialog>;
}

export function TaskDetails({ task, close, edit, start, remove, onStartTask, onComplete, onContact, onShare, onCalendar }: {
  task: Task; close: () => void; edit: () => void; start: () => void; remove: () => void;
  onStartTask: () => void; onComplete: () => void; onContact: () => void; onShare: () => void; onCalendar: () => void;
}) {
  const [confirmation, setConfirmation] = useState<'delete' | 'complete' | null>(null);
  const prevConfirmation = useRef(confirmation);
  const cancelConfirm = useRef<HTMLButtonElement>(null);
  const completeTask = useRef<HTMLButtonElement>(null);
  const deleteTask = useRef<HTMLButtonElement>(null);
  const completed = task.status === '已完成';
  const hasPhone = !!phoneHref(task.phone);
  const finishStamp = finishedLabel(task);
  useEffect(() => {
    if (confirmation) cancelConfirm.current?.focus();
    else if (prevConfirmation.current === 'complete') completeTask.current?.focus();
    else if (prevConfirmation.current === 'delete') deleteTask.current?.focus();
    prevConfirmation.current = confirmation;
  }, [confirmation]);
  function closeDetails() { if (confirmation) setConfirmation(null); else close(); }
  return <Dialog title={confirmation === 'delete' ? '删除任务？' : confirmation === 'complete' ? '任务已完成？' : completed ? '记录详情' : '任务详情'} close={closeDetails}>
    {confirmation === 'delete' ? <><p>删除后无法恢复。</p><div className="dialog-actions"><button ref={cancelConfirm} className="btn btn-outline" onClick={closeDetails}>保留任务</button><button className="btn btn-danger" onClick={remove}>确认删除</button></div></>
      : confirmation === 'complete' ? <><p>确认后，这项任务会移到采样记录。</p><div className="dialog-actions"><button ref={cancelConfirm} className="btn btn-outline" onClick={closeDetails}>取消</button><button className="btn btn-primary" onClick={onComplete}>确认完成</button></div></> : <>
      <div className="detail-title"><h3>{task.title}</h3><Status status={task.status} /></div>
      <dl className="detail-grid"><div><dt>任务类型</dt><dd>{task.kind}</dd></div><div><dt>计划时间</dt><dd>{scheduleLabel(task, true)}</dd></div>
        {task.serviceMode && <div><dt>采样方式</dt><dd>{task.serviceMode}</dd></div>}
        {task.provider && <div><dt>机构或联系人</dt><dd>{task.provider}</dd></div>}
        {hasPhone && <div><dt>联系电话</dt><dd dir="ltr">{task.phone}</dd></div>}
        {task.location && <div><dt>{locationLabel(task.serviceMode)}</dt><dd>{task.location}</dd></div>}
        {completed && <div><dt>完成记录</dt><dd>{finishStamp}{finishStamp && <br />}你已标记完成</dd></div>}
        {task.note && <div><dt>备注</dt><dd className="detail-note">{task.note}</dd></div>}
      </dl>
      {completed ? <div className="dialog-actions"><button className="btn btn-outline" onClick={close}>关闭</button></div> : <>
        <div className="task-detail-primary">
          {task.status === '待进行' && <button className="btn btn-outline" onClick={onStartTask}>开始任务</button>}
          <button ref={completeTask} className="btn btn-primary" onClick={() => setConfirmation('complete')}>标记完成</button>
        </div>
        <div className="task-detail-tools" aria-label="安排操作" role="group">
          <button className="btn btn-outline" onClick={start}><HeartHandshake size={18} aria-hidden="true" />进入陪伴</button>
          {hasPhone && <button className="btn btn-outline" onClick={onContact}><Phone size={17} aria-hidden="true" />联系医护人员</button>}
          <button className="btn btn-outline" onClick={onShare}><Share2 size={17} aria-hidden="true" />请家人帮忙</button>
          <button className="btn btn-outline" onClick={onCalendar}><CalendarPlus size={18} aria-hidden="true" />加到手机日历</button>
        </div>
        {!hasPhone && <p className="detail-hint">要联系医护人员，可在预约短信或单据上查找电话。</p>}
        <div className="dialog-actions"><button ref={deleteTask} className="btn btn-text" onClick={() => setConfirmation('delete')}>删除</button><button className="btn btn-outline" onClick={edit}>编辑安排</button></div>
      </>}
    </>}
  </Dialog>;
}
