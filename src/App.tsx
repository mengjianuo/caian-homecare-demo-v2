import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity, ArrowRight, Bell, CalendarDays, Check, CheckCircle2, ChevronDown,
  CircleHelp, Clock3, HeartHandshake, Home, LifeBuoy, Menu, MessageCircle,
  Mic, Plus, Send, ShieldCheck, Sparkles, Stethoscope, X,
} from "lucide-react";

type Page = "home" | "tasks" | "companion" | "records" | "profile" | "help";
type Task = { id: number; title: string; kind: string; date: string; time: string; status: "待进行" | "进行中" | "已完成"; note?: string };
type Message = { who: "guide" | "me"; text: string };

const starterTasks: Task[] = [
  { id: 1, title: "居家采样任务", kind: "常规采样", date: "2026-12-17", time: "09:30", status: "待进行" },
  { id: 2, title: "居家采样任务", kind: "定期复查", date: "2026-12-21", time: "10:00", status: "待进行" },
  { id: 3, title: "居家采样任务", kind: "常规采样", date: "2026-12-12", time: "08:30", status: "已完成" },
];
const navItems: { id: Page; title: string; icon: typeof Home }[] = [
  { id: "home", title: "首页", icon: Home }, { id: "tasks", title: "任务", icon: CalendarDays },
  { id: "companion", title: "陪伴", icon: HeartHandshake }, { id: "records", title: "记录", icon: Activity },
  { id: "profile", title: "更多", icon: Menu },
];
const greeting = "你好，欢迎回来";

