import { createContext, useContext, type ReactNode } from "react";
import { type Timer as Clock, started } from "@/lib/planner";
import { Icon, type Glyph } from "./icons";
export { Icon };
export const Dispatch = createContext<(action: string) => void>(() => {});
export type ButtonProps = {
  op: string;
  children?: ReactNode;
  className?: string;
  label?: string;
  pressed?: boolean;
  current?: boolean;
};
export function Btn({
  op,
  children,
  className,
  label,
  pressed,
  current,
}: ButtonProps) {
  const act = useContext(Dispatch);
  return (
    <button
      type="button"
      data-do={op}
      onClick={() => act(op)}
      className={className}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      aria-current={current ? "page" : undefined}
    >
      {children}
    </button>
  );
}
export function Ib({
  icon,
  size,
  ...rest
}: ButtonProps & { icon: Glyph; size?: number; label: string }) {
  return (
    <Btn {...rest} className={"ib " + (rest.className || "")}>
      <Icon name={icon} size={size} />
    </Btn>
  );
}
export function PlayTimer({
  t,
  breath = false,
}: {
  t: Clock;
  breath?: boolean;
}) {
  return (
    <Btn op={breath ? "breath" : "toggle"} className="primary timerBtn">
      <Icon name={t.until ? "Pause" : "Play"} size={18} />
      <span>
        {t.until
          ? "Pause"
          : !t.left
            ? "Start again"
            : started(t)
              ? "Resume"
              : breath
                ? "Start breathing"
                : "Start focus"}
      </span>
    </Btn>
  );
}
export const weatherIcon = (n: number) =>
  n === 0
    ? "Sun"
    : n <= 2
      ? "CloudSun"
      : n === 3
        ? "Cloud"
        : n <= 48
          ? "CloudFog"
          : n <= 67
            ? "CloudRain"
            : n <= 77
              ? "Snowflake"
              : n <= 82
                ? "CloudRain"
                : n <= 86
                  ? "Snowflake"
                  : "CloudLightning";
export const pages = [
  ["today", "Today", "CalendarDays"],
  ["focus", "Focus", "Timer"],
  ["breathe", "Breathe", "Wind"],
  ["ask", "Ask Saturn", "Sparkles"],
] as const;
export type Page = (typeof pages)[number][0];
export const route = () =>
  pages.find(([id]) => id === window.location.hash.slice(1))?.[0] ?? "today";
export function Header({ page, name }: { page: Page; name: string }) {
  const act = useContext(Dispatch);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => Array.from(x)[0])
    .join("")
    .toUpperCase();
  return (
    <header className="top">
      <div className="bounds">
        <a
          className="brand"
          href="#today"
          data-do="go:today"
          onClick={(e) => {
            e.preventDefault();
            act("go:today");
          }}
        >
          <picture>
            <img src="assets/saturn.svg" width={52} alt="" />
          </picture>
          Saturn
        </a>
        <nav aria-label="Workspace">
          {pages.map(([id, title, glyph]) => (
            <Btn
              key={id}
              op={"go:" + id}
              className={id === page ? "cur" : ""}
              label={title}
              current={id === page}
            >
              <Icon name={glyph} />
              <span>{title}</span>
            </Btn>
          ))}
        </nav>
        <div className="utility">
          <Ib
            op="settings"
            icon="SlidersHorizontal"
            label="Preferences"
            className="prefs"
            size={20}
          />
          <Btn op="settings" className="avatar" label="Edit profile">
            {initials || "W"}
          </Btn>
        </div>
      </div>
    </header>
  );
}
