import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EVENTS, FUNCTION_CONFIG, INITIAL_ROBOTS, MAP_POINTS } from "./data/scenarios";
import type { DemoEvent, LogItem, LogType, Point, Robot, RobotFunction, TaskStatus } from "./types/domain";

type ActiveFlow = "injury" | "roadCollapse" | "visitorGuide" | null;
type RouteTone = "blue" | "cyan" | "orange";
type RouteSegment = {
  id: string;
  from: Point;
  to: Point;
  label: string;
  tone: RouteTone;
};
type MobileNotice = { id: string; side: "visitor" | "worker"; text: string };

const TASK_STEPS: TaskStatus[] = [
  "created",
  "robotRecommended",
  "robotSelected",
  "functionSelected",
  "dispatched",
  "onTheWay",
  "arrived",
  "handling",
  "completed",
  "archived",
];

const levelColor: Record<string, string> = {
  critical: "bg-red-500",
  high: "bg-orange-400",
  normal: "bg-cyan-500",
};

const logColor: Record<LogType, string> = {
  system: "bg-slate-200 text-slate-700",
  event: "bg-blue-100 text-blue-700",
  robot: "bg-cyan-100 text-cyan-700",
  worker: "bg-orange-100 text-orange-700",
  visitor: "bg-indigo-100 text-indigo-700",
  done: "bg-green-100 text-green-700",
  warning: "bg-red-100 text-red-700",
};

const now = () => new Date().toLocaleTimeString("zh-CN", { hour12: false });

