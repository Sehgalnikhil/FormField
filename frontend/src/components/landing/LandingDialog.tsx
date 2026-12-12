"use client";
import { useEffect, useRef, type ReactNode } from "react";

export function LandingDialog({ label, dismiss, children }: { label: string; dismiss: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    return ()=>{ dialog?.close(); opener?.focus({preventScroll:true}); };
  },[]);
  return <dialog ref={ref} className="ff-dialog" aria-labelledby={label}
    onCancel={e=>{e.preventDefault();dismiss();}} onClick={e=>{if(e.target===e.currentTarget)dismiss();}}>
    {children}
  </dialog>;
}