function dateLabel(date: string) {
  const d = new Date(`${date}T00:00:00`);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { who: "guide", text: "你好，我会在这里陪着你。你可以先告诉我现在的感受。" },
  ]);
  const [chatText, setChatText] = useState("");
  const [feeling, setFeeling] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);

  const pending = useMemo(() => tasks.filter((t) => t.status === "待进行"), [tasks]);
  const currentTask = pending[0] ?? tasks.find((t) => t.status === "进行中") ?? null;
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2500); };
  const beginTask = (task: Task) => {
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: "进行中" } : t));
    setSelected(null);
    setPage("companion");
    notify("已进入陪伴演示");
  };
  const finishTask = (task: Task) => {
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: "已完成" } : t));
    setSelected(null); setPage("records"); notify("已标记为完成，记录仅保存在本次演示中");
  };
  const sendMessage = (text = chatText) => {
    const clean = text.trim(); if (!clean) return;
    setMessages((prev) => [...prev, { who: "me", text: clean }, { who: "guide", text: /紧张|害怕|担心/.test(clean) ? "谢谢你告诉我。我们可以先停一停，按自己的节奏来。如果身体不舒服，请及时联系身边的人或医护人员。" : "我听到了。这里的对话是预设演示内容，真实使用时请以医护人员的专业建议为准。" }]);
    setChatText("");
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <div className="side-caption">主要功能</div>
      <nav aria-label="主导航">{navItems.map(({ id, title, icon: Icon }) => <button key={id} className={`nav-link ${page === id ? "active" : ""}`} onClick={() => setPage(id)}><Icon size={21} strokeWidth={1.8}/><span>{title}</span>{id === "tasks" && pending.length > 0 && <b className="nav-count">{pending.length}</b>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="privacy-note"><ShieldCheck size={19}/><span>演示数据仅在当前页面使用<br/>刷新后将清除</span></div><button className="help-link" onClick={() => setPage("help")}><CircleHelp size={19}/>帮助与常见问题</button></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="mobile-brand"><Brand compact/></div><div className="top-actions"><span className="demo-chip"><span className="demo-dot"/>演示模式</span><button className="icon-button" aria-label="查看提醒" onClick={() => setNoticeOpen(!noticeOpen)}><Bell size={21}/><i/></button></div>
        {noticeOpen && <div className="notice-pop"><b>温馨提醒</b><p>如有身体不适，请先停止当前活动并联系身边的人或医护人员。</p><button onClick={() => setNoticeOpen(false)}>知道了</button></div>}
      </header>
      <div className="page-wrap">
        {page === "home" && <HomePage tasks={tasks} currentTask={currentTask} go={setPage} openTask={setSelected} begin={beginTask} add={() => setShowForm(true)} />}
        {page === "tasks" && <TasksPage tasks={tasks} add={() => setShowForm(true)} open={setSelected} begin={beginTask} />}
        {page === "companion" && <CompanionPage task={tasks.find((t) => t.status === "进行中") ?? currentTask} messages={messages} chatText={chatText} setChatText={setChatText} send={sendMessage} feeling={feeling} setFeeling={setFeeling} cameraOn={cameraOn} setCameraOn={setCameraOn} support={() => setSupportOpen(true)} finish={() => setEndConfirmOpen(true)} />}
        {page === "records" && <RecordsPage tasks={tasks} open={setSelected} />}
        {page === "profile" && <MorePage go={setPage} />}
        {page === "help" && <HelpPage />}
      </div>
    </main>
    <nav className="bottom-nav" aria-label="底部导航">{navItems.map(({ id, title, icon: Icon }) => <button key={id} className={page === id ? "selected" : ""} onClick={() => setPage(id)}><Icon size={21}/><span>{title}</span></button>)}</nav>

    {showForm && <TaskForm close={() => setShowForm(false)} save={(task) => { setTasks((prev) => [task, ...prev]); setShowForm(false); setPage("tasks"); notify("任务已添加"); }} />}
    {selected && <TaskDialog task={selected} close={() => setSelected(null)} begin={beginTask} finish={finishTask} />}
    {supportOpen && <SupportDialog close={() => setSupportOpen(false)} />}
    {endConfirmOpen && <EndConfirmDialog close={() => setEndConfirmOpen(false)} complete={() => { setEndConfirmOpen(false); const activeTask = tasks.find((task) => task.status === "进行中"); if (activeTask) finishTask(activeTask); else { setPage("home"); notify("陪伴演示已结束"); } }} leaveOpen={() => { setEndConfirmOpen(false); setTasks((prev) => prev.map((task) => task.status === "进行中" ? { ...task, status: "待进行" } : task)); setPage("tasks"); notify("陪伴已结束，任务仍待进行"); }} />}
    {toast && <div className="toast" role="status"><CheckCircle2 size={19}/>{toast}</div>}
  </div>;
}

function Brand({ compact = false }: { compact?: boolean }) { return <div className={`brand ${compact ? "compact" : ""}`}><div className="brand-mark"><HeartHandshake size={22}/></div><div><strong>采安</strong>{!compact && <small>居家采样陪伴</small>}</div></div>; }

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}
function HomePage({ tasks, currentTask, go, openTask, begin, add }: { tasks: Task[]; currentTask: Task | null; go: (p: Page) => void; openTask: (t: Task) => void; begin: (t: Task) => void; add: () => void }) {
  const upcoming = tasks.filter((t) => t.status === "待进行").length;
  return <>
    <PageHeading eyebrow="居家采样陪伴" title={greeting} description="一步一步来，我们陪你一起准备。" action={<div className="date-stamp"><CalendarDays size={17}/>12月17日 星期四</div>} />
    <section className="home-grid">
      <div className="today-card"><div className="today-top"><span className="today-label"><span className="status-dot"/>下一项任务</span><span className="sample-pill">演示任务</span></div>
        {currentTask ? <><h2>{currentTask.title}</h2><p className="task-subtitle">{currentTask.kind} · {dateLabel(currentTask.date)}</p><div className="today-time"><Clock3 size={20}/><b>{currentTask.time}</b><span>计划开始</span></div><div className="today-card-footer"><span>准备好了再开始，不必着急。</span><button className="btn btn-light" onClick={() => begin(currentTask)}>开始陪伴 <ArrowRight size={17}/></button></div></> : <div className="no-task"><h2>目前没有待办任务</h2><p>需要时可以添加一个任务。</p><button className="btn btn-light" onClick={add}><Plus size={18}/>添加任务</button></div>}
        <div className="hero-decor"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><HeartHandshake size={62} strokeWidth={1.05}/></div>
      </div>
      <div className="side-cards"><article className="stat-card"><div className="stat-icon mint"><CalendarDays size={21}/></div><span>待进行</span><b>{upcoming}<small> 项</small></b><p>按计划安排，慢慢准备</p></article><article className="support-card"><div className="support-icon"><HeartHandshake size={22}/></div><div><b>感到不安也没关系</b><p>可以先暂停，或联系身边的人陪伴。</p></div><button aria-label="进入陪伴" onClick={() => go("companion")}><ArrowRight size={18}/></button></article></div>
    </section>
    <div className="section-row"><div><h2>任务安排</h2><p>清楚查看接下来的安排</p></div><button className="text-link" onClick={() => go("tasks")}>查看全部 <ArrowRight size={16}/></button></div>
    <div className="task-preview-list">{tasks.filter((t) => t.status !== "已完成").slice(0, 2).map((task) => <button key={task.id} className="task-preview" onClick={() => openTask(task)}><span className="task-calendar"><b>{dateLabel(task.date).split("月")[1].replace("日", "")}</b><small>{dateLabel(task.date).split("月")[0]}月</small></span><span className="task-preview-info"><b>{task.title}</b><small>{task.kind} · {task.time}</small></span><Status status={task.status}/><ArrowRight className="preview-arrow" size={18}/></button>)}{tasks.filter((t) => t.status !== "已完成").length === 0 && <div className="empty-inline">暂无安排。可以添加任务开始演示。</div>}</div>
    <div className="bottom-cards"><button className="info-tile" onClick={() => go("help")}><span className="tile-icon"><CircleHelp size={21}/></span><span><b>需要了解更多？</b><small>查看常见问题与使用说明</small></span><ArrowRight size={18}/></button><div className="safety-note"><ShieldCheck size={18}/><span>本页面仅作交互演示，不提供医疗判断或操作指导。</span></div></div>
  </>;
}

function Status({ status }: { status: Task["status"] }) { return <span className={`status status-${status === "已完成" ? "done" : status === "进行中" ? "active" : "pending"}`}>{status}</span>; }

function TasksPage({ tasks, add, open, begin }: { tasks: Task[]; add: () => void; open: (t: Task) => void; begin: (t: Task) => void }) {
  const [filter, setFilter] = useState("全部");
  const filters = ["全部", "待进行", "进行中", "已完成"];
  const filtered = tasks.filter((t) => filter === "全部" || t.status === filter);
  return <><PageHeading eyebrow="任务安排" title="我的任务" description="查看和管理你的采样安排。" action={<button className="btn btn-primary" onClick={add}><Plus size={19}/>新建任务</button>}/>
    <div className="filter-row">{filters.map((x) => <button key={x} className={filter === x ? "filter-active" : ""} onClick={() => setFilter(x)}>{x}<span>{x === "全部" ? tasks.length : tasks.filter((t) => t.status === x).length}</span></button>)}</div>
    <div className="task-list">{filtered.map((t) => <article className="task-row" key={t.id}><button className="task-row-main" onClick={() => open(t)}><span className="task-icon"><CalendarDays size={22}/></span><span className="task-row-text"><b>{t.title}</b><small>{t.kind}</small><small className="task-datetime">{dateLabel(t.date)}　{t.time}</small></span></button><div className="task-row-actions"><Status status={t.status}/>{t.status !== "已完成" && <button className="btn btn-outline btn-small" onClick={() => begin(t)}>{t.status === "进行中" ? "继续陪伴" : "开始"}</button>}<button className="arrow-only" aria-label="查看任务详情" onClick={() => open(t)}><ArrowRight size={19}/></button></div></article>)}{filtered.length === 0 && <div className="empty-state"><span><CalendarDays size={25}/></span><h3>这里还没有任务</h3><p>添加任务后，会显示在这里。</p><button className="btn btn-primary" onClick={add}><Plus size={18}/>新建任务</button></div>}</div>
  </>;
}

function TaskForm({ close, save }: { close: () => void; save: (t: Task) => void }) {
  const [title, setTitle] = useState("居家采样任务"); const [kind, setKind] = useState("常规采样"); const [date, setDate] = useState("2026-12-22"); const [time, setTime] = useState("09:00"); const [note, setNote] = useState(""); const [error, setError] = useState("");
  return <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}><section className="dialog form-dialog" role="dialog" aria-modal="true" aria-labelledby="form-title"><div className="dialog-head"><div><span className="eyebrow">任务安排</span><h2 id="form-title">添加任务</h2></div><button className="icon-button" onClick={close} aria-label="关闭"><X size={21}/></button></div>
    <p className="form-intro">填写简单安排即可，信息仅用于本次页面演示。</p>
    <label className="field-label">任务名称<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：居家采样任务" /></label>
    <label className="field-label">任务类型<select value={kind} onChange={(e) => setKind(e.target.value)}><option>常规采样</option><option>定期复查</option><option>其他安排</option></select><ChevronDown className="select-chevron" size={17}/></label>
    <div className="form-split"><label className="field-label">日期<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label><label className="field-label">时间<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label></div>
    <label className="field-label">备注 <span className="optional">选填</span><textarea rows={3} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="仅填写一般安排，不要填写个人或健康隐私信息" /></label>
    {error && <p className="form-error">{error}</p>}<div className="dialog-actions"><button className="btn btn-outline" onClick={close}>取消</button><button className="btn btn-primary" onClick={() => { if (!title.trim() || !date || !time) { setError("请填写任务名称、日期和时间。"); return; } save({ id: Date.now(), title: title.trim(), kind, date, time, status: "待进行", note: note.trim() || undefined }); }}>保存任务</button></div>
  </section></div>;
}

function TaskDialog({ task, close, begin, finish }: { task: Task; close: () => void; begin: (t: Task) => void; finish: (t: Task) => void }) {
  return <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}><section className="dialog" role="dialog" aria-modal="true"><div className="dialog-head"><div><span className="eyebrow">任务详情</span><h2>{task.title}</h2></div><button className="icon-button" onClick={close} aria-label="关闭"><X size={21}/></button></div><Status status={task.status}/><div className="detail-grid"><div><small>任务类型</small><b>{task.kind}</b></div><div><small>计划时间</small><b>{dateLabel(task.date)} · {task.time}</b></div></div>{task.note && <div className="detail-note"><small>备注</small><p>{task.note}</p></div>}<p className="demo-caption">这是演示任务信息，不代表真实医疗记录。</p><div className="dialog-actions"><button className="btn btn-outline" onClick={close}>关闭</button>{task.status !== "已完成" && <button className="btn btn-primary" onClick={() => task.status === "进行中" ? finish(task) : begin(task)}>{task.status === "进行中" ? "结束并标记完成" : "开始陪伴"}</button>}</div></section></div>;
}

