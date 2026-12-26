import { useRef, useEffect, type ReactNode, type FormEvent } from "react";
import {
  categories,
  fromDate,
  pretty,
  sorted,
  weekStart,
  shift,
  pad,
  lengths,
  names,
  started,
  type Timer,
  type Plan,
  type Place,
  type Forecast,
} from "@/lib/planner";
import { Btn, Ib, Icon } from "./ui";
import { Face } from "./mood";
import { Weather } from "./weather";
export type Panel =
  | "new"
  | "edit"
  | "choose"
  | "calendar"
  | "settings"
  | "duration"
  | "moodlog"
  | "weather"
  | "clear"
  | "confirm";
export type Dialog = { kind: Panel; id?: string; start?: boolean };
type Options = {
  dialog: Dialog;
  db: Plan;
  day: string;
  focus: Timer;
  month: string;
  now: number;
  close: () => void;
  submit: (e: FormEvent<HTMLFormElement>) => void;
  forecast: (weather: Forecast | null, place: Place | null) => void;
};
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLInputElement>("#task input, #lookup input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      id="modal"
      aria-labelledby="modalTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          close();
      }}
    >
      <header>
        <h2 id="modalTitle">{title}</h2>
        <Ib op="close" icon="X" label="Close" />
      </header>
      {children}
    </dialog>
  );
}
export function DialogContent({
  dialog,
  db,
  day,
  focus,
  month,
  now,
  close,
  submit,
  forecast,
}: Options) {
  const wrap = (title: string, body: ReactNode) => (
    <Modal title={title} close={close}>
      {body}
    </Modal>
  );
  switch (dialog.kind) {
    case "weather":
      return wrap("Local weather", <Weather db={db} update={forecast} />);
    case "new":
    case "edit": {
      const t = db.tasks.find((t) => t.id === dialog.id);
      return wrap(
        t ? "Edit task" : "New task",
        <form id="task" data-id={t?.id || ""} onSubmit={submit}>
          <label>
            Task
            <input
              required
              name="title"
              maxLength={100}
              defaultValue={t?.title}
              placeholder="What would you like to do?"
              autoComplete="off"
            />
          </label>
          <div className="two">
            <label>
              Date
              <input
                type="date"
                name="date"
                required
                defaultValue={t?.date || day}
                min="1000-01-01"
                max="9999-12-31"
              />
            </label>
            <label>
              Time
              <input
                type="time"
                name="time"
                defaultValue={
                  t ? t.time : pad((new Date(now).getHours() + 1) % 24) + ":00"
                }
              />
            </label>
          </div>
          <fieldset>
            <legend>Category</legend>
            <div className="choices">
              {categories.map((v, i) => (
                <label key={v} className={"t" + i}>
                  <input
                    type="radio"
                    name="tag"
                    value={i}
                    defaultChecked={(t?.tag ?? 0) === i}
                  />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="actions">
            {t ? (
              <Btn op={"remove:" + t.id} className="danger">
                <Icon name="Trash2" size={17} />
                Remove
              </Btn>
            ) : (
              <Btn op="close" className="link">
                Cancel
              </Btn>
            )}
            <button className="primary">
              {t ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>,
      );
    }
    case "choose":
      return wrap(
        "Focus on a task",
        <>
          <p>{pretty(day)}</p>
          <div className="optionList">
            {[
              ...sorted(db.tasks, day).filter((t) => !t.done),
              { id: "", title: "Open focus" },
            ].map((t) => (
              <Btn key={t.id} op={"pick:" + t.id}>
                <span>{t.title}</span>
                {t.id === (db.selected || "") && <Icon name="Check" />}
              </Btn>
            ))}
          </div>
          <Btn op="new" className="link">
            <Icon name="Plus" size={17} />
            New task
          </Btn>
        </>,
      );
    case "confirm":
      return wrap(
        "Change focus?",
        <>
          <p>Switching tasks will reset your current timer.</p>
          <div className="actions">
            <Btn op="close" className="link">
              Cancel
            </Btn>
            <Btn op="confirm" className="primary">
              Switch task
            </Btn>
          </div>
        </>,
      );
    case "clear":
      return wrap(
        "Remove examples?",
        <>
          <p>
            This removes only untouched sample tasks. Your entries and check-ins
            stay in place.
          </p>
          <div className="actions">
            <Btn op="settings" className="link">
              Cancel
            </Btn>
            <Btn op="clearYes" className="primary">
              Remove examples
            </Btn>
          </div>
        </>,
      );
    case "moodlog": {
      const history = Object.keys(db.moods).sort().reverse();
      return wrap(
        "Mood history",
        history.length ? (
          <div className="optionList">
            {history.map((k) => (
              <Btn key={k} op={"day:" + k}>
                <span>
                  {pretty(k, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <Face index={db.moods[k]} />
                {names[db.moods[k]]}
              </Btn>
            ))}
          </div>
        ) : (
          <p>Choose a face for the day to see your first check-in.</p>
        ),
      );
    }
    case "calendar": {
      const first = weekStart(month.slice(0, 7) + "-01"),
        planned = new Set(db.tasks.map((t) => t.date));
      return wrap(
        pretty(month, { month: "long", year: "numeric" }),
        <>
          <div className="calcontrols">
            <Ib op="month:-1" icon="ChevronLeft" label="Previous month" />
            <Btn op="today" className="link">
              Today
            </Btn>
            <Ib op="month:1" icon="ChevronRight" label="Next month" />
          </div>
          <div className="calendar">
            {Array.from("MTWTFSS").map((x, i) => (
              <span key={i}>{x}</span>
            ))}
            {Array.from({ length: 42 }, (_, i) => {
              const k = shift(first, i);
              return (
                <Btn
                  key={k}
                  op={"day:" + k}
                  className={
                    "day " +
                    (k === day ? "picked " : "") +
                    (k.slice(0, 7) !== month.slice(0, 7) ? "muted " : "") +
                    (planned.has(k) ? "planned" : "")
                  }
                  label={pretty(k)}
                  pressed={day === k}
                >
                  {fromDate(k).getDate()}
                  <i />
                </Btn>
              );
            })}
          </div>
        </>,
      );
    }
    case "duration":
      return wrap(
        "Focus length",
        <>
          <p>
            {started(focus)
              ? "Changing the length resets your current timer."
              : "Choose how long to focus."}
          </p>
          <div className="optionList">
            {lengths.map((m) => (
              <Btn key={m} op={"minutes:" + m}>
                <span>{m} minutes</span>
                {m === db.duration && <Icon name="Check" />}
              </Btn>
            ))}
          </div>
        </>,
      );
    case "settings": {
      const samples = db.tasks.some((t) => t.sample);
      return wrap(
        "Preferences",
        <form id="settings" onSubmit={submit}>
          <label>
            First name
            <input
              name="name"
              required
              maxLength={24}
              autoComplete="off"
              defaultValue={db.name}
            />
          </label>
          <fieldset>
            <legend>Focus landscape</legend>
            <div className="landscapes">
              {["day", "night"].map((s, i) => (
                <label key={s}>
                  <input
                    type="radio"
                    name="scene"
                    value={s}
                    defaultChecked={db.scene === s}
                  />
                  <span>
                    <picture>
                      <img alt="" src={"assets/" + s + ".webp"} />
                    </picture>
                    {i ? "Nightfall" : "Daylight"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p>
            {"Plans and check-ins are saved in this browser." +
              (samples ? " You can edit or remove the sample tasks." : "")}
          </p>
          <div className="actions">
            {samples ? (
              <Btn op="clear" className="danger">
                Remove examples
              </Btn>
            ) : (
              <Btn op="close" className="link">
                Cancel
              </Btn>
            )}
            <button className="primary">Save</button>
          </div>
          <a className="story" href="story/">
            <Icon name="BookOpen" size={16} /> Read the design story
          </a>
        </form>,
      );
    }
  }
}
