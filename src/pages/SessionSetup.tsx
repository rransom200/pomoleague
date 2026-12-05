import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { PRESETS, validateSchedule, breakBank, type Schedule } from "../lib/session";

export default function SessionSetup() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<Schedule>(PRESETS[1].schedule);
  const [error, setError] = useState("");

  const invalid = validateSchedule(schedule);

  function update(field: keyof Schedule, value: string) {
    setSchedule({ ...schedule, [field]: Number(value) });
  }

  async function start() {
    if (invalid || !session) return;
    setError("");
    const { error } = await supabase.from("sessions").insert({
      user_id: session.user.id,
      focus_minutes: schedule.focusMinutes,
      break_every: schedule.breakEvery,
      break_minutes: schedule.breakMinutes,
    });
    if (error) return setError(error.code === "23505" ? "You already have a session running." : error.message);
    navigate("/session");
  }

  return (
    <div>
      <h1>Start a Session</h1>
      {PRESETS.map((preset) => (
        <button key={preset.label} onClick={() => setSchedule(preset.schedule)}>
          {preset.label}
        </button>
      ))}

      <h2>Custom</h2>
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

      <p>{invalid ?? `Total break time: ${breakBank(schedule)} min`}</p>
      <button onClick={start} disabled={!!invalid}>
        Start
      </button>
      {error && <p>{error}</p>}
    </div>
  );
}