function CompanionPage({ task, messages, chatText, setChatText, send, feeling, setFeeling, cameraOn, setCameraOn, support, finish }: { task: Task | null; messages: Message[]; chatText: string; setChatText: (s: string) => void; send: (s?: string) => void; feeling: string; setFeeling: (s: string) => void; cameraOn: boolean; setCameraOn: (v: boolean) => void; support: () => void; finish: () => void }) {
  const feelings = ["我还好", "有些紧张", "想有人陪"];
  return <><PageHeading eyebrow="陪伴模式" title="我在这里陪着你" description="你可以随时暂停，按自己的节奏来。" action={<span className="simulation-tag"><Sparkles size={15}/>模拟演示</span>}/>
    <div className="companion-layout">
      <section className="camera-card"><div className="camera-head"><div><span className="camera-title"><span className={`camera-indicator ${cameraOn ? "on" : ""}`}/>{cameraOn ? "模拟画面已开启" : "模拟画面已关闭"}</span><small>不会调用真实摄像头，也不会进行视觉识别</small></div><button className={`switch ${cameraOn ? "switch-on" : ""}`} onClick={() => setCameraOn(!cameraOn)} role="switch" aria-checked={cameraOn} aria-label="切换模拟画面"><i/></button></div>
        <div className={`camera-scene ${cameraOn ? "camera-scene-on" : ""}`}><div className="scene-sun"/><div className="scene-window"><span/><span/><span/><span/></div><div className="scene-plant"><i/><i/><b/></div><div className="scene-table"/><div className="scene-mug"/><div className="scene-overlay">{cameraOn ? <><div className="scene-illustration"><HeartHandshake size={48}/></div><span>温馨的演示画面</span></> : <><div className="camera-placeholder"><Activity size={30}/></div><span>开启模拟画面预览</span></>}</div><span className="scene-label">非真实影像</span></div>
        <div className="camera-foot"><span><ShieldCheck size={16}/>画面仅为界面演示</span><button className="text-link" onClick={() => setCameraOn(!cameraOn)}>{cameraOn ? "关闭画面" : "开启预览"}</button></div>
      </section>
      <section className="chat-card"><div className="chat-head"><div className="guide-avatar"><HeartHandshake size={21}/></div><div><b>采安陪伴</b><small>预设回复 · 非真实 AI</small></div><span className="online-status"><i/>演示中</span></div>
        <div className="feeling-box"><b>现在感觉怎么样？</b><div>{feelings.map((item) => <button key={item} onClick={() => { setFeeling(item); send(item); }}>{item}</button>)}</div></div>
        <div className="messages">{messages.map((message, i) => <div key={i} className={`message ${message.who === "me" ? "message-me" : ""}`}>{message.who === "guide" && <span className="mini-avatar"><HeartHandshake size={14}/></span>}<p>{message.text}</p></div>)}</div>
        {feeling && <div className="selected-feeling">当前感受：{feeling}<button onClick={() => setFeeling("")} aria-label="清除感受"><X size={13}/></button></div>}
        <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(); }}><input aria-label="输入消息" value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="可以和我说说话…"/><button type="button" className="mic-button" aria-label="模拟语音输入" onClick={() => send("这是模拟语音输入内容") }><Mic size={19}/></button><button type="submit" className="send-button" aria-label="发送"><Send size={18}/></button></form>
        <div className="chat-disclaimer">对话为预设内容，不提供医疗建议。</div>
      </section>
    </div>
    <section className="companion-bottom"><div className="active-task-info"><span className="task-icon"><CalendarDays size={21}/></span><div><small>当前任务</small><b>{task?.title ?? "自由陪伴演示"}</b></div></div><div className="companion-controls"><button className="btn btn-outline" onClick={support}><LifeBuoy size={18}/>需要帮助</button><button className="btn btn-primary" onClick={finish}><Check size={18}/>结束陪伴</button></div></section>
  </>;
}