export default function App() {
  const [robots, setRobots] = useState<Robot[]>(INITIAL_ROBOTS);
  const [activeFlow, setActiveFlow] = useState<ActiveFlow>(null);
  const [activeEvent, setActiveEvent] = useState<DemoEvent | null>(null);
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>(null);
  const [selectedFunction, setSelectedFunction] = useState<RobotFunction | null>(null);
  const [taskStatus, setTaskStatus] = useState<TaskStatus>("idle");
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [robotPos, setRobotPos] = useState<Record<string, { x: number; y: number }>>(
    INITIAL_ROBOTS.reduce((acc, item) => ({ ...acc, [item.id]: item.position }), {})
  );
  const [visitorPos, setVisitorPos] = useState<{ x: number; y: number } | null>(null);
  const [routePlan, setRoutePlan] = useState<RouteSegment[]>([]);
  const [activeRouteIndex, setActiveRouteIndex] = useState(-1);
  const [completedRouteCount, setCompletedRouteCount] = useState(0);
  const [mobileNotices, setMobileNotices] = useState<MobileNotice[]>([]);
  const [workerAction, setWorkerAction] = useState("待接单");

  const selectedRobot = robots.find((r) => r.id === selectedRobotId);
  const recommendation = useMemo(
    () => robots.find((r) => r.id === (activeEvent?.recommendedRobotId ?? "")),
    [robots, activeEvent]
  );
  const stepIndex = (status: TaskStatus) => TASK_STEPS.indexOf(status);

  const addLog = (message: string, type: LogType = "system") => {
    setLogs((prev) => [...prev.slice(-10), { id: `${Date.now()}-${Math.random()}`, message, type, time: now() }]);
  };
  const pushNotice = (side: "visitor" | "worker", text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setMobileNotices((prev) => [...prev.slice(-3), { id, side, text }]);
    setTimeout(() => {
      setMobileNotices((prev) => prev.filter((n) => n.id !== id));
    }, 2500);
  };

  const patchRobot = (id: string, patch: Partial<Robot>) => {
    setRobots((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const triggerFlow = (flow: "injury" | "roadCollapse" | "visitorGuide") => {
    const evt = EVENTS[flow];
    setActiveFlow(flow);
    setActiveEvent(evt);
    setSelectedRobotId(evt.recommendedRobotId);
    setSelectedFunction(null);
    setTaskStatus("robotRecommended");
    setVisitorPos(flow === "visitorGuide" ? MAP_POINTS.southGate : null);
    setRoutePlan([]);
    setActiveRouteIndex(-1);
    setCompletedRouteCount(0);
    setWorkerAction("待接单");
    addLog(`系统生成事件：${evt.title} @ ${evt.location}`, "event");
    addLog(`推荐机器人：${robots.find((r) => r.id === evt.recommendedRobotId)?.name ?? "-"}，预计 ${evt.etaSeconds}s`, "robot");
    pushNotice("worker", `新任务：${evt.title}`);
    pushNotice("visitor", flow === "visitorGuide" ? "已创建引路服务" : "已创建应急服务");
  };

  useEffect(() => {
    if (selectedRobotId && taskStatus === "robotRecommended") {
      setTaskStatus("robotSelected");
    }
  }, [selectedRobotId, taskStatus]);

  const runMission = () => {
    if (!activeEvent || !selectedRobot || !selectedFunction || !activeFlow) return;
    const start = robotPos[selectedRobot.id];
    const plan: RouteSegment[] = [];

    if (activeFlow === "roadCollapse" && selectedFunction === "carryGoods") {
      plan.push(
        {
          id: "road-1",
          from: start,
          to: MAP_POINTS.guardHubSupply,
          label: "第一段：前往物资点",
          tone: "orange",
        },
        {
          id: "road-2",
          from: MAP_POINTS.guardHubSupply,
          to: activeEvent.position,
          label: "第二段：前往塌陷点",
          tone: "orange",
        }
      );
    } else if (activeFlow === "visitorGuide" && selectedFunction === "dispatch") {
      plan.push(
        {
          id: "guide-1",
          from: start,
          to: activeEvent.position,
          label: "第一段：先接访客",
          tone: "cyan",
        },
        {
          id: "guide-2",
          from: activeEvent.position,
          to: MAP_POINTS.serviceHall,
          label: "第二段：引导至大厅",
          tone: "cyan",
        }
      );
    } else {
      plan.push({
        id: "single-1",
        from: start,
        to: selectedFunction === "carryGoods" ? MAP_POINTS.guardHubSupply : activeEvent.position,
        label: "执行路径",
        tone: "blue",
      });
    }

    setRoutePlan(plan);
    setActiveRouteIndex(0);
    setCompletedRouteCount(0);
    setTaskStatus("dispatched");
    patchRobot(selectedRobot.id, {
      status: selectedFunction === "carryGoods" ? "carrying" : "onTheWay",
      currentTask: `${activeEvent.title}-${selectedFunction}`,
    });
    addLog(`${selectedRobot.name} 已接收任务：${selectedFunction}`, "robot");

    setTaskStatus("onTheWay");
    setRobotPos((prev) => ({ ...prev, [selectedRobot.id]: plan[0].to }));
    addLog(`${selectedRobot.name} 奔赴中（${plan[0].label}）`, "robot");
    setWorkerAction("已接单");
    pushNotice("worker", `${selectedRobot.name} 已开始执行`);
    pushNotice("visitor", "机器人正在前往目标点位");

    setTimeout(() => {
      setCompletedRouteCount(1);
      if (activeFlow === "roadCollapse" && selectedFunction === "carryGoods" && plan[1]) {
        addLog(`${selectedRobot.name} 已到 GuardHub 物资点，完成装载`, "robot");
        setActiveRouteIndex(1);
        setRobotPos((prev) => ({ ...prev, [selectedRobot.id]: plan[1].to }));
        addLog(`${selectedRobot.name} 继续执行（${plan[1].label}）`, "robot");
      } else if (activeFlow === "visitorGuide" && selectedFunction === "dispatch" && plan[1]) {
        setTaskStatus("arrived");
        addLog(`${selectedRobot.name} 已接到访客，进入第二段引导`, "visitor");
        setVisitorPos(activeEvent.position);
        setActiveRouteIndex(1);
        setRobotPos((prev) => ({ ...prev, [selectedRobot.id]: plan[1].to }));
        setVisitorPos(plan[1].to);
        pushNotice("visitor", "已接到您，正在前往政务服务大厅");
      } else {
        setActiveRouteIndex(-1);
      }

      setTimeout(() => {
        if (plan[1]) {
          setCompletedRouteCount(2);
          setActiveRouteIndex(-1);
        }
        setTaskStatus("arrived");
        addLog(`${selectedRobot.name} 已到达 ${activeFlow === "visitorGuide" ? "政务服务大厅" : activeEvent.location}`, "done");
        setWorkerAction("已到达");
        pushNotice("worker", "机器人已到达现场");

        setTimeout(() => {
          setTaskStatus("handling");
          addLog(activeFlow === "injury" ? "现场急救处置中，通知安保与120" : activeFlow === "roadCollapse" ? "现场警戒中，运维工单已派发" : "访客引导服务进行中", "worker");
          setWorkerAction("处理中");

          setTimeout(() => {
            setTaskStatus("completed");
            patchRobot(selectedRobot.id, { status: "idle", currentTask: "待命", area: "任务完成点" });
            addLog("任务完成，等待归档", "done");
            setWorkerAction("待确认完成");
            pushNotice("visitor", "服务已完成，请确认评价");
            pushNotice("worker", "任务完成，等待归档");
          }, 2400);
        }, 1400);
      }, 1400);
    }, 1800);
  };

  const archiveTask = () => {
    setTaskStatus("archived");
    addLog("任务已归档，数据写入演示记录", "done");
    setWorkerAction("已归档");
    pushNotice("worker", "任务已归档");
  };

  const resetDemo = () => {
    setRobots(INITIAL_ROBOTS);
    setActiveFlow(null);
    setActiveEvent(null);
    setSelectedRobotId(null);
    setSelectedFunction(null);
    setTaskStatus("idle");
    setVisitorPos(null);
    setRobotPos(INITIAL_ROBOTS.reduce((acc, item) => ({ ...acc, [item.id]: item.position }), {}));
    setRoutePlan([]);
    setActiveRouteIndex(-1);
    setCompletedRouteCount(0);
    setMobileNotices([]);
    setWorkerAction("待接单");
    setLogs([]);
  };

  const visitorStatusText =
    taskStatus === "completed"
      ? "您已到达目标地点，服务完成"
      : taskStatus === "handling" && activeFlow === "visitorGuide"
      ? "请跟随机器人前进"
      : taskStatus === "onTheWay"
      ? "机器人正在前往您的位置"
      : "等待派发";
  const workerStatusText = `任务状态：${taskStatus}，操作：${workerAction}`;

  useEffect(() => {
    const payload = {
      updatedAt: Date.now(),
      activeFlow,
      taskStatus,
      selectedRobotName: selectedRobot?.name ?? "",
      eventTitle: activeEvent?.title ?? "",
      eventLocation: activeEvent?.location ?? "",
      visitorStatusText,
      workerStatusText,
      visitorNotice: mobileNotices.find((n) => n.side === "visitor")?.text ?? "",
      workerNotice: mobileNotices.find((n) => n.side === "worker")?.text ?? "",
      logs: logs.slice(-8),
    };
    localStorage.setItem("guardhub-mobile-state", JSON.stringify(payload));
  }, [activeFlow, activeEvent, logs, mobileNotices, selectedRobot?.name, taskStatus, visitorStatusText, workerStatusText]);

  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#F8FBFF_0%,#EAF6FF_45%,#DCEEFF_100%)] p-5 text-slate-700">
      <div className="glass strong-glass mb-4 flex items-center justify-between rounded-panel px-5 py-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-blue-500">GuardHub Command Center</p>
          <h1 className="text-xl font-semibold text-blue-700">GuardHub 园区轮足机器人虚拟管控中心</h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span>{new Date().toLocaleString("zh-CN")}</span>
          <span className="pill">演示模式</span>
          <span className="pill bg-green-100 text-green-700">系统运行正常</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <section className="col-span-3 glass rounded-panel p-3">
          <h2 className="mb-3 text-sm font-semibold text-blue-700">机器人状态</h2>
          <div className="space-y-2">
            {robots.map((robot) => {
              const selected = selectedRobotId === robot.id;
              const recommended = activeEvent?.recommendedRobotId === robot.id;
              return (
                <motion.button
                  whileHover={{ y: -2, scale: 1.02 }}
                  key={robot.id}
                  className={`w-full rounded-card border p-3 text-left transition ${
                    selected ? "border-blue-400 shadow-[0_0_16px_rgba(22,119,255,.25)]" : "border-white/70"
                  } ${robot.status === "lowBattery" ? "bg-orange-50/90" : "bg-white/70"}`}
                  onClick={() => setSelectedRobotId(robot.id)}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <strong>{robot.name}</strong>
                    {recommended && <span className="pill bg-cyan-100 text-cyan-700">推荐</span>}
                  </div>
                  <p className="text-xs">状态：{robot.status}</p>
                  <p className="text-xs">电量：{robot.battery}%</p>
                  <p className="text-xs">区域：{robot.area}</p>
                  <p className="text-xs">任务：{robot.currentTask}</p>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${robot.battery < 25 ? "bg-orange-400" : "bg-cyan-500"}`}
                      style={{ width: `${robot.battery}%` }}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        <section className="col-span-6 glass rounded-panel p-3">
          <div className="mb-2 flex flex-wrap gap-2">
            <ActionBtn className="bg-red-500" onClick={() => triggerFlow("injury")} text="模拟人员受伤" />
            <ActionBtn className="bg-orange-500" onClick={() => triggerFlow("roadCollapse")} text="模拟路面塌陷" />
            <ActionBtn className="bg-cyan-500" onClick={() => triggerFlow("visitorGuide")} text="模拟人员指引" />
            <ActionBtn className="bg-slate-500" onClick={resetDemo} text="重置演示场景" />
          </div>

          <div className="relative h-[430px] rounded-card border border-blue-100 bg-[#EAF4FF] p-3">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(22,119,255,.1),transparent_40%),linear-gradient(rgba(30,64,175,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(30,64,175,.08)_1px,transparent_1px)] [background-size:100%_100%,36px_36px,36px_36px]" />
            {[
              ["南门入口", MAP_POINTS.southGate],
              ["政务服务大厅", MAP_POINTS.serviceHall],
              ["会议楼", MAP_POINTS.conference],
              ["接待中心", MAP_POINTS.reception],
              ["充换电站", MAP_POINTS.chargeStation],
              ["GuardHub 物资点", MAP_POINTS.guardHubSupply],
            ].map(([name, p]) => (
              <div key={String(name)} className="map-label" style={{ left: `${(p as any).x}%`, top: `${(p as any).y}%` }}>
                {name}
              </div>
            ))}

            {activeEvent && (
              <motion.div
                className={`absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ${levelColor[activeEvent.level]}`}
                style={{ left: `${activeEvent.position.x}%`, top: `${activeEvent.position.y}%` }}
                animate={{ scale: [1, 1.25, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
            )}

            {selectedRobotId && routePlan.length > 0 && stepIndex(taskStatus) >= stepIndex("dispatched") && (
              <svg className="absolute inset-0 h-full w-full">
                <defs>
                  <linearGradient id="route-blue" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1677FF" />
                    <stop offset="100%" stopColor="#22D3EE" />
                  </linearGradient>
                  <linearGradient id="route-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#00A3FF" />
                    <stop offset="100%" stopColor="#22D3EE" />
                  </linearGradient>
                  <linearGradient id="route-orange" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FB923C" />
                    <stop offset="100%" stopColor="#FACC15" />
                  </linearGradient>
                </defs>
                {routePlan.map((segment, index) => {
                  const isActive = index === activeRouteIndex;
                  const isDone = index < completedRouteCount;
                  const gradientId =
                    segment.tone === "orange" ? "route-orange" : segment.tone === "cyan" ? "route-cyan" : "route-blue";
                  return (
                    <g key={segment.id}>
                      <line
                        x1={`${segment.from.x}%`}
                        y1={`${segment.from.y}%`}
                        x2={`${segment.to.x}%`}
                        y2={`${segment.to.y}%`}
                        stroke={`url(#${gradientId})`}
                        strokeWidth={isActive ? 5 : 3}
                        strokeDasharray={isDone ? "0" : "7 6"}
                        opacity={isDone ? 0.45 : 1}
                        style={isActive ? { filter: "drop-shadow(0 0 8px rgba(34,211,238,.8))" } : undefined}
                      />
                      <text
                        x={`${(segment.from.x + segment.to.x) / 2}%`}
                        y={`${(segment.from.y + segment.to.y) / 2 - 2}%`}
                        textAnchor="middle"
                        fontSize="10"
                        fill={isActive ? "#0f172a" : "#475569"}
                      >
                        {segment.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {robots.map((r) => (
              <motion.div
                key={r.id}
                className={`absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${
                  selectedRobotId === r.id ? "bg-blue-600 shadow-[0_0_12px_rgba(22,119,255,.65)]" : "bg-sky-400"
                }`}
                animate={{
                  left: `${robotPos[r.id].x}%`,
                  top: `${robotPos[r.id].y}%`,
                }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
              />
            ))}

            {visitorPos && (
              <motion.div
                className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500"
                animate={{ left: `${visitorPos.x}%`, top: `${visitorPos.y}%` }}
                transition={{ duration: 1.2 }}
              />
            )}
          </div>

          <div className="mt-3 grid grid-cols-10 gap-1">
            {TASK_STEPS.map((step) => {
              const idx = TASK_STEPS.indexOf(step);
              const current = TASK_STEPS.indexOf(taskStatus);
              return (
                <div key={step} className={`rounded-full px-1 py-1 text-center text-[10px] ${idx <= current ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                  {step}
                </div>
              );
            })}
          </div>
        </section>

        <section className="col-span-3 space-y-3">
          <div className="glass rounded-panel p-3">
            <h2 className="mb-2 text-sm font-semibold text-blue-700">事件与调度面板</h2>
            {activeEvent ? (
              <>
                <div className="rounded-card border border-white/70 bg-white/70 p-2 text-xs">
                  <p>类型：{activeEvent.title}</p>
                  <p>等级：{activeEvent.level}</p>
                  <p>位置：{activeEvent.location}</p>
                  <p>来源：{activeEvent.source}</p>
                  <p>状态：{taskStatus}</p>
                </div>
                <div className="mt-2 rounded-card border border-cyan-100 bg-cyan-50/80 p-2 text-xs">
                  推荐机器人：{recommendation?.name}（ETA {activeEvent.etaSeconds}s）
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(FUNCTION_CONFIG[activeFlow!] ?? []).map((f) => (
                    <motion.button
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      key={f.key}
                      className={`rounded-xl border p-2 text-left text-xs ${
                        selectedFunction === f.key ? "border-blue-400 bg-blue-50" : "border-white/70 bg-white/80"
                      }`}
                      onClick={() => {
                        setSelectedFunction(f.key);
                        setTaskStatus("functionSelected");
                        addLog(`已选择功能：${f.name}`, "system");
                      }}
                    >
                      <p className="font-semibold text-slate-700">{f.name}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{f.desc}</p>
                    </motion.button>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <ActionBtn text="执行功能" className="bg-blue-600" onClick={runMission} />
                  <ActionBtn text="归档任务" className="bg-green-600" onClick={archiveTask} />
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">请先触发模拟事件。</p>
            )}
          </div>

          <div className="glass rounded-panel p-3">
            <h3 className="mb-2 text-sm font-semibold text-blue-700">移动端入口（独立页面）</h3>
            <p className="mb-3 text-xs text-slate-600">
              手机端已独立为单独页面，Web 主界面不再展示手机卡片。
            </p>
            <div className="grid grid-cols-1 gap-2">
              <ActionBtn
                text="打开游客端页面"
                className="bg-indigo-500"
                onClick={() => window.open("/mobile?role=visitor", "_blank")}
              />
              <ActionBtn
                text="打开工作人员端页面"
                className="bg-orange-500"
                onClick={() => window.open("/mobile?role=worker", "_blank")}
              />
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              提示：在新标签页打开后，状态会跟随当前 Web 调度流程自动联动。
            </p>
          </div>
        </section>
      </div>

      <div className="glass mt-4 rounded-panel p-3">
        <h2 className="mb-2 text-sm font-semibold text-blue-700">系统日志</h2>
        <div className="max-h-44 space-y-2 overflow-auto pr-1">
          <AnimatePresence>
            {logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-xs"
              >
                <span className="w-16 font-mono text-slate-500">{log.time}</span>
                <span className={`rounded-full px-2 py-0.5 ${logColor[log.type]}`}>{log.type}</span>
                <span>{log.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function ActionBtn({ text, onClick, className }: { text: string; onClick: () => void; className: string }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`rounded-xl px-3 py-1.5 text-xs font-medium text-white shadow-[0_0_16px_rgba(0,163,255,.28)] ${className}`}
    >
      {text}
    </motion.button>
  );
}
