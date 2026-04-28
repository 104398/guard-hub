import type { DemoEvent, Point, Robot, RobotFunction } from "../types/domain";

export const MAP_POINTS: Record<string, Point> = {
  southGate: { x: 16, y: 82 },
  serviceHall: { x: 65, y: 24 },
  conference: { x: 75, y: 60 },
  reception: { x: 42, y: 53 },
  chargeStation: { x: 84, y: 84 },
  guardHubSupply: { x: 25, y: 20 },
  plazaA: { x: 35, y: 42 },
  roadB: { x: 57, y: 68 },
};

export const INITIAL_ROBOTS: Robot[] = [
  {
    id: "r1",
    name: "GoMate-01",
    status: "patrolling",
    battery: 86,
    area: "A 区主路",
    currentTask: "日常巡逻",
    connection: "online",
    health: "normal",
    position: { x: 30, y: 65 },
  },
  {
    id: "r2",
    name: "GoMate-02",
    status: "idle",
    battery: 82,
    area: "接待中心",
    currentTask: "待命",
    connection: "online",
    health: "normal",
    position: { x: 46, y: 52 },
  },
  {
    id: "r3",
    name: "GoMate-03",
    status: "lowBattery",
    battery: 22,
    area: "南门巡逻线",
    currentTask: "低电返航",
    connection: "weak",
    health: "warning",
    position: { x: 20, y: 78 },
  },
];

export const EVENTS: Record<"injury" | "roadCollapse" | "visitorGuide", DemoEvent> = {
  injury: {
    id: "e-injury",
    type: "injury",
    title: "人员受伤急救事件",
    level: "critical",
    location: "A 区广场",
    source: "游客端语音报警",
    position: MAP_POINTS.plazaA,
    recommendedRobotId: "r2",
    etaSeconds: 45,
  },
  roadCollapse: {
    id: "e-road",
    type: "roadCollapse",
    title: "路面塌陷设施故障",
    level: "high",
    location: "B 区主路",
    source: "巡逻上报",
    position: MAP_POINTS.roadB,
    recommendedRobotId: "r1",
    etaSeconds: 65,
  },
  visitorGuide: {
    id: "e-guide",
    type: "visitorGuide",
    title: "访客引路接待",
    level: "normal",
    location: "园区南门入口",
    targetLocation: "政务服务大厅",
    source: "访客端/服务台",
    position: MAP_POINTS.southGate,
    recommendedRobotId: "r2",
    etaSeconds: 45,
  },
};

export const FUNCTION_CONFIG: Record<
  "injury" | "roadCollapse" | "visitorGuide",
  Array<{ key: RobotFunction; name: string; desc: string }>
> = {
  injury: [
    { key: "dispatch", name: "派遣", desc: "携带急救包前往现场并展开处置" },
    { key: "carryGoods", name: "搬运物资", desc: "搬运急救补给与警示物资" },
    { key: "batterySwap", name: "自主换电", desc: "电量不足时先补能再执行" },
    { key: "changeRobot", name: "更换机器人", desc: "改派更优机器人接替任务" },
  ],
  roadCollapse: [
    { key: "dispatch", name: "派遣", desc: "机器人前往塌陷点前置排查" },
    { key: "carryGoods", name: "搬运物资", desc: "前往 GuardHub 物资点拿取路障后前往故障点" },
    { key: "batterySwap", name: "自主换电", desc: "先执行换电再恢复可调度状态" },
    { key: "changeRobot", name: "更换机器人", desc: "改派其他机器人执行" },
  ],
  visitorGuide: [
    { key: "dispatch", name: "派遣", desc: "先到访客位置再引导至目标地点" },
    { key: "carryGoods", name: "搬运物资", desc: "递送文件、接待包、会议物料" },
    { key: "batterySwap", name: "自主换电", desc: "前往换电站补能后再接待" },
    { key: "changeRobot", name: "更换机器人", desc: "改派更近且电量更高机器人" },
  ],
};