function RecordsPage({ tasks, open }: { tasks: Task[]; open: (t: Task) => void }) {
  const [period, setPeriod] = useState("全部"); const finished = tasks.filter((t) => t.status === "已完成");
  return <><PageHeading eyebrow="任务回顾" title="采样记录" description="这里仅展示本次页面中的演示数据。"/>
    <div className="record-summary"><div><span className="record-icon"><CalendarDays size={21}/></span><small>任务总数</small><b>{tasks.length}</b></div><div><span className="record-icon"><CheckCircle2 size={21}/></span><small>已完成</small><b>{finished.length}</b></div><div><span className="record-icon"><Clock3 size={21}/></span><small>待进行</small><b>{tasks.filter((t) => t.status !== "已完成").length}</b></div></div>
    <div className="section-row records-title"><div><h2>历史任务</h2><p>完成情况一目了然</p></div><label className="select-wrap"><select value={period} onChange={(e) => setPeriod(e.target.value)}><option>全部</option><option>近一个月</option></select><ChevronDown size={15}/></label></div>
    <div className="task-list">{(period === "近一个月" ? finished.filter((t) => new Date(`${t.date}T00:00:00`) >= new Date("2026-11-17T00:00:00")) : finished).map((t) => <button className="record-row" key={t.id} onClick={() => open(t)}><span className="record-check"><Check size={17}/></span><span><b>{t.title}</b><small>{dateLabel(t.date)} · {t.kind}</small></span><Status status={t.status}/><ArrowRight size={18}/></button>)}{finished.length === 0 && <div className="empty-state"><span><Activity size={25}/></span><h3>还没有完成记录</h3><p>完成任务后，记录会显示在这里。</p></div>}</div>
    <p className="records-footnote"><ShieldCheck size={16}/> 不会保存真实健康信息，刷新后演示内容将重置。</p>
  </>;
}

