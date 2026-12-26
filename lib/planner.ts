import {
  normalizeTaskTime,
  readPlannerStorage,
  remainingSeconds,
} from "./saturn.ts";

export const names = ["Calm", "Good", "Okay", "Scattered", "Tired"];
export const categories = ["Personal", "Work", "Wellness", "Study"];
export const lengths = [5, 15, 25, 45, 60];
export const key = "saturn.studio.1";
export type Entry = {
  id: string;
  title: string;
  date: string;
  time: string;
  tag: number;
  done: boolean;
  sample?: boolean;
};
export type Place = {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
};
export type Forecast = {
  location: string;
  temp: number;
  feels: number;
  wind: number;
  high: number;
  low: number;
  code: number;
  rain: number | null;
  at: number;
};
export type Plan = {
  name: string;
  scene: "day" | "night";
  tasks: Entry[];
  moods: Record<string, number>;
  duration: number;
  selected: string | null;
  weather: Forecast | null;
  place: Place | null;
};
export const pad = (n: number) => String(n).padStart(2, "0");
export const dateKey = (d: Date) =>
  String(d.getFullYear()).padStart(4, "0") +
  "-" +
  pad(d.getMonth() + 1) +
  "-" +
  pad(d.getDate());
export const fromDate = (s: string) => new Date(s + "T12:00:00");
export const shift = (k: string, n: number) => {
  const d = fromDate(k);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
export const pretty = (
  k: string,
  o: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  },
) => fromDate(k).toLocaleDateString("en-US", o);
export const weekStart = (k: string) =>
  shift(k, -((fromDate(k).getDay() + 6) % 7));
export const display = (t: string) =>
  t
    ? (+t.slice(0, 2) % 12 || 12) +
      t.slice(2) +
      " " +
      (+t.slice(0, 2) >= 12 ? "PM" : "AM")
    : "Anytime";
export const sorted = (tasks: Entry[], day: string) =>
  tasks
    .filter((t) => t.date === day)
    .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
export const nextTask = (tasks: Entry[], day: string) =>
  sorted(tasks, day).find((t) => !t.done)?.id ?? null;

const demo: [string, string, number, boolean?][] = [
  ["Morning walk", "08:00", 2, true],
  ["Weekly team sync", "09:00", 1, true],
  ["Sketch onboarding flow", "10:30", 1],
  ["Lunch with Maya", "12:30", 0],
  ["Review interview notes", "14:00", 3],
  ["Water the plants", "17:00", 0],
];
export function fresh(day: string, examples = false): Plan {
  return {
    name: "William",
    moods: {},
    tasks: examples
      ? demo.map(([title, time, tag, done], i) => ({
          id: "x" + i,
          title,
          date: day,
          time,
          tag,
          done: !!done,
          sample: true,
        }))
      : [],
    duration: 25,
    scene: "day",
    selected: examples ? "x2" : null,
    weather: null,
    place: null,
  };
}
const dateValid = (s: unknown) =>
  typeof s === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  dateKey(fromDate(s)) === s;
const shortText = (s: unknown, n: number) =>
  typeof s === "string" && s.trim() && s.length <= n;
export function restore(storage: Pick<Storage, "getItem">, day: string): Plan {
  const raw = storage.getItem(key);
  if (raw === null) {
    // The original list had no dates. Only a truly new device gets the example day.
    if (
      storage.getItem("saturn.tasks") === null &&
      storage.getItem("saturn.mood") === null
    )
      return fresh(day, true);
    const { tasks, mood } = readPlannerStorage(storage, names);
    const plan = fresh(day);
    plan.tasks = tasks.map(({ id, title, time, completed }) => ({
      id: encodeURIComponent(id),
      title,
      time,
      done: completed,
      date: day,
      tag: 0,
    }));
    if (mood) plan.moods[day] = names.indexOf(mood);
    plan.selected = nextTask(plan.tasks, day);
    return plan;
  }
  const d: Plan = JSON.parse(raw);
  const ids = new Set<string>();
  if (
    !d ||
    !shortText(d.name, 24) ||
    !["day", "night"].includes(d.scene) ||
    !lengths.includes(d.duration) ||
    !d.moods ||
    typeof d.moods !== "object" ||
    Array.isArray(d.moods) ||
    !Object.entries(d.moods).every(
      ([k, v]) => dateValid(k) && Number.isInteger(v) && !!names[v],
    ) ||
    !Array.isArray(d.tasks) ||
    !d.tasks.every((t) => {
      if (
        !t ||
        typeof t.id !== "string" ||
        !t.id ||
        t.id.includes(":") ||
        ids.has(t.id) ||
        !dateValid(t.date) ||
        !shortText(t.title, 100) ||
        typeof t.done !== "boolean" ||
        (t.sample !== undefined && typeof t.sample !== "boolean") ||
        !Number.isInteger(t.tag) ||
        !categories[t.tag] ||
        typeof t.time !== "string" ||
        normalizeTaskTime(t.time) !== t.time
      )
        return false;
      ids.add(t.id);
      return true;
    }) ||
    (d.selected !== null && !ids.has(d.selected)) ||
    (d.weather !== null &&
      (!d.weather ||
        !d.place ||
        !shortText(d.place.name, 240) ||
        !shortText(d.weather.location, 240) ||
        ![
          d.place.latitude,
          d.place.longitude,
          d.weather.temp,
          d.weather.feels,
          d.weather.high,
          d.weather.low,
          d.weather.wind,
          d.weather.at,
          d.weather.code,
        ].every(Number.isFinite) ||
        (d.weather.rain !== null && !Number.isFinite(d.weather.rain))))
  )
    throw Error("Unreadable plan");
  const selected = d.tasks.find((t) => t.id === d.selected);
  if (selected && (selected.date !== day || selected.done))
    d.selected = nextTask(d.tasks, day);
  return d;
}

export type Timer = { length: number; left: number; until: number };
export const timer = (seconds: number): Timer => ({
  length: seconds,
  left: seconds,
  until: 0,
});
export const timeLeft = (t: Timer, now: number) =>
  t.until ? Math.min(t.length, remainingSeconds(t.until, now)) : t.left;
export const started = (t: Timer) =>
  !!t.until || (t.left > 0 && t.left < t.length);
export const pause = (t: Timer, now: number): Timer => ({
  ...t,
  left: timeLeft(t, now),
  until: 0,
});
export function toggle(t: Timer, now: number): Timer {
  if (t.until) return pause(t, now);
  const left = t.left || t.length;
  return { ...t, left, until: now + left * 1000 };
}
export function timeText(seconds: number) {
  return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
}
export function breathing(t: Timer, now: number) {
  const pos =
    Math.max(
      0,
      t.until ? t.length - (t.until - now) / 1000 : t.length - t.left,
    ) % 16;
  const phase = !t.until
    ? !t.left
      ? "Well done"
      : started(t)
        ? "Paused"
        : "Take a breath"
    : ["Inhale", "Hold", "Exhale", "Rest"][Math.floor(pos / 4)];
  const scale = pos < 4 ? pos / 4 : pos < 8 ? 1 : pos < 12 ? (12 - pos) / 4 : 0;
  return {
    phase,
    scale: (0.63 + scale * 0.37).toFixed(3),
    turn: (pos / 16) * 360 + "deg",
  };
}
