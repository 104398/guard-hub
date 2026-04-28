export type RobotStatus =
  | "idle"
  | "patrolling"
  | "onTheWay"
  | "handling"
  | "guiding"
  | "carrying"
  | "charging"
  | "batterySwap"
  | "lowBattery";

export type EventType = "injury" | "roadCollapse" | "visitorGuide";
export type EventLevel = "critical" | "high" | "normal";

export type TaskStatus =
  | "idle"
  | "created"
  | "robotRecommended"
  | "robotSelected"
  | "functionSelected"
  | "dispatched"
  | "onTheWay"
  | "arrived"
  | "handling"
  | "completed"
  | "archived";

export type RobotFunction = "dispatch" | "carryGoods" | "batterySwap" | "changeRobot";

export type Point = { x: number; y: number };

export type Robot = {
  id: string;
  name: string;
  status: RobotStatus;
  battery: number;
  area: string;
  currentTask: string;
  connection: "online" | "weak";
  health: "normal" | "warning";
  position: Point;
};

export type DemoEvent = {
  id: string;
  type: EventType;
  title: string;
  level: EventLevel;
  location: string;
  targetLocation?: string;
  source: string;
  position: Point;
  recommendedRobotId: string;
  etaSeconds: number;
};

export type LogType = "system" | "event" | "robot" | "worker" | "visitor" | "done" | "warning";

export type LogItem = {
  id: string;
  message: string;
  type: LogType;
  time: string;
};