function MorePage({ go }: { go: (p: Page) => void }) { return <><PageHeading eyebrow="更多" title="使用说明" description="简单了解这份网页演示。"/><section className="more-card"><div className="more-illustration"><HeartHandshake size={46}/></div><div><h2>陪你安心一点</h2><p>采安希望让居家采样相关的安排更清晰，也为需要陪伴时提供一个温和的入口。</p></div></section><div className="more-list"><button onClick={() => go("help")}><CircleHelp size={21}/><span><b>帮助与常见问题</b><small>了解页面功能和演示范围</small></span><ArrowRight size={18}/></button><button onClick={() => go("companion")}><MessageCircle size={21}/><span><b>打开陪伴演示</b><small>体验预设对话与模拟画面</small></span><ArrowRight size={18}/></button><div className="more-about"><ShieldCheck size={20}/><div><b>关于数据与隐私</b><p>本网页不登录、不收集身份信息、不连接服务器。任务内容只存在于当前页面，刷新后会清除。请勿填写个人或健康隐私信息。</p></div></div></div><p className="version-line">采安 · 网页交互演示</p></>; }

function HelpPage() {
  const questions = [
    ["这个页面会真的识别摄像头画面吗？", "不会。摄像头区域只是模拟画面，不会调用设备或识别实际操作。"],
    ["陪伴对话是真实 AI 回复吗？", "不是。当前内容由预设规则生成，仅用于展示交互方式。"],
    ["我的任务会被保存吗？", "不会。任务仅在当前页面会话中保留，刷新后将清除。请不要填写个人或健康隐私信息。"],
    ["如果我身体不舒服怎么办？", "请先停止当前活动，联系身边的人或医护人员。如遇紧急情况，请联系当地急救服务。演示页面不能代替专业帮助。"],
  ];
  const [open, setOpen] = useState<number | null>(0);
  return <><PageHeading eyebrow="帮助中心" title="常见问题" description="关于这个演示页面，你可能想了解这些。"/><div className="faq-list">{questions.map(([question, answer], i) => <article key={question} className={`faq-item ${open === i ? "faq-open" : ""}`}><button onClick={() => setOpen(open === i ? null : i)}><span>{question}</span><ChevronDown size={19}/></button>{open === i && <p>{answer}</p>}</article>)}</div><div className="help-contact"><Stethoscope size={22}/><div><b>需要专业协助？</b><p>请联系你的医护人员或当地医疗服务机构。</p></div></div></>;
}

