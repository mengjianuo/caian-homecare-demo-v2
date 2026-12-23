import { useEffect, useId, useRef, useState } from 'react';
import { phoneHref } from './taskData';
import { Dialog } from './ui';
import './hospital-contact.css';

export type Hospital = { name: string; phone: string };

export const hospitalStorageKey = 'caian.homecare.v2.hospital';

export function readHospital(): Hospital | null {
  try {
    const saved = JSON.parse(localStorage.getItem(hospitalStorageKey) ?? 'null');
    if (typeof saved?.name !== 'string' || typeof saved.phone !== 'string') return null;
    const hospital = { name: saved.name.trim(), phone: saved.phone.trim() };
    return hospital.name && hospital.name.length <= 80 && hospital.phone.length <= 32 && phoneHref(hospital.phone) ? hospital : null;
  } catch {
    return null;
  }
}

export function saveHospital(value: Hospital | null): boolean {
  try {
    if (value) {
      const normalized = { name: value.name.trim(), phone: value.phone.trim() };
      if (!normalized.name || normalized.name.length > 80 || normalized.phone.length > 32 || !phoneHref(normalized.phone)) return false;
      localStorage.setItem(hospitalStorageKey, JSON.stringify(normalized));
    } else localStorage.removeItem(hospitalStorageKey);
    return true;
  } catch {
    return false;
  }
}

export function HospitalContactDialog({ hospital, close, onSave, onRemove }: {
  hospital: Hospital | null;
  close: () => void;
  onSave: (value: Hospital) => boolean;
  onRemove: () => boolean;
}) {
  const [name, setName] = useState(hospital?.name ?? '');
  const [phone, setPhone] = useState(hospital?.phone ?? '');
  const [error, setError] = useState<'name' | 'phone' | 'storage' | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const cancelRemove = useRef<HTMLButtonElement>(null);
  const errorId = useId();
  const helpId = useId();

  useEffect(() => {
    if (confirmRemove) cancelRemove.current?.focus();
  }, [confirmRemove]);

  function cancel() {
    if (!confirmRemove) { close(); return; }
    setConfirmRemove(false);
    setError(null);
    window.requestAnimationFrame(() => nameInput.current?.focus());
  }

  const errorText = error === 'name' ? '请填写医院名称。' : error === 'phone'
    ? '请填写有效的医院电话，座机请带区号。'
    : '当前浏览器无法保存这项更改，请稍后重试。';

  return <Dialog title={confirmRemove ? '移除医院电话？' : hospital ? '编辑医院电话' : '添加医院电话'} close={cancel}>
    {confirmRemove ? <>
      <p>移除后，需要重新添加号码才能从陪伴页拨打这家医院。</p>
      {error && <p id={errorId} role="alert" className="form-error">{errorText}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn btn-outline" ref={cancelRemove} onClick={cancel}>取消</button>
        <button type="button" className="btn btn-danger" onClick={() => { if (onRemove()) close(); else setError('storage'); }}>确认移除</button>
      </div>
    </> : <form className="task-form hospital-contact-form" onSubmit={(event) => {
      event.preventDefault();
      const value = { name: name.trim(), phone: phone.trim() };
      if (!value.name) { setError('name'); nameInput.current?.focus(); return; }
      if (!phoneHref(value.phone)) { setError('phone'); phoneInput.current?.focus(); return; }
      if (onSave(value)) close();
      else setError('storage');
    }} noValidate>
      <p className="hospital-contact-help" id={helpId}>请填写你确认过的医院电话。号码只保存在此浏览器。</p>
      <label>医院名称<input ref={nameInput} value={name} maxLength={80} required
        autoComplete="off" aria-invalid={error === 'name' || undefined}
        aria-describedby={error === 'name' ? errorId : undefined}
        onChange={(event) => { setName(event.target.value); setError(null); }} /></label>
      <label>医院电话<input ref={phoneInput} value={phone} maxLength={32} required
        dir="ltr" type="tel" inputMode="tel" autoComplete="off"
        aria-invalid={error === 'phone' || undefined}
        aria-describedby={error === 'phone' ? `${helpId} ${errorId}` : helpId}
        onChange={(event) => { setPhone(event.target.value); setError(null); }} /></label>
      {error && <p id={errorId} className="form-error" role="alert">{errorText}</p>}
      <div className="dialog-actions">
        {hospital && <button type="button" className="btn btn-text hospital-contact-remove" onClick={() => { setError(null); setConfirmRemove(true); }}>移除号码</button>}
        <button type="button" className="btn btn-outline" onClick={close}>取消</button>
        <button type="submit" className="btn btn-primary">保存号码</button>
      </div>
    </form>}
  </Dialog>;
}
