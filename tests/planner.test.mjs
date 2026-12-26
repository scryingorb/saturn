import { test } from "node:test";
import assert from "node:assert/strict";
import {
  breathing,
  dateKey,
  fromDate,
  fresh,
  key,
  nextTask,
  pause,
  restore,
  shift,
  sorted,
  timer,
  toggle,
  timeLeft,
  timeText,
  weekStart,
} from "../lib/planner.ts";

const day = "2026-06-17",
  read = (values) => restore({ getItem: (k) => values[k] ?? null }, day);
test("Only a fresh browser gets the six removable examples", () => {
  const demo = read({});
  assert.equal(demo.tasks.length, 6);
  assert.equal(demo.tasks.filter((t) => t.done).length, 2);
  assert.equal(demo.selected, "x2");
  assert.equal(
    demo.tasks.every((t) => t.sample),
    true,
  );
  assert.deepEqual(read({ "saturn.tasks": "[]" }), fresh(day));
  assert.deepEqual(read({ [key]: JSON.stringify(fresh(day)) }), fresh(day));
});
test("The old undated list migrates once and keeps titles, mood, times and completion", () => {
  const old = {
    "saturn.tasks": JSON.stringify([
      { id: "a:b", title: "Walk", completed: false, time: "7:10 PM" },
      { id: "b", title: "Read", completed: true, time: "" },
    ]),
    "saturn.mood": "Calm",
  };
  const plan = read(old);
  assert.equal(plan.tasks.length, 2);
  assert.deepEqual(plan.tasks[0], {
    id: "a%3Ab",
    title: "Walk",
    done: false,
    time: "19:10",
    date: day,
    tag: 0,
  });
  assert.equal(plan.tasks[1].done, true);
  assert.equal(plan.moods[day], 0);
  assert.equal(plan.selected, "a%3Ab");
  plan.tasks = [];
  plan.selected = null;
  assert.deepEqual(read({ ...old, [key]: JSON.stringify(plan) }), plan);
});
test("Unreadable plans fail closed and invalid values never reach the view", () => {
  for (const data of [
    null,
    { ...fresh(day), tasks: [{}] },
    { ...fresh(day), duration: 0 },
    { ...fresh(day), moods: { [day]: 5 } },
    { ...fresh(day), weather: {} },
  ])
    assert.throws(() => read({ [key]: JSON.stringify(data) }));
  assert.throws(() => read({ "saturn.tasks": "invalid" }));
});
test("Date navigation keeps earlier tasks and changes the idle selection", () => {
  const previous = shift(day, -1);
  const plan = fresh(previous, true);
  plan.tasks.push({
    id: "new",
    date: day,
    title: "Buy tea",
    time: "",
    done: false,
    tag: 0,
  });
  const result = read({ [key]: JSON.stringify(plan) });
  assert.equal(result.selected, "new");
  assert.equal(sorted(result.tasks, previous).length, 6);
  assert.equal(nextTask(result.tasks, previous), "x2");
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(shift("2028-02-28", 1), "2028-02-29");
  assert.equal(dateKey(fromDate(day)), day);
});
test("A breathing break preserves the paused deadline and the timer restarts after completion", () => {
  const playing = toggle(timer(1500), 1000);
  const paused = pause(playing, 10000);
  assert.equal(timeText(paused.left), "24:51");
  const resumed = toggle(paused, 70000);
  assert.equal(timeLeft(resumed, 70000), 1491);
  const end = pause(resumed, 2000000);
  assert.equal(timeText(end.left), "00:00");
  assert.equal(toggle(end, 2000000).left, 1500);
});
test("Breathing cues repeat every sixteen seconds and stop at a minute", () => {
  const t = toggle(timer(60), 1000);
  assert.deepEqual(
    [0, 4, 8, 12, 16, 59].map(
      (seconds) => breathing(t, seconds * 1000 + 1000).phase,
    ),
    ["Inhale", "Hold", "Exhale", "Rest", "Inhale", "Exhale"],
  );
  assert.equal(breathing(pause(t, 2000), 5000).phase, "Paused");
  assert.equal(breathing(pause(t, 61000), 61000).phase, "Well done");
});