function SupportDialog({ close }: { close: () => void }) { return <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}><section className="dialog support-dialog" role="dialog" aria-modal="true"><div className="support-dialog-icon"><LifeBuoy size={27}/></div><button className="icon-button support-close" aria-label="关闭" onClick={close}><X size={20}/></button><h2>先照顾好自己</h2><p>如果你感到明显不适，请先停止当前活动，告诉身边的人，并联系医护人员寻求帮助。</p><div className="emergency-note"><ShieldCheck size={18}/><span>如遇紧急情况，请联系当地急救服务。此演示页面不会拨打电话或发送求助信息。</span></div><button className="btn btn-primary support-confirm" onClick={close}>我知道了</button></section></div>; }

function EndConfirmDialog({ close, complete, leaveOpen }: { close: () => void; complete: () => void; leaveOpen: () => void }) { return <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}><section className="dialog end-dialog" role="dialog" aria-modal="true"><div className="support-dialog-icon"><CheckCircle2 size={26}/></div><h2>要结束陪伴了吗？</h2><p>如果任务已经完成，可以确认并添加到记录。也可以先结束陪伴，任务仍保留为待进行。</p><button className="btn btn-primary support-confirm" onClick={complete}>确认任务已完成</button><button className="btn btn-outline end-later" onClick={leaveOpen}>结束陪伴，稍后再继续</button></section></div>; }
