import { AlertCircle, LoaderCircle, SearchX } from "lucide-react";
import type { ReactNode } from "react";

export function Spinner({ label = "Loading" }: { label?: string }) {
  return <div className="spinner-wrap" role="status"><LoaderCircle className="spin" size={22} /><span>{label}</span></div>;
}

export function PageLoading() {
  return <div className="page-loading"><Spinner label="Getting everything ready" /></div>;
}

export function ErrorPanel({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="state-panel error-panel"><span className="state-icon"><AlertCircle size={22} /></span><h2>Something went wrong</h2><p>{message}</p>{retry && <button className="button button-secondary" onClick={retry}>Try again</button>}</div>;
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="state-panel"><span className="state-icon"><SearchX size={22} /></span><h2>{title}</h2><p>{detail}</p>{action}</div>;
}

export function SectionHeading({ eyebrow, title, detail, action }: { eyebrow?: string; title: string; detail?: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{detail && <p>{detail}</p>}</div>{action}</div>;
}

export function Notice({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "success" | "info" }) {
  return <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</div>;
}

