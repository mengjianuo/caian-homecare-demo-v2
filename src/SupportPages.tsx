import { useId, useRef } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft, Bell, CalendarClock, ChevronDown, ChevronRight, CircleHelp,
  HeartHandshake, ShieldCheck, Trash2, UserRound, X,
} from "lucide-react";
import "./support.css";

type Reminder = { id: number; title: string; date: string; time: string };

function SupportHeading({ title, description, onBack }: { title: string; description?: string; onBack?: () => void }) {
  return (
    <header className="support-heading">
      {onBack && (
        <button type="button" className="support-back" onClick={onBack}>
          <ArrowLeft size={19} aria-hidden="true" /> 返回
        </button>
      )}
      <h1 id="page-title" tabIndex={-1}>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  );
}

function SupportBadge({ children }: { children: ReactNode }) {
  return <span className="support-badge" aria-hidden="true">{children}</span>;
}

export function ProfilePage({ onHelp, onClear }: { onHelp: () => void; onClear: () => void }) {
  const clearDialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <div className="support-page">
      <SupportHeading title="我的" />
      <section className="support-profile" aria-label="个人空间">
        <SupportBadge><UserRound size={26} /></SupportBadge>
        <h2>我的采安</h2>
      </section>
      <section className="support-section" aria-labelledby="support-service-title">
        <h2 id="support-service-title">服务与设置</h2>
        <div className="support-panel">
          <button type="button" className="support-row" onClick={onHelp}>
            <SupportBadge><CircleHelp size={21} /></SupportBadge>
            <span className="support-row-text"><strong>帮助中心</strong><span>使用方法与常见问题</span></span>
            <ChevronRight className="support-row-arrow" size={20} aria-hidden="true" />
          </button>
          <details className="support-disclosure">
            <summary className="support-row">
              <SupportBadge><ShieldCheck size={21} /></SupportBadge>
              <span className="support-row-text"><strong>隐私与数据</strong><span>管理此设备上的任务和记录</span></span>
              <ChevronDown className="support-row-arrow" size={20} aria-hidden="true" />
            </summary>
            <div className="support-disclosure-content">
              <p>任务、记录、陪伴进度和医院电话保存在当前浏览器。</p>
              <button type="button" className="support-clear" onClick={() => clearDialog.current?.showModal()}>
                <Trash2 size={18} aria-hidden="true" /> 清除本机数据
              </button>
            </div>
          </details>
        </div>
      </section>
      <dialog ref={clearDialog} className="support-clear-dialog" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <header><h2 id={titleId}>清除本机数据？</h2><button type="button" className="support-close" aria-label="关闭" onClick={() => clearDialog.current?.close()}><X size={20} /></button></header>
        <p id={descriptionId}>此浏览器中的任务、记录、陪伴进度和医院电话会被删除，清除后无法恢复。</p>
        <div className="support-dialog-actions">
          <button type="button" className="support-cancel" autoFocus onClick={() => clearDialog.current?.close()}>取消</button>
          <button type="button" className="support-confirm" onClick={() => { clearDialog.current?.close(); onClear(); }}>确认清除</button>
        </div>
      </dialog>
    </div>
  );
}

const questions = [
  { question: "怎么安排采样任务？", answer: "在「任务」点「新建任务」，选好日期和时间后保存。需要变更时，打开任务详情编辑。" },
  { question: "在哪里看完成记录？", answer: "在任务详情里点「标记完成」。已完成的任务在「记录」中查看。" },
  { question: "怎么给医院打电话？", answer: "在「陪伴」里添加你确认过的医院电话。之后点「打给医院」会打开设备的拨号应用。预约号码也可以单独保存在任务详情里。" },
  { question: "为什么打不开摄像头？", answer: "在浏览器的站点权限里允许使用摄像头，再回到「陪伴」重试。" },
  { question: "摄像头画面会保存吗？", answer: "采安不会录像、保存或上传摄像头画面。离开陪伴页面时摄像头会关闭。" },
];

export function HelpPage({ onBack }: { onBack: () => void }) {
  return (
    <div className="support-page">
      <SupportHeading title="帮助中心" onBack={onBack} />
      <section className="support-section" aria-labelledby="support-faq-title">
        <h2 id="support-faq-title">常见问题</h2>
        <div className="support-panel">
          {questions.map(({ question, answer }) => (
            <details className="support-disclosure" key={question}>
              <summary className="support-row">
                <strong>{question}</strong><ChevronDown className="support-row-arrow" size={20} aria-hidden="true" />
              </summary>
              <div className="support-answer"><p>{answer}</p></div>
            </details>
          ))}
        </div>
      </section>
      <section className="support-care" aria-labelledby="support-care-title">
        <SupportBadge><HeartHandshake size={24} /></SupportBadge>
        <div><h2 id="support-care-title">需要专业帮助？</h2><p>如有身体不适，请联系医护人员。遇到紧急情况，请联系当地急救服务。</p></div>
      </section>
    </div>
  );
}

const displayDate = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "short" });
const displayOtherYear = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "short" });

function reminderDate(date: string) {
  const day = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(day.getTime())) return date;
  return (day.getFullYear() === new Date().getFullYear() ? displayDate : displayOtherYear).format(day);
}

export function NotificationsPage({ items, onOpen, onBack }: { items: Reminder[]; onOpen: (id: number) => void; onBack: () => void }) {
  const reminders = [...items].sort((left, right) => `${left.date}T${left.time}`.localeCompare(`${right.date}T${right.time}`));

  return (
    <div className="support-page">
      <SupportHeading title="任务提醒" description={reminders.length ? "即将到来的采样安排" : undefined} onBack={onBack} />
      {reminders.length ? (
        <ul className="support-panel support-reminders">
          {reminders.map((item) => (
            <li key={item.id}>
              <button type="button" className="support-row" onClick={() => onOpen(item.id)}>
                <SupportBadge><CalendarClock size={22} /></SupportBadge>
                <span className="support-row-text">
                  <strong>{item.title}</strong>
                  <time dateTime={`${item.date}T${item.time}`}>{reminderDate(item.date)} {item.time}</time>
                </span>
                <ChevronRight className="support-row-arrow" size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="support-panel support-reminders-empty">
          <SupportBadge><Bell size={25} /></SupportBadge>
          <h2>暂无任务提醒</h2>
          <p>有即将开始的任务时，会在这里显示。</p>
        </div>
      )}
    </div>
  );
}
