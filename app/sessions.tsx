import type { CSSProperties, FormEvent } from "react";
import {
  breathing,
  timeLeft,
  timeText,
  type Entry,
  type Timer,
} from "@/lib/planner";
import { Btn, Ib, Icon, PlayTimer } from "./ui";

export function Session({
  breath,
  t,
  scene,
  task,
  now,
}: {
  breath: boolean;
  t: Timer;
  scene: string;
  task?: Entry;
  now: number;
}) {
  const night = breath || scene === "night",
    left = timeLeft(t, now),
    orb = breathing(t, now);
  return (
    <main
      className={
        "session art " + (night ? "night " : "") + (breath ? "breathing" : "")
      }
    >
      <div className="sessionTop">
        <Btn op="go:today" className="glass">
          <Icon name="LayoutGrid" size={18} />
          Today
        </Btn>
        {!breath && (
          <Btn op="scene" className="glass">
            <Icon name={night ? "Sun" : "Moon"} size={18} />
            {night ? "Daylight" : "Nightfall"}
          </Btn>
        )}
      </div>
      <div className="sessionBody">
        {breath ? (
          <>
            <div
              className="orb"
              aria-hidden="true"
              style={{ "--s": orb.scale, "--turn": orb.turn } as CSSProperties}
            >
              <div />
              <i />
              <i />
              <i />
              <i />
            </div>
            <h1 id="phase" aria-live="polite">
              {orb.phase}
            </h1>
          </>
        ) : (
          <Btn op="choose" className="chooseFull" label="Choose a focus task">
            <Icon name="ListTodo" />
            <span>{task?.title || "Open focus"}</span>
            <Icon name="ChevronDown" size={17} />
          </Btn>
        )}
        <div
          className="digits"
          role="timer"
          data-timer={breath ? "breathe" : "focus"}
        >
          {timeText(left)}
        </div>
        {!breath && (
          <progress
            id="elapsed"
            max={t.length}
            value={t.length - left}
            aria-label="Focus time elapsed"
          />
        )}
        <div className="sessionControls">
          <PlayTimer t={t} breath={breath} />
          <Ib
            op={breath ? "restart" : "reset"}
            icon="RotateCcw"
            label="Reset timer"
            className="glass"
          />
          {!breath && (
            <Ib
              op="duration"
              icon="Timer"
              label="Choose duration"
              className="glass"
            />
          )}
        </div>
        {breath ? (
          <p>Inhale, hold, exhale, rest. Four seconds each.</p>
        ) : !left && task && !task.done ? (
          <Btn op={"done:" + task.id} className="finish">
            <Icon name="Check" size={17} />
            Complete task
          </Btn>
        ) : null}
      </div>
    </main>
  );
}

const affirmations = [
  "Start with a sketch that only you will see.",
  "Try the smallest version first. You can build on it tomorrow.",
  "Take a minute outside. See what the question sounds like when you return.",
  "Pick one thing you can finish before lunch. Let that be enough.",
  "Give it ten minutes. You can always choose again.",
  "Ask someone you trust what they would try first.",
  "Think of a time you figured something out as you went. You can do that again.",
  "A little distance might help. Leave the question here for a while.",
];

export const reply = (last: string) => {
  const answers = affirmations.filter((a) => a !== last);
  return answers[Math.floor(Math.random() * answers.length)];
};
export function Ask({
  answer,
  asked,
  submit,
}: {
  answer: string;
  asked: string;
  submit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <main className="session night art oracle">
      <div className="sessionTop">
        <Btn op="go:today" className="glass">
          <Icon name="LayoutGrid" size={18} />
          Today
        </Btn>
      </div>
      <div className="sessionBody">
        <div className="kicker">
          <Icon name="Sparkles" size={20} /> Ask Saturn
        </div>
        <h1>
          {answer ? (
            "Saturn says…"
          ) : (
            <>
              What’s on
              <br />
              your <em>mind?</em>
            </>
          )}
        </h1>
        {answer ? (
          <>
            <p className="answer" role="status">
              {answer}
            </p>
            <p className="question">“{asked}”</p>
            <div className="glassline">
              <Btn op="again" className="primary">
                Another answer
              </Btn>
              <Btn op="asknew" className="glass">
                New question
              </Btn>
            </div>
          </>
        ) : (
          <form id="question" onSubmit={submit}>
            <label className="sr" htmlFor="q">
              Your question
            </label>
            <input
              name="q"
              id="q"
              required
              maxLength={180}
              autoComplete="off"
              placeholder="Will I finish my project today?"
            />
            <button className="primary">
              <Icon name="Sparkles" size={17} /> Ask
            </button>
          </form>
        )}
        <small>
          A little encouragement, just for fun. Questions stay on this device.
        </small>
      </div>
    </main>
  );
}
