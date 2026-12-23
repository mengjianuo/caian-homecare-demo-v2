import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarDays, CheckCircle2, HeartHandshake, History, House, Phone, UserRound } from 'lucide-react';
import { CompanionPage } from './Companion';
import { companionStepLabels, companionStorageKey, readCompanion, saveCompanion } from './companionSession';
import type { CompanionSession, CompanionStep } from './companionSession';
import { HospitalContactDialog, hospitalStorageKey, readHospital, saveHospital } from './HospitalContact';
import type { Hospital } from './HospitalContact';
import { HelpPage, NotificationsPage, ProfilePage } from './SupportPages';
import { CalendarTaskDialog, ShareTaskDialog } from './TaskActions';
import { HomePage, RecordsPage, TaskDetails, TaskForm, TasksPage } from './TaskPages';
import { dateKey, loadTasks, phoneHref, saveTasks, storageKey, taskTime } from './taskData';
import type { Task, TaskFields } from './taskData';
import { Dialog } from './ui';
import type { VoiceCommand } from './VoiceEntry';

const navItems = [
  { id: 'home', label: '首页', icon: House },
  { id: 'tasks', label: '任务', icon: CalendarDays },
  { id: 'companion', label: '陪伴', icon: HeartHandshake },
  { id: 'records', label: '记录', icon: History },
  { id: 'profile', label: '我的', icon: UserRound },
] as const;
type MainPage = typeof navItems[number]['id'];
type Page = MainPage | 'help' | 'notifications';
type Overlay = { type: 'create' | 'hospital-settings' } | { type: 'detail' | 'edit' | 'medical-contact' | 'share' | 'calendar'; id: number; returnToDetails?: boolean };

