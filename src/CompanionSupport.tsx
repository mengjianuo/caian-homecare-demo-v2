import { useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Copy, HeartHandshake, Phone } from "lucide-react";
import "./companion-support.css";

export type SupportView = "overview" | "quiet" | "next" | "unwell";

type Hospital = { name: string; phone: string; href: string };

type SupportProps = {
  view: SupportView;
  onView: (view: SupportView) => void;
  hospital?: Hospital;
  onAddHospital: () => void;
  onDial: () => void;
  onEditHospital: () => void;
  onAppointmentContact?: () => void;
};

const questionMessage = "您好，我不清楚这次采样该怎么安排。请问这次由谁来采？我现在需要做什么？";

function ContactActions({ hospital, onAddHospital, onDial, onEditHospital, onAppointmentContact }: Omit<SupportProps, "view" | "onView">) {
  const appointment = onAppointmentContact && <button type="button" className="btn btn-outline support-appointment-action" aria-haspopup="dialog" onClick={onAppointmentContact}>
    <Phone size={19} aria-hidden="true" />联系预约医护人员
  </button>;
  return <div className="support-hospital">
    {hospital ? <>
      <a className="btn support-hospital-action" href={hospital.href} onClick={onDial}>
        <Phone size={20} aria-hidden="true" />
        <span className="support-hospital-text">打给医院<small>{hospital.name} · <bdi>{hospital.phone}</bdi></small></span>
      </a>
      <button className="btn btn-text support-hospital-edit" type="button" onClick={onEditHospital}>修改号码</button>
      {appointment}
    </> : <>
      {appointment}
      <button className={`btn ${appointment ? "btn-outline support-appointment-action" : "support-hospital-action"}`} type="button" onClick={onAddHospital}>
        {!appointment && <Phone size={20} aria-hidden="true" />}添加医院电话
      </button>
    </>}
  </div>;
}

function ContactScript() {
  const [feedback, setFeedback] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(questionMessage);
      setFeedback("已复制，可以粘贴到消息里。");
    } catch {
      textRef.current?.focus();
      textRef.current?.select();
      setFeedback("请手动复制选中的文字。");
    }
  }

  return <div className="support-script">
    <label htmlFor="care-contact-script">可以照着这段话问医院</label>
    <textarea id="care-contact-script" ref={textRef} readOnly rows={4} value={questionMessage} />
    <button className="btn btn-outline" type="button" onClick={() => void copyScript()}><Copy size={18} aria-hidden="true" />复制这段话</button>
    <span className="support-copy-feedback" role="status">{feedback}</span>
  </div>;
}

export function CompanionSupport({ view, onView, ...hospitalActions }: SupportProps) {
  const backTo = view === "next" ? "quiet" : "overview";
  return <section className={`care-support care-support-${view}`} aria-labelledby="care-support-heading">
    {view !== "overview" && <button className="btn btn-text support-return" type="button" onClick={() => onView(backTo)}>
      <ArrowLeft size={18} aria-hidden="true" />{view === "next" ? "回到休息页" : "返回陪伴"}
    </button>}
    {view === "overview" && <>
      <h2 id="care-support-heading" tabIndex={-1}>现在需要什么帮助？</h2>
      <div className="support-primary-actions">
        <button className="btn btn-primary" type="button" onClick={() => onView("quiet")}><HeartHandshake size={22} aria-hidden="true" />先陪我缓一下</button>
        <button className="btn btn-outline" type="button" onClick={() => onView("unwell")}>身体不舒服<ChevronRight size={19} aria-hidden="true" /></button>
      </div>
      <ContactActions {...hospitalActions} onAppointmentContact={undefined} />
    </>}
    {view === "quiet" && <>
      <h2 id="care-support-heading" tabIndex={-1}>现在可以先停一下</h2>
      <p>你不用马上决定接下来做什么。想停在这里多久都可以。</p>
      <div className="support-quiet-actions">
        <button className="btn btn-outline" type="button" onClick={() => onView("next")}>我不知道接下来怎么做<ChevronRight size={18} aria-hidden="true" /></button>
        <button className="btn btn-text" type="button" onClick={() => onView("unwell")}>身体不舒服</button>
      </div>
    </>}
    {view === "next" && <>
      <h2 id="care-support-heading" tabIndex={-1}>不知道下一步，可以先问清楚</h2>
      <p>没安排、没准备，也可以先停下来问。你现在不用开始采样。</p>
      <ContactScript />
      <ContactActions {...hospitalActions} />
    </>}
    {view === "unwell" && <>
      <h2 id="care-support-heading" tabIndex={-1}>身体不舒服，先停下来</h2>
      <p className="support-emergency">如果需要紧急帮助，请立即用手机拨打当地急救电话。</p>
      <ContactActions {...hospitalActions} />
    </>}
  </section>;
}
