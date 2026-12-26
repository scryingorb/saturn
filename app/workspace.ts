import type { FormEvent } from "react";
import {
  dateKey,
  fromDate,
  fresh,
  key,
  names,
  nextTask,
  pause,
  restore,
  shift,
  started,
  timeLeft,
  timeText,
  timer,
  toggle,
  type Entry,
  type Plan,
  type Forecast,
  type Place,
} from "@/lib/planner";
import { route, pages } from "./ui";
import { reply } from "./sessions";
import type { Dialog } from "./dialogs";
import { registerShortcuts } from "./shortcuts";

// A single store keeps the two timer deadlines alive as views mount and unmount.
// Only planner data is persistent. Dialogs, questions and active sessions stay in the tab.
export function createWorkspace() {
  let now = Date.now(),
    today = dateKey(new Date(now)),
    day = today,
    month = day,
    page = route();
  let unsafe = false,
    db: Plan;
  try {
    db = restore(window.localStorage, day);
  } catch {
    unsafe = true;
    db = fresh(day);
  }
  let focus = timer(db.duration * 60),
    breath = timer(60);
  let dialog: Dialog | null = null,
    removed: { task: Entry; selected: boolean } | null = null;
  let asked = "",
    answer = "",
    notice = "",
    offerUndo = false,
    noticeId: number | undefined;
  function read() {
    return {
      db,
      now,
      day,
      month,
      page,
      focus,
      breath,
      dialog,
      asked,
      answer,
      notice,
      offerUndo,
      undo: !!removed,
      unsafe,
    };
  }
  let snapshot = read();
  const listeners = new Set<() => void>();
  function emit() {
    if (snapshot.db !== db || snapshot.unsafe !== unsafe) save();
    snapshot = read();
    for (const fn of listeners) fn();
  }
  function save() {
    if (!unsafe)
      try {
        localStorage.setItem(key, JSON.stringify(db));
      } catch {
        unsafe = true;
      }
  }
  function announce(text: string, undo = false) {
    notice = text;
    offerUndo = undo;
    clearTimeout(noticeId);
    noticeId = window.setTimeout(
      () => {
        notice = "";
        offerUndo = false;
        emit();
      },
      undo ? 6200 : 3000,
    );
  }
  function move(date: string) {
    if (day !== date && !started(focus)) {
      db = { ...db, selected: nextTask(db.tasks, date) };
      focus = timer(db.duration * 60);
    }
    day = date;
  }
  function tick(force = false) {
    const ms = Date.now();
    if (
      !force &&
      Math.floor(ms / 1000) === Math.floor(now / 1000) &&
      !(page === "breathe" && breath.until)
    )
      return;
    now = ms;
    const date = dateKey(new Date(now));
    if (date !== today) {
      if (day === today) move(date);
      today = date;
    }
    if (focus.until && focus.until <= now) {
      focus = pause(focus, now);
      announce("Focus session complete");
    }
    if (breath.until && breath.until <= now) {
      breath = pause(breath, now);
      announce("Breathing session complete");
    }
    const active = focus.until ? focus : breath.until ? breath : null;
    const title =
      (active ? timeText(timeLeft(active, now)) + " · " : "") +
      "Saturn — " +
      pages.find((p) => p[0] === page)?.[1];
    if (document.title !== title) document.title = title;
    if (
      force ||
      active ||
      snapshot.focus !== focus ||
      snapshot.breath !== breath ||
      snapshot.day !== day ||
      Math.floor(snapshot.now / 60000) !== Math.floor(ms / 60000)
    )
      emit();
  }
  function play(isBreath: boolean) {
    if (isBreath) {
      if (focus.until) {
        focus = pause(focus, now);
        announce("Focus paused");
      }
      breath = toggle(breath, now);
    } else {
      if (breath.until) {
        breath = pause(breath, now);
        announce("Breathing paused");
      }
      focus = toggle(focus, now);
    }
  }
  function choose(id?: string, start = false, confirmed = false) {
    dialog = null;
    if ((id || null) === db.selected) {
      if (start) play(false);
      return;
    }
    if (started(focus) && !confirmed) {
      dialog = { kind: "confirm", id, start };
      return;
    }
    db = { ...db, selected: id || null };
    focus = timer(db.duration * 60);
    if (start) play(false);
  }
  function navigate() {
    const target = route();
    if (target === "today") move(today);
    page = target;
    dialog = null;
    window.scrollTo(0, 0);
    tick(true);
  }
  function act(action: string) {
    now = Date.now();
    const [op, k] = action.split(":"),
      t = db.tasks.find((x) => x.id === k);
    switch (op) {
      case "go":
        if (page === k) navigate();
        else window.location.hash = k;
        return;
      case "close":
        dialog = null;
        break;
      case "calendar":
        month = day;
        dialog = { kind: op };
        break;
      case "new":
      case "edit":
      case "moodlog":
      case "choose":
      case "settings":
      case "clear":
      case "duration":
      case "weather":
        dialog = { kind: op, id: k };
        break;
      case "month": {
        const d = fromDate(month);
        d.setDate(1);
        d.setMonth(d.getMonth() + Number(k));
        month = dateKey(d);
        break;
      }
      case "week":
        move(shift(day, +k));
        break;
      case "today":
      case "day":
        move(k || today);
        dialog = null;
        break;
      case "done": {
        if (!t) return;
        const tasks = db.tasks.map((x) =>
          x === t ? { ...t, done: !t.done, sample: false } : x,
        );
        db = { ...db, tasks };
        if (!t.done && db.selected === k) {
          db.selected = nextTask(tasks, t.date);
          focus = timer(db.duration * 60);
        }
        announce(t.done ? "Task reopened" : "Task complete");
        break;
      }
      case "remove":
        if (!t) return;
        removed = { task: t, selected: db.selected === k };
        db = { ...db, tasks: db.tasks.filter((x) => x !== t) };
        if (removed.selected) {
          db.selected = null;
          focus = timer(db.duration * 60);
        }
        dialog = null;
        announce("Task removed", true);
        break;
      case "undo":
        if (!removed) return;
        db = { ...db, tasks: [...db.tasks, removed.task] };
        move(removed.task.date);
        if (removed.selected && !db.selected) db.selected = removed.task.id;
        removed = null;
        announce("Task restored");
        break;
      case "select":
      case "pick":
        choose(k, op === "select");
        break;
      case "confirm":
        if (dialog?.kind === "confirm") choose(dialog.id, dialog.start, true);
        break;
      case "toggle":
      case "breath":
        play(op === "breath");
        break;
      case "reset":
        focus = timer(db.duration * 60);
        break;
      case "restart":
        breath = timer(60);
        break;
      case "minutes":
        if (+k !== db.duration) {
          db = { ...db, duration: +k };
          focus = timer(+k * 60);
        }
        dialog = null;
        break;
      case "scene":
        db = { ...db, scene: db.scene === "day" ? "night" : "day" };
        break;
      case "mood": {
        const moods = { ...db.moods };
        if (moods[day] === +k) {
          delete moods[day];
          announce("Check-in removed");
        } else {
          moods[day] = +k;
          announce(names[+k] + " · Check-in saved");
        }
        db = { ...db, moods };
        break;
      }
      case "clearYes":
        db = { ...db, tasks: db.tasks.filter((t) => !t.sample) };
        if (db.selected && !db.tasks.some((t) => t.id === db.selected)) {
          db.selected = null;
          focus = timer(db.duration * 60);
        }
        dialog = null;
        break;
      case "again":
        answer = reply(answer);
        break;
      case "asknew":
        answer = asked = "";
        break;
      default:
        return;
    }
    tick(true);
  }
  function ask(question: string) {
    asked = question;
    answer = reply(answer);
    return { message: answer, source: "built-in" };
  }
  function addTask(
    title: string,
    time: string,
    date = today,
    tag = 0,
    id?: string,
  ) {
    const prior = db.tasks.find((t) => t.id === id);
    const item = {
      id: prior?.id || globalThis.crypto?.randomUUID?.() || "t" + Date.now(),
      title,
      time,
      date,
      tag,
      done: prior?.done || false,
    };
    const tasks = prior
      ? db.tasks.map((t) => (t === prior ? item : t))
      : [...db.tasks, item];
    db = { ...db, tasks };
    move(date);
    if (!db.selected && !started(focus) && !item.done) db.selected = item.id;
    announce(prior ? "Changes saved" : "Task added");
    return item;
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    for (const el of form.querySelectorAll<HTMLInputElement>(
      "input[required]",
    )) {
      if (!el.value.trim()) {
        el.setCustomValidity("Please enter a value.");
        el.reportValidity();
        el.oninput = () => el.setCustomValidity("");
        return;
      }
    }
    if (form.id === "task")
      addTask(f.title.trim(), f.time, f.date, +f.tag, form.dataset.id);
    if (form.id === "settings") {
      db = {
        ...db,
        name: f.name.trim(),
        scene: f.scene === "night" ? "night" : "day",
      };
      announce("Preferences saved");
    }
    if (form.id === "question") ask(f.q.trim());
    dialog = null;
    tick(true);
  }
  function forecast(weather: Forecast | null, place: Place | null) {
    db = { ...db, weather, place };
    emit();
  }
  function mount() {
    save();
    tick(true);
    const wake = () => tick(true);
    const id = window.setInterval(() => tick(), 100);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    window.addEventListener("hashchange", navigate, options);
    document.addEventListener("visibilitychange", wake, options);
    document.addEventListener(
      "keydown",
      (e) => {
        if (
          dialog ||
          (e.target instanceof Element &&
            e.target.matches("input,textarea,select,button,a")) ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.repeat
        )
          return;
        if (e.key.toLowerCase() === "n" && page === "today") {
          e.preventDefault();
          act("new");
        }
        if (e.code === "Space" && page !== "ask") {
          e.preventDefault();
          act(page === "breathe" ? "breath" : "toggle");
        }
        if (e.key === "Escape") act("go:today");
      },
      options,
    );
    registerShortcuts(
      controller,
      (title, time) => {
        const item = addTask(title, time);
        act("go:today");
        emit();
        return item;
      },
      (question) => {
        const result = ask(question);
        act("go:ask");
        emit();
        return result;
      },
    );
    return () => {
      controller.abort();
      clearInterval(id);
      clearTimeout(noticeId);
    };
  }
  return {
    act,
    mount,
    submit,
    forecast,
    snapshot: () => snapshot,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
