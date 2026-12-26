"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Symbols } from "./icons";
import { Dashboard } from "./dashboard";
import { Dispatch, Header, Btn, Icon } from "./ui";
import { Session, Ask } from "./sessions";
import { DialogContent } from "./dialogs";
import { createWorkspace } from "./workspace";

function Planner() {
  const [store] = useState(createWorkspace);
  const state = useSyncExternalStore(store.subscribe, store.snapshot);
  const {
    db,
    day,
    now,
    focus,
    breath,
    undo,
    month,
    page,
    asked,
    answer,
    dialog,
    unsafe,
    notice,
    offerUndo,
  } = state;
  const selected = db.tasks.find((t) => t.id === db.selected);
  useEffect(() => store.mount(), [store]);
  return (
    <Dispatch.Provider value={store.act}>
      <Symbols />
      <div
        id="app"
        key={page}
        className={
          "arriving " +
          (page === "today" ? "plannerPage" : "fullPage") +
          (db.scene === "night" ? " skyNight" : "")
        }
      >
        <Header page={page} name={db.name} />
        {page === "today" ? (
          <Dashboard
            db={db}
            day={day}
            now={now}
            focus={focus}
            title={selected?.title}
            undo={undo}
          />
        ) : page === "ask" ? (
          <Ask asked={asked} answer={answer} submit={store.submit} />
        ) : (
          <Session
            breath={page === "breathe"}
            t={page === "breathe" ? breath : focus}
            scene={db.scene}
            task={selected}
            now={now}
          />
        )}
      </div>
      {dialog && (
        <DialogContent
          key={dialog.kind}
          db={db}
          day={day}
          now={now}
          month={month}
          focus={focus}
          dialog={dialog}
          close={() => store.act("close")}
          submit={store.submit}
          forecast={store.forecast}
        />
      )}
      <div id="toast" role="status" aria-live="polite" hidden={!notice}>
        {notice}
        {offerUndo && (
          <Btn op="undo">
            <Icon name="Undo2" size={16} />
            Undo
          </Btn>
        )}
      </div>
      {unsafe && (
        <div id="storageWarning" role="alert">
          Storage unavailable. Changes will last only in this tab. Your saved
          data is untouched.
        </div>
      )}
    </Dispatch.Provider>
  );
}

// Keep hydration independent of the server's time zone and the visitor's local plan.
const noop = () => () => {};
export default function Home() {
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  return client ? (
    <Planner />
  ) : (
    <main aria-busy="true" className="bounds">
      <h1>Saturn</h1>
    </main>
  );
}
