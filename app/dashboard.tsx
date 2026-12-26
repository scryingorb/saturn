import {
  categories,
  dateKey,
  display,
  fromDate,
  names,
  pretty,
  shift,
  sorted,
  timeLeft,
  timeText,
  weekStart,
  type Entry,
  type Plan,
  type Timer,
} from "@/lib/planner";
import { Btn, Ib, Icon, PlayTimer, weatherIcon } from "./ui";
import { Face } from "./mood";
function TaskRow({
  item: t,
  selected,
  playing,
}: {
  item: Entry;
  selected: boolean;
  playing: boolean;
}) {
  return (
    <li className={"task " + (t.done ? "completed" : selected ? "picked" : "")}>
      <Btn
        op={"done:" + t.id}
        className="tick"
        label={(t.done ? "Reopen " : "Complete ") + t.title}
        pressed={t.done}
      >
        {t.done && <Icon name="Check" size={15} />}
      </Btn>
      <Btn op={"edit:" + t.id} className="taskText">
        <b>{t.title}</b>
        <span className="when">
          <Icon name="Clock3" size={14} />
          {display(t.time)}
        </span>
      </Btn>
      <span className={"tag t" + t.tag}>{categories[t.tag]}</span>
      {t.done ? (
        <span className="spacer" />
      ) : (
        <Ib
          op={"select:" + t.id}
          icon={selected && playing ? "Pause" : "Play"}
          label={selected && playing ? "Pause focus" : "Focus on " + t.title}
          className="rowplay"
          size={16}
        />
      )}
      <Ib
        op={"edit:" + t.id}
        icon="Ellipsis"
        label={"Edit or remove " + t.title}
        className="more"
        size={20}
      />
    </li>
  );
}
export function Dashboard({
  db,
  day,
  now,
  focus,
  title,
  undo,
}: {
  db: Plan;
  day: string;
  now: number;
  focus: Timer;
  title?: string;
  undo: boolean;
}) {
  const current = new Date(now),
    today = dateKey(current),
    hour = current.getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening",
    w = db.weather,
    rows = sorted(db.tasks, day),
    done = rows.filter((t) => t.done).length,
    mood = db.moods[day];
  const days = Array.from({ length: 7 }, (_, i) => shift(weekStart(day), i));
  const planned = new Set(db.tasks.map((t) => t.date));
  return (
    <main className="bounds dashboard">
      <div className="welcome">
        <div>
          <Btn op="calendar" className="date" label="Pick a date">
            <Icon name="CalendarDays" size={17} />
            {pretty(day)}
            <Icon name="ChevronDown" size={15} />
          </Btn>
          <h1>
            {day === today ? (
              <>
                Good {greeting}
                <span className="comma">,</span>{" "}
                <em>{db.name.split(" ")[0]}.</em>
              </>
            ) : day === shift(today, 1) ? (
              <>
                Tomorrow’s <em>plan.</em>
              </>
            ) : (
              <>
                {pretty(day, { month: "long", day: "numeric" })}
                <em>.</em>
              </>
            )}
          </h1>
        </div>
        <div className="conditions">
          <time id="clock">
            {current.toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
          <span />
          <Btn op="weather" className="weather" label="Weather">
            <Icon name={w ? weatherIcon(w.code) : "CloudSun"} size={23} />
            <span>
              {w ? (
                Math.round(w.temp) + "°F · " + w.location
              ) : (
                <>
                  <span className="wideWeather">Check weather</span>
                  <span className="shortWeather">Weather</span>
                </>
              )}
            </span>
            <Icon name="ChevronDown" size={16} />
          </Btn>
        </div>
      </div>
      <div className="layout">
        <section className="plan card">
          <header>
            <h2>
              {day === today
                ? "Today’s plan"
                : pretty(day, { weekday: "long" }) + "’s plan"}
            </h2>
            <Btn op="new" className="primary add">
              <Icon name="Plus" />
              Add task
            </Btn>
          </header>
          <div className="week">
            <Ib
              op="week:-7"
              icon="ChevronLeft"
              label="Previous week"
              size={18}
            />
            {days.map((k) => (
              <Btn
                key={k}
                op={"day:" + k}
                className={
                  "day " +
                  (k === day ? "picked " : "") +
                  (k === today ? "now " : "") +
                  (planned.has(k) ? "planned" : "")
                }
                label={pretty(k)}
                pressed={day === k}
              >
                <small>{pretty(k, { weekday: "short" })}</small>
                <strong>{fromDate(k).getDate()}</strong>
                <i />
              </Btn>
            ))}
            <Ib op="week:7" icon="ChevronRight" label="Next week" size={18} />
          </div>
          <div className="progress">
            <span>{done + " of " + rows.length + " complete"}</span>
            <progress
              max={rows.length || 1}
              value={done}
              aria-label="Tasks completed"
            />
          </div>
          {rows.length ? (
            <ul className="tasks">
              {rows.map((t) => (
                <TaskRow
                  key={t.id}
                  item={t}
                  selected={t.id === db.selected}
                  playing={!!focus.until}
                />
              ))}
            </ul>
          ) : (
            <div className="blank">
              <Icon name="CalendarPlus" size={36} />
              <h3>A little room in your day.</h3>
              <Btn op="new" className="link">
                Add your first task
              </Btn>
            </div>
          )}
          {day !== today && (
            <Btn op="today" className="link backtoday">
              Back to today
            </Btn>
          )}
        </section>
        <div className="right">
          <section
            className={"art tile " + (db.scene === "night" ? "night" : "")}
          >
            <div className="tileTop">
              <Btn
                op="duration"
                className="duration"
                label="Choose focus length"
              >
                <Icon name="Timer" size={18} />
                Focus timer
                <Icon name="ChevronDown" size={16} />
              </Btn>
              <Ib
                op="go:focus"
                icon="Maximize2"
                label="Open focus view"
                className="glass"
                size={18}
              />
            </div>
            <div className="digits" role="timer" data-timer="focus">
              {timeText(timeLeft(focus, now))}
            </div>
            <div className="tileBottom">
              <div className="glassline">
                <PlayTimer t={focus} />
                <Ib
                  op="reset"
                  icon="RotateCcw"
                  label="Reset focus timer"
                  className="glass"
                />
              </div>
              <Btn op="choose" className="choice" label="Choose a focus task">
                <Icon name="ListTodo" />
                <span>{title || "Choose a task"}</span>
                <Icon name="ChevronDown" size={17} />
              </Btn>
            </div>
          </section>
          <section className="moods card">
            <header>
              <h2>How are you feeling?</h2>
              <Ib
                op="moodlog"
                icon="CalendarDays"
                label="Mood history"
                className="circle"
                size={18}
              />
            </header>
            <div className="faces">
              {names.map((v, i) => (
                <Btn
                  key={v}
                  op={"mood:" + i}
                  className={mood === i ? "selected" : ""}
                  label={v}
                  pressed={mood === i}
                >
                  <Face index={i} />
                  <span>{v}</span>
                </Btn>
              ))}
            </div>
          </section>
        </div>
      </div>
      <footer>
        <a href="story/">
          <Icon name="BookOpen" size={16} /> Design story
        </a>
        <div>
          {undo && (
            <Btn op="undo" className="link">
              <Icon name="Undo2" size={15} />
              Undo removal
            </Btn>
          )}
          <Btn op="settings" className="link">
            <Icon name="Settings2" size={15} />
            Preferences
          </Btn>
        </div>
      </footer>
    </main>
  );
}
