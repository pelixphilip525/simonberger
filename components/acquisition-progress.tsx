"use client";

import type { AcquisitionProgress as Progress } from "@/lib/acquisition-benefits/types";

export function AcquisitionProgress({ progress }: { progress: Progress }) {
  return (
    <div className="acq-progress">
      <p className="acq-progress__kicker">Your acquisition progress</p>
      <p className="acq-progress__message">{progress.message}</p>
      <ol className="acq-progress__milestones">
        {progress.milestones.map((m) => (
          <li key={m.count} className={m.unlocked ? "is-unlocked" : undefined}>
            <span className="acq-progress__count">{m.count}</span>
            <span>{m.label}</span>
          </li>
        ))}
      </ol>
      {progress.nextHint ? <p className="acq-progress__hint">{progress.nextHint}</p> : null}
    </div>
  );
}