function pageFromHash(): Page {
  const id = window.location.hash.replace(/^#\/?/, '');
  if (id === 'help' || id === 'notifications') return id;
  return navItems.find((item) => item.id === id)?.id ?? 'home';
}

function Brand() {
  return <a href="#/home" className="brand" aria-label="采安首页">
    <span className="brand-mark"><HeartHandshake size={26} strokeWidth={1.8} /></span>
    <span className="brand-word"><strong>采安</strong><small>居家采样陪伴</small></span>
  </a>;
}

export default function App() {
  const [page, setPage] = useState<Page>(pageFromHash);
  const [tasks, setTasks] = useState(loadTasks);
  const [hospital, setHospital] = useState(readHospital);
  const [session, setSession] = useState(readCompanion);
  const [resumeAt, setResumeAt] = useState<CompanionStep | undefined>();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(Date.now);
  const previousPage = useRef(page);
  const returnFromNotifications = useRef<Page>('home');
  const close = () => setOverlay(null);
  const showTask = (id: number) => setOverlay({ type: 'detail', id });
  const showContact = (id: number, returnToDetails = false) => setOverlay({ type: 'medical-contact', id, returnToDetails });
  const add = () => setOverlay({ type: 'create' });
  const go = (target: Page) => {
    const hash = `#/${target}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  };

  useEffect(() => {
    function onHashChange() {
      const next = pageFromHash();
      setPage(next);
      setOverlay(null);
      if (next !== 'companion') setResumeAt(undefined);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) {
        setTasks(loadTasks());
        setOverlay(null);
      }
      if (event.storageArea === localStorage && (event.key === companionStorageKey || event.key === null)) {
        setSession(readCompanion());
      }
      if (event.storageArea === localStorage && (event.key === hospitalStorageKey || event.key === null)) {
        setHospital(readHospital());
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (previousPage.current === page) return;
    previousPage.current = page;
    window.scrollTo(0, 0);
    document.getElementById('page-title')?.focus({ preventScroll: true });
  }, [page]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);

  const calendarTasks = [...tasks].sort((a, b) => taskTime(a).getTime() - taskTime(b).getTime());
  const pending = calendarTasks.filter((task) => task.status !== '已完成');
  const todayTasks = pending.filter((task) => task.date === dateKey(new Date(now)));
  const sessionTask = pending.find((task) => task.id === session?.taskId);
  const validSession = session?.taskId !== undefined && !sessionTask ? null : session;
  const companionContact = sessionTask ? phoneHref(sessionTask.phone) ? sessionTask : undefined
    : todayTasks.length === 1 && phoneHref(todayTasks[0].phone) ? todayTasks[0] : undefined;
  const records = tasks.filter((task) => task.status === '已完成').sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const reminders = pending.filter((task) => {
    const time = taskTime(task).getTime();
    return time >= now && time <= now + 7 * 86_400_000;
  });
  const selected = overlay && 'id' in overlay ? tasks.find((task) => task.id === overlay.id) : undefined;
  const confirmedNumber = phoneHref(selected?.phone);
  const savedHospitalNumber = phoneHref(hospital?.phone);
  const navPage = page === 'help' ? 'profile' : page;

  function closeTaskAction() {
    if (selected && overlay && 'returnToDetails' in overlay && overlay.returnToDetails) showTask(selected.id);
    else close();
  }

  function updateSession(next: CompanionSession | null) {
    setSession(next);
    saveCompanion(next);
  }

  function updateHospital(next: Hospital | null) {
    if (!saveHospital(next)) return false;
    setHospital(next);
    setToast(next ? '医院电话已保存' : '医院电话已移除');
    return true;
  }

  function clearLocalData() {
    const clearedHospital = saveHospital(null);
    if (clearedHospital) setHospital(null);
    updateSession(null);
    updateTasks([], clearedHospital ? '本机数据已清除' : '浏览器无法移除医院电话，请重试。');
  }

  function updateTasks(next: Task[], message: string) {
    const stored = saveTasks(next);
    setTasks(next);
    setToast(stored ? message : '浏览器存储不可用。本次改动在关闭页面后会丢失。');
    close();
  }

  function writeTask(fields: TaskFields, existing?: Task) {
    if (existing) {
      updateTasks(tasks.map((task) => task.id === existing.id ? { ...task, ...fields } : task), '任务已更新');
    } else {
      let id = Date.now();
      while (tasks.some((task) => task.id === id)) id++;
      updateTasks([...tasks, { ...fields, id, status: '待进行' }], '任务已保存');
    }
  }

  function startTask(task: Task) {
    updateTasks(tasks.map((item) => item.id === task.id ? { ...item, status: '进行中' } : item), '任务已开始');
    showTask(task.id);
  }

  function completeTask(task: Task) {
    if (session?.taskId === task.id) updateSession(null);
    updateTasks(tasks.map((item) => item.id === task.id ? { ...item, status: '已完成', completedAt: Date.now() } : item), '已添加到采样记录');
    go('records');
  }

  function removeTask(task: Task) {
    if (session?.taskId === task.id) updateSession(null);
    updateTasks(tasks.filter((item) => item.id !== task.id), '任务已删除');
  }

  function openCompanion(task?: Task) {
    const bookmark = task && validSession?.taskId !== task.id ? { taskId: task.id, step: 'overview' as const } : validSession;
    if (bookmark !== validSession) updateSession(bookmark);
    setResumeAt(bookmark?.step);
    close();
    go('companion');
  }

  function leaveCompanion(pause: boolean) {
    updateSession(pause ? validSession ?? { step: 'overview' } : null);
    setResumeAt(undefined);
    setToast(pause ? '已暂停，可在首页继续陪伴' : '陪伴已结束');
    close();
    go('home');
  }

  function voiceCommand(command: VoiceCommand) {
    if (command === 'pause') { leaveCompanion(true); return ''; }
    if (command === 'contact') { if (companionContact) showContact(companionContact.id); return ''; }
    if (!todayTasks.length) return '今天没有待办采样安排。';
    return `今天有 ${todayTasks.length} 项安排。${todayTasks.slice(0, 3).map((task) => `${task.time}，${task.title}`).join('。')}。`;
  }

  const nav = navItems.map(({ id, label, icon: Icon }) => <a key={id} className="nav-link" href={`#/${id}`} aria-current={navPage === id ? 'page' : undefined}>
    <Icon size={23} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
  </a>);

  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={(event) => { event.preventDefault(); document.getElementById('page-title')?.focus(); }}>跳到主要内容</a>
    <aside className="sidebar"><Brand /><nav aria-label="主导航">{nav}</nav></aside>
    <div className="main-area">
      <header className="topbar">
        <div className="mobile-brand"><Brand /></div>
        <button className="notice-button" aria-label={reminders.length ? `任务提醒，共 ${reminders.length} 项` : '任务提醒'} onClick={() => {
          if (page !== 'notifications') { returnFromNotifications.current = page; go('notifications'); }
        }} disabled={page === 'notifications'}>
          <Bell size={22} strokeWidth={1.8} /><span className="notice-label">提醒</span>{reminders.length > 0 && <i aria-hidden="true" />}
        </button>
      </header>
      <main className="page-wrap" id="main-content" aria-labelledby="page-title">
        {page === 'home' && <HomePage tasks={pending} calendarTasks={calendarTasks} open={showTask} resume={() => openCompanion()}
          continuation={validSession ? { label: `上次停在${companionStepLabels[validSession.step]}`, taskTitle: sessionTask?.title } : undefined}
          edit={(id) => setOverlay({ type: 'edit', id })} contact={showContact} />}
        {page === 'tasks' && <TasksPage tasks={pending} open={showTask} add={add} />}
        {page === 'companion' && <CompanionPage key={sessionTask?.id ?? 'free'} taskTitle={sessionTask?.title} resumeAt={resumeAt}
          bookmark={validSession?.step} onStep={(step) => updateSession({ taskId: sessionTask?.id, step })}
          hospital={hospital && savedHospitalNumber ? { ...hospital, href: savedHospitalNumber } : undefined}
          onSetHospital={() => setOverlay({ type: 'hospital-settings' })}
          onMedicalContact={companionContact ? () => showContact(companionContact.id) : undefined}
          onPause={() => leaveCompanion(true)} onEnd={() => leaveCompanion(false)} onVoiceCommand={voiceCommand} />}
        {page === 'records' && <RecordsPage tasks={records} open={showTask} />}
        {page === 'profile' && <ProfilePage onHelp={() => go('help')} onClear={clearLocalData} />}
        {page === 'help' && <HelpPage onBack={() => go('profile')} />}
        {page === 'notifications' && <NotificationsPage items={reminders} onOpen={showTask} onBack={() => go(returnFromNotifications.current)} />}
      </main>
    </div>
    <nav className="bottom-nav" aria-label="底部导航">{nav}</nav>
    {overlay?.type === 'create' && <TaskForm close={close} save={writeTask} />}
    {overlay?.type === 'hospital-settings' && <HospitalContactDialog hospital={hospital} close={close} onSave={updateHospital} onRemove={() => updateHospital(null)} />}
    {overlay?.type === 'edit' && selected && <TaskForm task={selected} close={close} save={(fields) => writeTask(fields, selected)} />}
    {overlay?.type === 'detail' && selected && <TaskDetails key={selected.id} task={selected} close={close}
      edit={() => setOverlay({ type: 'edit', id: selected.id })} start={() => openCompanion(selected)} remove={() => removeTask(selected)}
      onStartTask={() => startTask(selected)} onComplete={() => completeTask(selected)} onContact={() => showContact(selected.id, true)}
      onShare={() => setOverlay({ type: 'share', id: selected.id, returnToDetails: true })}
      onCalendar={() => setOverlay({ type: 'calendar', id: selected.id, returnToDetails: true })} />}
    {overlay?.type === 'medical-contact' && selected && confirmedNumber && <Dialog title="联系医护人员？" close={closeTaskAction}>
      <p>{selected.provider?.trim() || '预约联系人'}</p>
      <p className="contact-number" dir="ltr">{selected.phone}</p>
      <p className="detail-hint">确认后会打开设备的拨号应用。如遇紧急情况，请拨打当地急救电话。</p>
      <div className="dialog-actions"><button type="button" data-initial-focus className="btn btn-outline" onClick={closeTaskAction}>取消</button>
        <a className="btn btn-danger" href={confirmedNumber}><Phone size={18} aria-hidden="true" />确认拨号</a></div>
    </Dialog>}
    {overlay?.type === 'share' && selected && <ShareTaskDialog task={selected} close={closeTaskAction} />}
    {overlay?.type === 'calendar' && selected && <CalendarTaskDialog task={selected} close={closeTaskAction} />}
    <div role="status" className={toast ? 'toast' : 'sr-only'}>{toast && <><CheckCircle2 size={20} aria-hidden="true" />{toast}</>}</div>
  </div>;
}
