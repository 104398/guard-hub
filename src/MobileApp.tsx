import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LogItem } from "./types/domain";

type Role = "visitor" | "worker";
type MobileState = {
  updatedAt: number;
  activeFlow: string | null;
  taskStatus: string;
  selectedRobotName: string;
  eventTitle: string;
  eventLocation: string;
  visitorStatusText: string;
  workerStatusText: string;
  visitorNotice: string;
  workerNotice: string;
  logs: LogItem[];
};

const EMPTY_STATE: MobileState = {
  updatedAt: 0,
  activeFlow: null,
  taskStatus: "idle",
  selectedRobotName: "",
  eventTitle: "",
  eventLocation: "",
  visitorStatusText: "等待派发",
  workerStatusText: "任务状态：idle，操作：待接单",
  visitorNotice: "",
  workerNotice: "",
  logs: [],
};

export default function MobileApp() {
  const [state, setState] = useState<MobileState>(EMPTY_STATE);
  const role = useMemo<Role>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("role") === "worker" ? "worker" : "visitor";
  }, []);

  useEffect(() => {
    const sync = () => {
      const raw = localStorage.getItem("guardhub-mobile-state");
      if (!raw) return;
      try {
        setState(JSON.parse(raw) as MobileState);
      } catch {
        // ignore parse errors from transient writes
      }
    };
    sync();
    window.addEventListener("storage", sync);
    const timer = setInterval(sync, 700);
    return () => {
      window.removeEventListener("storage", sync);
      clearInterval(timer);
    };
  }, []);

  const notice = role === "visitor" ? state.visitorNotice : state.workerNotice;
  const status = role === "visitor" ? state.visitorStatusText : state.workerStatusText;
  const roleTitle = role === "visitor" ? "游客端" : "工作人员端";
  const roleTone = role === "visitor" ? "from-indigo-400 to-cyan-400" : "from-orange-400 to-amber-400";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(160deg,#EAF6FF_0%,#D9EDFF_60%,#CCE4FF_100%)] p-5">
      <div className="phone-shell w-[380px] rounded-[36px] border border-white/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,.18)]">
        <div className={`mb-3 rounded-2xl bg-gradient-to-r ${roleTone} p-3 text-white`}>
          <p className="text-[11px] uppercase tracking-[0.24em]">GuardHub Mobile</p>
          <h1 className="text-lg font-semibold">{roleTitle}</h1>
          <p className="text-xs opacity-90">最近同步：{state.updatedAt ? new Date(state.updatedAt).toLocaleTimeString("zh-CN") : "--:--:--"}</p>
        </div>

        <AnimatePresence>
          {notice ? (
            <motion.div
              key={notice}
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              className={`mb-3 rounded-xl px-3 py-2 text-xs ${
                role === "visitor" ? "bg-indigo-100 text-indigo-700" : "bg-orange-100 text-orange-700"
              }`}
            >
              {notice}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="space-y-2">
          <InfoRow label="事件" value={state.eventTitle || "暂无事件"} />
          <InfoRow label="位置" value={state.eventLocation || "-"} />
          <InfoRow label="机器人" value={state.selectedRobotName || "-"} />
          <InfoRow label="状态" value={status} />
          <InfoRow label="任务流转" value={state.taskStatus} />
        </div>

        <div className="mt-4 rounded-2xl border border-white/70 bg-white/75 p-3">
          <h2 className="mb-2 text-xs font-semibold text-slate-700">实时日志</h2>
          <div className="max-h-40 space-y-1 overflow-auto">
            {state.logs.length === 0 ? (
              <p className="text-xs text-slate-500">等待管控中心触发任务...</p>
            ) : (
              state.logs.slice(-6).map((log) => (
                <p key={log.id} className="text-[11px] text-slate-600">
                  <span className="mr-2 font-mono text-slate-400">{log.time}</span>
                  {log.message}
                </p>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/70 bg-white/70 px-3 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-sm font-medium text-slate-700">{value}</p>
    </div>
  );
}
