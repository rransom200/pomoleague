// Custom session page: pick a preset or set your own length and breaks.
// Inputs are checked live with the same rules the database enforces.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { PRESETS, validateSchedule, breakBank, describeSchedule, type Schedule } from "../lib/session";
import { startSession } from "../lib/startSession";

function sameSchedule(a: Schedule, b: Schedule) {
  return a.focusMinutes === b.focusMinutes && a.breakEvery === b.breakEvery && a.breakMinutes === b.breakMinutes;
}

export default function SessionSetup() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<Schedule>(PRESETS[0].schedule);
  const [error, setError] = useState("");

  const invalid = validateSchedule(schedule);

  function update(field: keyof Schedule, value: string) {
    setSchedule({ ...schedule, [field]: Number(value) });
  }

  async function start() {
    if (invalid || !session) return;
    const error = await startSession(session.user.id, schedule);
    if (error) return setError(error);
    navigate("/session");
  }

  return (
    <div>
      <h1>Custom session</h1>

      <div className="presets">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            className="preset"
            aria-pressed={sameSchedule(preset.schedule, schedule)}
            onClick={() => setSchedule(preset.schedule)}
          >
            <strong>{preset.name}</strong>
            <small>{describeSchedule(preset.schedule)}</small>
          </button>
        ))}
      </div>

      <div className="card">
        <p className="eyebrow">Customize</p>
        <div className="fields">
          <label>
            Session length (min)
            <input type="number" value={schedule.focusMinutes} onChange={(e) => update("focusMinutes", e.target.value)} />
          </label>
          <label>
            Break every (min)
            <input type="number" value={schedule.breakEvery} onChange={(e) => update("breakEvery", e.target.value)} />
          </label>
          <label>
            Break length (min)
            <input type="number" value={schedule.breakMinutes} onChange={(e) => update("breakMinutes", e.target.value)} />
          </label>
        </div>
        <p className={invalid ? "error" : "muted"}>
          {invalid ?? `${describeSchedule(schedule)}. Total break time: ${breakBank(schedule)} min.`}
        </p>
        <button onClick={start} disabled={!!invalid} className="full">
          Start session
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}