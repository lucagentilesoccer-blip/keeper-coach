import React, { useState, useEffect, useRef, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";

/* ============================================================
   KEEPER COACH v2 — clean pro-club edition
   GK strength + muscle gain · 5-day week · left quad management
   ============================================================ */

const C = {
  bg: "#06130A",
  card: "#0E2A18",
  card2: "#155A2E",
  border: "#2E7D44",
  accent: "#00E436",
  accentDim: "#0A8F35",
  text: "#F3FFEE",
  muted: "#93C9A3",
  green: "#00E436",
  yellow: "#FFEC27",
  red: "#FF004D",
  gold: "#FFA300",
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PHASES = ["Hypertrophy", "Hypertrophy", "Strength", "Power / Deload"];

function ex(name, group, sets, reps, rest, cues, sub, rpe) {
  return { name, group, sets, reps, rest, cues, sub, rpe };
}

const DAY_TEMPLATES = {
  upperPush: {
    type: "Upper Push + GK Shoulders",
    exercises: [
      ex("Smith Machine Bench Press", "Chest", 4, "6–8", 150, "Slow 3s lowering, drive feet into floor", null, 8),
      ex("Seated DB Shoulder Press", "Shoulders", 3, "8–10", 120, "Don't flare elbows past 75°", null, 8),
      ex("Incline DB Press", "Chest", 3, "8–12", 120, "Squeeze at top, full stretch at bottom", null, 8),
      ex("Cable Lateral Raise", "Shoulders", 3, "12–15", 90, "Lead with the elbow, no swinging", null, 9),
      ex("Cable External Rotation", "Rotator cuff", 3, "12–15", 60, "Elbow pinned to side — throwing durability", null, 7),
      ex("Overhead Cable Triceps Extension", "Triceps", 3, "10–12", 90, "Full stretch behind head", null, 9),
    ],
  },
  lowerSafe: {
    type: "Lower (Quad-Safe) + Explosive",
    exercises: [
      ex("Box Jumps", "Explosive", 4, "3", 120, "Max intent, soft landing, step down", null, 7),
      ex("Trap Bar Deadlift", "Posterior chain", 4, "5", 180, "Push the floor away — your GK power builder", "Romanian Deadlift if unavailable", 8),
      ex("Bulgarian Split Squat (light)", "Quads/Glutes", 3, "8/leg", 120, "Controlled range — stop short of quad pain", "Skip if quad ≥4/10 today", 7),
      ex("Lying Leg Curl / Cable Leg Curl", "Hamstrings", 3, "10–12", 90, "Slow lowering, hamstrings protect the knee", null, 9),
      ex("Standing Calf Raise (Smith)", "Calves", 4, "10–12", 60, "Pause at stretch — springy ankles for crosses", null, 9),
      ex("Isometric Quad Sets", "Quad rehab", 3, "10 × 5s", 45, "Gentle contraction, pain-free only", null, 4),
    ],
  },
  upperPull: {
    type: "Upper Pull + Grip",
    exercises: [
      ex("Weighted Pull-ups / Lat Pulldown", "Back", 4, "6–8", 150, "Pull elbows to hips, full hang at bottom", null, 8),
      ex("Chest-Supported DB Row", "Back", 3, "8–10", 120, "Squeeze shoulder blades 1s at top", null, 8),
      ex("Face Pulls", "Rear delts", 3, "12–15", 90, "Pull to eyebrows, thumbs back", null, 8),
      ex("Cable Rope Curl", "Biceps", 3, "10–12", 90, "No swinging, full range", null, 9),
      ex("DB Farmer's Hold", "Grip/Forearms", 3, "30–45s", 90, "Crush the handles — ball-handling grip", null, 8),
      ex("Wrist Roller / Plate Pinch", "Forearms", 3, "45s", 60, "Grip endurance for handling in traffic", null, 8),
    ],
  },
  fullPower: {
    type: "Full Body Power + GK Movement",
    exercises: [
      ex("Lateral Bounds", "Explosive", 4, "4/side", 120, "Stick each landing 1s — your diving push-off", null, 7),
      ex("Med Ball Rotational Throw (or Cable Rotation)", "Core power", 3, "6/side", 90, "Rotate from the hips, explode — distribution power", null, 7),
      ex("DB Push Press", "Shoulders", 4, "5", 150, "Dip-drive from the legs, punch overhead", null, 8),
      ex("Lateral Lunge (bodyweight → light)", "Adductors", 3, "8/side", 90, "Sit back into the hip — only if quad is green", "Cossack hold if quad is yellow", 6),
      ex("Cable Pallof Press", "Core", 3, "10/side", 60, "Resist rotation, ribs down", null, 8),
      ex("Hanging Knee Raise", "Core", 3, "10–12", 90, "Slow lowering, no swing", null, 9),
    ],
  },
  mobility: {
    type: "Mobility + Core + Recovery",
    exercises: [
      ex("Couch Stretch (Quad/Hip Flexor)", "Mobility", 2, "60s/side", 30, "Easy intensity on the left — breathe into it", null, 3),
      ex("90/90 Hip Switches", "Mobility", 2, "8/side", 30, "Smooth transitions, tall chest", null, 3),
      ex("Foam Roll Quads + IT Band", "Recovery", 1, "2 min/leg", 0, "Slow passes — gentle on left VMO", null, 2),
      ex("Massage Gun: Left Quad Protocol", "Recovery", 1, "3 min", 0, "Low speed, around (not on) the sore spot", null, 2),
      ex("Copenhagen Plank (short lever)", "Adductors", 3, "15–20s/side", 60, "Groin durability for spread saves", null, 7),
      ex("Dead Bug", "Core", 3, "8/side", 60, "Low back glued to floor", null, 7),
    ],
  },
};

/* On-field goalkeeper sessions — run through the same player (sets = rounds) */
const GK_FIELD = {
  footwork: {
    type: "GK Field: Footwork + Handling",
    key: "gkfield",
    exercises: [
      ex("Ladder: Icky Shuffle → Set Position", "Footwork", 4, "2 lengths", 45, "Fast feet, land in set position at the end every rep", null, 6),
      ex("Lateral Shuffle + Catch (partner/wall)", "Footwork", 4, "6 catches", 60, "Shuffle, set, catch at the top of the W — no crossing feet", null, 6),
      ex("W-Catch Volleys", "Handling", 4, "10 catches", 45, "Thumbs behind the ball, elbows soft, eyes through the catch", null, 6),
      ex("Low Scoop Repetitions", "Handling", 3, "8/side", 45, "Long barrier, chest over ball, scoop into cradle", null, 5),
      ex("Collapse Dives (soft ground)", "Diving", 3, "5/side", 90, "Lead hand behind ball, land on side not elbow — easy on left leg push-off", "Reduce reps if left quad flares", 6),
      ex("Cone Weave + Drive-Out Save", "Movement", 3, "4 reps", 75, "Explode off the line, big set position, attack the ball", null, 7),
    ],
  },
  distribution: {
    type: "GK Field: Diving + Distribution",
    key: "gkfield",
    exercises: [
      ex("Extension Dives Progression", "Diving", 4, "4/side", 90, "Step-power-extend. Push off the near leg — right side only if left quad is sore", "Right-side push-offs only if quad yellow", 7),
      ex("High Ball Claims", "Crosses", 4, "6 catches", 60, "One-knee drive up, catch at highest point, loud call", null, 6),
      ex("Sidearm Throw Targets", "Distribution", 3, "8 throws", 45, "Step to target, bowl flat and fast to a teammate's feet", null, 5),
      ex("Goal Kicks / Driven Balls", "Distribution", 3, "6 kicks", 75, "RIGHT foot only while left quad recovers — contact through the laces", "Skip entirely if any kicking pain", 6),
      ex("1v1 Blocking Shape", "1v1s", 3, "5 reps", 75, "Delay, stay big, hands low and wide, react late", null, 7),
      ex("Reaction Saves (rapid fire)", "Reflexes", 3, "8 saves", 60, "Set early, parry wide with strong wrists — finish every save", null, 7),
    ],
  },
};

const WEEK_ORDER = [
  ["Mon", "upperPush"],
  ["Tue", "lowerSafe"],
  ["Thu", "upperPull"],
  ["Fri", "fullPower"],
  ["Sat", "mobility"],
];

function buildProgram() {
  const weeks = [];
  for (let w = 0; w < 4; w++) {
    weeks.push({
      week: w + 1,
      phase: PHASES[w],
      days: WEEK_ORDER.map(([day, key]) => ({
        day,
        key,
        ...JSON.parse(JSON.stringify(DAY_TEMPLATES[key])),
        note:
          w === 3
            ? "Deload: cut one set per exercise, keep speed crisp"
            : w === 2
            ? "Strength week: heavier, lower reps on first two lifts"
            : "Add a rep or small weight vs last week",
      })),
    });
  }
  return weeks;
}

/* ---------- Helpers ---------- */
const localKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayKey = () => localKey(new Date());
const dayName = () => DAYS[(new Date().getDay() + 6) % 7];
const e1rmOf = (w, r) => (w || 0) * (1 + (r || 0) / 30);

function quadStatus(log) {
  const recent = log.slice(-3);
  if (recent.length === 0) return { level: "yellow", label: "No recent check-in", avg: null };
  const avg = recent.reduce((s, e) => s + e.pain, 0) / recent.length;
  if (avg <= 3) return { level: "green", label: "Cleared for normal work", avg };
  if (avg <= 6) return { level: "yellow", label: "Modify leg work", avg };
  return { level: "red", label: "No loaded quad work", avg };
}
const statusColor = (l) => (l === "green" ? C.green : l === "yellow" ? C.yellow : C.red);

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    o.start();
    o.stop(ctx.currentTime + 0.25);
  } catch (e) {}
}
function buzz(ms = 40) {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch (e) {}
}

/* Retro square-wave SFX */
function tone(ctx, freq, t0, dur, vol = 0.1) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "square";
  o.frequency.value = freq;
  o.connect(g);
  g.connect(ctx.destination);
  g.gain.setValueAtTime(vol, ctx.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t0 + dur);
  o.start(ctx.currentTime + t0);
  o.stop(ctx.currentTime + t0 + dur);
}
function sfxBlip() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    tone(ctx, 660, 0, 0.06);
    tone(ctx, 990, 0.06, 0.05);
  } catch (e) {}
}
function sfxJingle() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523, 659, 784, 1047].forEach((f, i) => tone(ctx, f, i * 0.09, 0.13, 0.11));
  } catch (e) {}
}

/* PR map: best e1RM per exercise across all sessions */
function buildPRMap(sessions) {
  const map = {};
  sessions.forEach((s) =>
    s.exercises.forEach((e) =>
      e.sets.forEach((st) => {
        const v = e1rmOf(st.weight, st.reps);
        if (v > 0 && v > (map[e.name] || 0)) map[e.name] = v;
      })
    )
  );
  return map;
}

/* Recent PRs: scan chronologically, collect record-breaking moments */
function recentPRs(sessions, n = 3) {
  const best = {};
  const prs = [];
  sessions.forEach((s) =>
    s.exercises.forEach((e) =>
      e.sets.forEach((st) => {
        const v = e1rmOf(st.weight, st.reps);
        if (v > 0 && v > (best[e.name] || 0)) {
          if (best[e.name]) prs.push({ date: s.date, name: e.name, e1rm: Math.round(v) });
          best[e.name] = v;
        }
      })
    )
  );
  return prs.slice(-n).reverse();
}

/* Day streak: consecutive training days; programmed rest days (Wed/Sun) don't break it */
function dayStreak(sessions) {
  const has = new Set(sessions.map((s) => s.date));
  let streak = 0;
  const d = new Date();
  if (!has.has(todayKey())) d.setDate(d.getDate() - 1);
  while (true) {
    const k = localKey(d);
    const dn = DAYS[(d.getDay() + 6) % 7];
    if (has.has(k)) streak++;
    else if (dn !== "Wed" && dn !== "Sun") break;
    d.setDate(d.getDate() - 1);
    if (streak > 365) break;
  }
  return streak;
}

/* Sessions this ISO-week + consecutive-week streak (≥3 sessions/week) */
function weekStats(sessions) {
  const weekOf = (d) => {
    const dt = new Date(d + "T12:00:00");
    const day = (dt.getDay() + 6) % 7;
    dt.setDate(dt.getDate() - day);
    return localKey(dt);
  };
  const counts = {};
  sessions.forEach((s) => {
    const w = weekOf(s.date);
    counts[w] = (counts[w] || 0) + 1;
  });
  const thisWeek = weekOf(todayKey());
  const thisCount = counts[thisWeek] || 0;
  let streak = 0;
  const cursor = new Date(thisWeek + "T12:00:00");
  if (thisCount >= 1) streak++;
  while (true) {
    cursor.setDate(cursor.getDate() - 7);
    const k = localKey(cursor);
    if ((counts[k] || 0) >= 3) streak++;
    else break;
  }
  const grade = thisCount >= 5 ? "A" : thisCount === 4 ? "B" : thisCount === 3 ? "C" : thisCount === 2 ? "D" : "—";
  return { thisCount, streak, grade };
}

/* Weight suggestion: last time's top set, +5 lb if it moved well (RPE <= 8) */
function suggestWeight(sessions, exName) {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const e = sessions[i].exercises.find((x) => x.name === exName && x.sets.length && x.sets.some((st) => st.weight > 0));
    if (!e) continue;
    const top = e.sets.reduce((a, b) => ((b.weight || 0) > (a.weight || 0) ? b : a));
    const avgRpe = e.sets.reduce((a, b) => a + (b.rpe || 8), 0) / e.sets.length;
    if (avgRpe <= 8) return { weight: top.weight + 5, note: `last time ${top.weight} lb moved well` };
    return { weight: top.weight, note: `repeat ${top.weight} lb — last time was RPE ${avgRpe.toFixed(1)}` };
  }
  return null;
}

/* Goal progress */
function goalProgress(goal, { prMap, bodyweight, soccer }) {
  let current = 0;
  if (goal.type === "lift") current = Math.round(prMap[goal.exercise] || 0);
  else if (goal.type === "bodyweight") current = (bodyweight || []).length ? bodyweight[bodyweight.length - 1].lb : 0;
  else if (goal.type === "cleansheets") current = (soccer || []).filter((e) => e.kind === "match" && e.conceded === 0).length;
  else if (goal.type === "saves") current = (soccer || []).filter((e) => e.kind === "match").reduce((a, e) => a + (e.saves || 0), 0);
  return { current, pct: Math.min(100, goal.target > 0 ? (current / goal.target) * 100 : 0) };
}

/* Local recommendations engine */
function buildRecs({ sessions, injuryLog, bodyweight, soccer }, qs, todaysPlan) {
  const recs = [];
  const today = todayKey();
  const daysSince = (d) => Math.floor((Date.now() - new Date(d + "T12:00:00").getTime()) / 864e5);
  if (qs.level !== "green") recs.push({ icon: "🧊", text: qs.level === "red" ? "Quad is red — recovery checklist tonight, no loaded leg work" : "Quad is yellow — hit the recovery checklist tonight", view: "injury", label: "Open quad log" });
  const nm = arguments[0].nextMatch;
  if (nm && todaysPlan && todaysPlan.key === "lowerSafe") {
    const dTo = Math.ceil((new Date(nm.date + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5);
    if (dTo === 1) recs.push({ icon: "⚠️", text: "Match tomorrow — swap today's Lower day or go light", view: "schedule", label: "Reshuffle" });
  }
  if (todaysPlan && !sessions.some((x) => x.date === today)) recs.push({ icon: "🏋️", text: `${todaysPlan.type} is on today's card`, view: "workout", label: "Start now" });
  const lastS = sessions[sessions.length - 1];
  if (lastS && daysSince(lastS.date) >= 3) recs.push({ icon: "⏰", text: `${daysSince(lastS.date)} days since your last session — momentum beats perfection`, view: "workout", label: "Train" });
  const lastBW = (bodyweight || [])[bodyweight.length - 1];
  if (sessions.length >= 3 && (!lastBW || daysSince(lastBW.date) >= 7)) recs.push({ icon: "⚖️", text: "No weigh-in this week — trend data needs points", view: "stats", label: "Log weight" });
  const lastMatch = (soccer || []).filter((e) => e.kind === "match").pop();
  if (lastMatch && lastMatch.rating <= 5 && daysSince(lastMatch.date) <= 4) recs.push({ icon: "🧤", text: `Rated last match ${lastMatch.rating}/10 — a footwork field session resets confidence`, view: "workout", label: "Field session" });
  if (todaysPlan) {
    for (const e of todaysPlan.exercises) {
      const sg = suggestWeight(sessions, e.name);
      if (sg) { recs.push({ icon: "🎯", text: `${e.name}: go ${sg.weight} lb today (${sg.note})`, view: "workout", label: "Train" }); break; }
    }
  }
  if (recentPRs(sessions, 1).length === 0 && sessions.length >= 4) recs.push({ icon: "📈", text: "No PRs lately — add one rep or 5 lb on your first lift next session" });
  if (dayStreak(sessions) >= 3) recs.push({ icon: "🔥", text: `${dayStreak(sessions)}-day streak — keep the run alive` });
  return recs.slice(0, 3);
}

/* ---------- Storage ---------- */
const STORAGE_KEY = "keeper-coach-state";
async function loadState() {
  const out = { sessions: [], injuryLog: [], chat: [], weekIdx: 0, customWorkouts: [], tests: [], weekDays: {}, bodyweight: [], soccer: [], lastRecap: "", goals: [], nextMatch: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) Object.assign(out, JSON.parse(raw));
  } catch (e) {}
  return out;
}
async function saveState(s) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch (e) {}
}

/* ---------- Claude ---------- */
const COACH_ENABLED = false; // flip to true + set ANTHROPIC_API_KEY on Netlify when ready

async function callClaude(messages, system) {
  if (!COACH_ENABLED) {
    return "Coach chat isn't turned on yet for this app. Everything else — workouts, quad tracking, soccer log, goals, and history — works fully without it. Ask Luca's admin to flip COACH_ENABLED once an Anthropic API key is added.";
  }
  const response = await fetch("/.netlify/functions/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, messages }),
  });
  if (!response.ok) throw new Error("Coach request failed");
  const data = await response.json();
  return (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
}

function coachSystem(context) {
  return `You are Keeper Coach — Luca's in-app AI trainer. Luca is a 17-year-old varsity/club goalkeeper (FC Europa, Strath Haven) and track sprinter, ~6'0", ~155 lbs, goal: muscle gain + goalkeeping power. Equipment: Smith machine, dumbbells, barbells, cables, foam roller, massage gun. He trains 5 days/week around 2x/week soccer, in Pennsylvania summer heat.

INJURY: Left quad strain from kicking. Status: ${context.quad.label} (recent avg pain ${context.quad.avg ?? "unknown"}/10). Recent pain: ${JSON.stringify(context.recentPain)}.
TODAY'S WORKOUT: ${context.todayWorkout}
RECENT SESSIONS: ${context.recentSessions}
SOCCER LOG (matches/trainings, self-ratings): ${context.soccerSummary || "None logged"}

Rules: coach-like, encouraging, casual, goalkeeping-specific, evidence-based (Jeff Nippard / RP style). Under 150 words, actionable. Never diagnose serious injuries — sharp/shooting pain, can't bear weight, swelling not improving in 48h, or non-DOMS pain → tell him to see a PT or doctor. Quad yellow → suggest modifications; red → no loaded quad work.`;
}

/* Pixel-art soccer ball (retro, no emoji) */
function PixelBall({ size = 16, spin = true }) {
  const px = size / 8;
  const P = (x, y, c) => <rect key={x + "-" + y + c} x={x * px} y={y * px} width={px} height={px} fill={c} />;
  const W = "#FFF1E8", B = "#0B1F12";
  const cells = [];
  const circle = [[2,0],[3,0],[4,0],[5,0],[1,1],[6,1],[0,2],[7,2],[0,3],[7,3],[0,4],[7,4],[0,5],[7,5],[1,6],[6,6],[2,7],[3,7],[4,7],[5,7]];
  const fill = [[2,1],[3,1],[4,1],[5,1],[1,2],[2,2],[5,2],[6,2],[1,3],[6,3],[1,4],[2,4],[5,4],[6,4],[2,5],[3,5],[4,5],[5,5],[3,6],[4,6]];
  const dark = [[3,2],[4,2],[2,3],[3,3],[4,3],[5,3],[3,4],[4,4],[1,5],[6,5],[2,6],[5,6]];
  circle.forEach(([x,y]) => cells.push(P(x,y,B)));
  fill.forEach(([x,y]) => cells.push(P(x,y,W)));
  dark.forEach(([x,y]) => cells.push(P(x,y,B)));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ imageRendering: "pixelated", animation: spin ? "kc-spin 2.2s steps(8) infinite" : "none", display: "inline-block" }}>
      {cells}
    </svg>
  );
}

/* ---------- Confetti ---------- */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        dur: 1.4 + Math.random() * 1.2,
        color: [C.accent, C.gold, C.green, "#FFFFFF"][i % 4],
        size: 5 + Math.random() * 6,
        rot: Math.random() * 360,
      })),
    []
  );
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 90, overflow: "hidden" }}>
      {pieces.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: -12,
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.5,
            background: p.color,
            transform: `rotate(${p.rot}deg)`,
            animation: `kc-fall ${p.dur}s ${p.delay}s ease-in forwards`,
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================ */

export default function KeeperCoach() {
  const program = useMemo(buildProgram, []);
  const [state, setState] = useState(null);
  const [view, setView] = useState("home");
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [celebrate, setCelebrate] = useState(null); // {name, e1rm}
  const [dir, setDir] = useState("l");
  const [recovery, setRecovery] = useState(false);
  const touch = useRef(null);

  const NAV_ORDER = ["home", "workout", "injury", "stats", "schedule", "chat"];
  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 52 || Math.abs(dy) > 60) return;
    if (view === "workout" && activeWorkout) return;
    const i = NAV_ORDER.indexOf(view);
    const ni = dx < 0 ? Math.min(i + 1, NAV_ORDER.length - 1) : Math.max(i - 1, 0);
    if (ni !== i) {
      setDir(dx < 0 ? "l" : "r");
      setView(NAV_ORDER[ni]);
      buzz(15);
    }
  };

  const skipSlot = (slotIdx, assignArr) => {
    const a = [...assignArr];
    const cur = a[slotIdx];
    const after = DAYS.filter((d) => !a.includes(d) && DAYS.indexOf(d) > DAYS.indexOf(cur));
    const target = after[0] || DAYS.find((d) => !a.includes(d));
    if (!target) return null;
    a[slotIdx] = target;
    setState((st) => ({ ...st, weekDays: { ...(st.weekDays || {}), [st.weekIdx]: a } }));
    buzz(60);
    return target;
  };
  const goView = (id) => {
    setDir(NAV_ORDER.indexOf(id) >= NAV_ORDER.indexOf(view) ? "l" : "r");
    setView(id);
    buzz(15);
  };

  useEffect(() => {
    loadState().then(setState);
  }, []);
  useEffect(() => {
    if (state) saveState(state);
  }, [state]);

  const recapFired = useRef(false);
  useEffect(() => {
    if (!state || recapFired.current) return;
    recapFired.current = true;
    if (!COACH_ENABLED) return;
    if (dayName() !== "Sun") return;
    const wk = todayKey();
    if (state.lastRecap === wk) return;
    const inWeek = (d) => Date.now() - new Date(d + "T12:00:00").getTime() < 7 * 864e5;
    const gym = state.sessions.filter((s) => inWeek(s.date));
    const soc = (state.soccer || []).filter((e) => inWeek(e.date));
    if (!gym.length && !soc.length) return;
    setState((s) => ({ ...s, lastRecap: wk }));
    const qsNow = quadStatus(state.injuryLog);
    const summary =
      `GYM (${gym.length} sessions): ` +
      gym.map((s) => `${s.type} quad after ${s.quadAfter}/10`).join("; ") +
      `. SOCCER (${soc.length}): ` +
      soc.map((e) => `${e.kind}${e.kind === "match" ? ` ${e.saves}sv/${e.conceded}ga` : ""} rated ${e.rating}/10`).join("; ");
    callClaude(
      [{ role: "user", content: `Write my Sunday weekly recap, 4-5 sentences: how the training week went, gym + soccer combined, one win, one focus for next week, and a quad note. Week: ${summary}` }],
      coachSystem({ quad: qsNow, recentPain: state.injuryLog.slice(-5).map((e) => ({ date: e.date, pain: e.pain })), todayWorkout: "Rest day (Sunday)", recentSessions: "see summary", soccerSummary: "see summary" })
    )
      .then((reply) => {
        if (reply) setState((s) => ({ ...s, chat: [...s.chat, { role: "assistant", text: `🗓 WEEKLY RECAP\n\n${reply}` }] }));
      })
      .catch(() => {});
  }, [state]);
  useEffect(() => {
    if (celebrate) {
      const t = setTimeout(() => setCelebrate(null), 2600);
      return () => clearTimeout(t);
    }
  }, [celebrate]);

  if (!state)
    return (
      <div style={{ background: C.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, fontFamily: "'VT323', monospace" }}>
        <style>{`@keyframes kc-load { 0% { width: 8%; } 50% { width: 92%; } 100% { width: 8%; } }`}</style>
        <div style={{ textAlign: "center", fontFamily: "'VT323', monospace" }}>
          <div style={{ letterSpacing: "0.1em", marginBottom: 12 }}>LOADING SAVE FILE...</div>
          <div style={{ width: 180, height: 14, border: "2px solid #2E7D44", margin: "0 auto", padding: 2 }}>
            <div style={{ height: "100%", background: "#00E436", animation: "kc-load 1.4s steps(12) infinite" }} />
          </div>
        </div>
      </div>
    );

  const qs = quadStatus(state.injuryLog);
  const baseWeek = program[state.weekIdx % 4];
  const assign = (state.weekDays || {})[state.weekIdx] || baseWeek.days.map((d) => d.day);
  const week = { ...baseWeek, days: baseWeek.days.map((d, i) => ({ ...d, day: assign[i] })) };
  const todaysPlan = week.days.find((d) => d.day === dayName());
  const prMap = buildPRMap(state.sessions);
  const update = (patch) => setState((s) => ({ ...s, ...patch }));

  const nav = [
    ["home", "Home"],
    ["workout", "Train"],
    ["injury", "Quad"],
    ["stats", "Stats"],
    ["schedule", "Week"],
    ["chat", COACH_ENABLED ? "Coach" : "Coach*"],
  ];

  return (
    <div style={{ background: `repeating-linear-gradient(90deg, ${C.bg} 0px, ${C.bg} 56px, #081A0D 56px, #081A0D 112px)`, minHeight: "100vh", color: C.text, fontFamily: "'VT323', monospace", width: "100%", maxWidth: 560, margin: "0 auto", paddingBottom: "calc(96px + env(safe-area-inset-bottom))", paddingTop: "env(safe-area-inset-top)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap');
        .display { font-family: 'Press Start 2P', monospace; letter-spacing: 0; line-height: 1.35; font-weight: 400 !important; }
        .eyebrow { font-family: 'Press Start 2P', monospace; font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: ${C.muted}; line-height: 1.8; }
        input[type=range] { accent-color: ${C.accent}; width: 100%; }
        button { cursor: pointer; -webkit-tap-highlight-color: transparent; font-family: 'VT323', monospace; }
        input, select, textarea { font-family: 'VT323', monospace; }
        * { box-sizing: border-box; border-radius: 0 !important; }
        html { scroll-behavior: smooth; }
        html, body, #root { background: ${C.bg}; margin: 0; min-height: 100%; }
        html, body { overscroll-behavior: none; overscroll-behavior-x: none; overscroll-behavior-y: none; height: 100%; }
        body { -webkit-text-size-adjust: 100%; position: fixed; inset: 0; overflow: hidden; }
        #root { height: 100%; overflow-y: auto; overflow-x: hidden; overscroll-behavior: none; -webkit-overflow-scrolling: touch; }
        button, .kc-chip { user-select: none; -webkit-user-select: none; }
        .kc-card { border-width: 2px !important; box-shadow: 4px 4px 0 rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.05); animation: kc-fadein 0.28s ease both; line-height: 1.5; }
        .kc-btn { border-width: 2px !important; box-shadow: 3px 3px 0 rgba(0,0,0,0.6); transition: transform 0.06s ease, box-shadow 0.06s ease, filter 0.15s ease; font-size: 1.1em !important; }
        .kc-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 rgba(0,0,0,0.6); }
        .kc-btn:hover { filter: brightness(1.12); }
        .kc-primary { border: 2px solid #06130A !important; }
        input:focus, select:focus { outline: none; border-color: ${C.accent} !important; box-shadow: 3px 3px 0 rgba(0,228,54,0.35); }
        input, select { transition: border-color 0.15s ease, box-shadow 0.15s ease; border-width: 2px !important; }
        .kc-scanlines { position: fixed; inset: 0; pointer-events: none; z-index: 200; background: repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 4px); }
        .kc-blink { animation: kc-blink 1s steps(2, start) infinite; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; }
        ::-webkit-scrollbar-track { background: transparent; }
        @keyframes kc-blink { to { visibility: hidden; } }
        @keyframes kc-fadein { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
        @keyframes kc-slide-l { from { opacity: 0; transform: translateX(34px); } to { opacity: 1; transform: none; } }
        @keyframes kc-slide-r { from { opacity: 0; transform: translateX(-34px); } to { opacity: 1; transform: none; } }
        @keyframes kc-shine { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @keyframes kc-flicker { 0%, 100% { opacity: 1; } 96% { opacity: 1; } 97% { opacity: 0.86; } 98% { opacity: 1; } 99% { opacity: 0.92; } }
        .kc-primary { background-image: linear-gradient(110deg, transparent 42%, rgba(255,255,255,0.35) 50%, transparent 58%); background-size: 250% 100%; animation: kc-shine 3.2s linear infinite; }
        .kc-card:hover { transform: translateY(-2px); box-shadow: 5px 6px 0 rgba(0,0,0,0.55); }
        .kc-card { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .kc-card:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0 rgba(0,0,0,0.45); }
        main > .kc-card:nth-child(1), main > div > .kc-card:nth-child(1) { animation-delay: 0s; }
        main .kc-card:nth-child(2) { animation-delay: 0.05s; }
        main .kc-card:nth-child(3) { animation-delay: 0.1s; }
        main .kc-card:nth-child(4) { animation-delay: 0.15s; }
        main .kc-card:nth-child(5) { animation-delay: 0.2s; }
        .kc-bar { height: 14px; background: #08160C; border: 2px solid ${C.border}; padding: 2px; overflow: hidden; box-shadow: inset 0 2px 0 rgba(0,0,0,0.4); }
        .kc-bar > div { height: 100%; background: ${C.accent}; transition: width 0.7s cubic-bezier(0.22, 1, 0.36, 1); box-shadow: 0 0 10px rgba(0,228,54,0.6); }
        .kc-chip { transition: transform 0.08s ease, filter 0.15s ease; }
        .kc-chip:active { transform: scale(0.95); }
        .kc-glow { text-shadow: 0 0 10px rgba(0,228,54,0.8), 0 0 28px rgba(0,228,54,0.4); }
        .kc-glow-gold { text-shadow: 0 0 10px rgba(255,163,0,0.8), 0 0 26px rgba(255,163,0,0.4); }
        .kc-scanlines { animation: kc-flicker 9s infinite; }
        @keyframes kc-spin { to { transform: rotate(360deg); } }
        @keyframes kc-wipe { 0% { left: -12%; opacity: 1; } 100% { left: 106%; opacity: 0; } }
        .kc-wipe { position: absolute; top: 0; bottom: 0; width: 10%; background: linear-gradient(90deg, transparent, rgba(0,228,54,0.22), rgba(255,163,0,0.18), transparent); animation: kc-wipe 0.34s ease-out forwards; z-index: 40; pointer-events: none; }
        @keyframes kc-flame { 0%,100% { transform: scale(1) rotate(-3deg); } 50% { transform: scale(1.18) rotate(3deg); } }
        @keyframes kc-dotpulse { 0%,100% { box-shadow: 0 0 0 0 rgba(255,236,39,0.5); } 50% { box-shadow: 0 0 0 5px rgba(255,236,39,0); } }
        @keyframes kc-navpop { 0% { transform: translateY(3px) scale(0.92); } 100% { transform: none; } }
        .kc-navactive { animation: kc-navpop 0.18s ease both; }
        .kc-dotwarn { animation: kc-dotpulse 1.6s infinite; }
        .kc-flame { display: inline-block; animation: kc-flame 0.9s ease-in-out infinite; }
        @keyframes kc-bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
        @keyframes kc-fall { to { transform: translateY(110vh) rotate(540deg); opacity: 0.7; } }
        @keyframes kc-pop { 0% { transform: scale(0.5); opacity: 0; } 55% { transform: scale(1.12); opacity: 1; } 75% { transform: scale(0.96); } 100% { transform: scale(1); } }
        @keyframes kc-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.55; } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
      `}</style>
      <div className="kc-scanlines" />

      {recovery && <RecoveryMode onClose={() => setRecovery(false)} />}

      {celebrate && (
        <>
          <Confetti />
          <div style={{ position: "fixed", top: "34%", left: 0, right: 0, margin: "0 auto", width: "fit-content", maxWidth: "84%", zIndex: 95, background: C.card, border: `2px solid ${C.gold}`, padding: "16px 26px", textAlign: "center", animation: "kc-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both", boxShadow: "6px 6px 0 rgba(0,0,0,0.55)" }}>
            <div className="display kc-glow-gold" style={{ fontSize: 14, fontWeight: 400, color: C.gold }}>NEW PR</div>
            <div style={{ fontSize: 16, color: C.text }}>{celebrate.name}</div>
            <div style={{ fontSize: 16, color: C.muted }}>est. 1RM {celebrate.e1rm} lb</div>
          </div>
        </>
      )}

      <header style={{ padding: "14px 18px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `2px solid ${C.gold}`, position: "sticky", top: 0, zIndex: 60, background: C.bg, boxShadow: "0 4px 12px rgba(0,0,0,0.4)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="display" style={{ width: 36, height: 36, borderRadius: 8, background: C.accent, color: "#03180A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 400, fontSize: 11 }}>
            LG
          </div>
          <div>
            <div className="display" style={{ fontSize: 12, fontWeight: 400 }}>KEEPER COACH<span className="kc-blink" style={{ color: C.accent }}>_</span></div>
            <div className="eyebrow">MD {week.week} · {week.phase}</div>
          </div>
        </div>
        <StatusBadge qs={qs} onClick={() => setView("injury")} />
      </header>

      <main key={view} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} style={{ padding: "14px 16px", animation: `kc-slide-${dir} 0.3s cubic-bezier(0.22, 1, 0.36, 1) both`, minHeight: "60vh", position: "relative", willChange: "transform, opacity", touchAction: "pan-y" }}>
        <div className="kc-wipe" />
        {view === "home" && (
          <Home
            todaysPlan={todaysPlan}
            qs={qs}
            week={week}
            sessions={state.sessions}
            chat={state.chat}
            soccer={state.soccer || []}
            tests={state.tests || []}
            bodyweight={state.bodyweight || []}
            prMap={prMap}
            goals={state.goals || []}
            onAddGoal={(g) => update({ goals: [...(state.goals || []), g] })}
            onDelGoal={(idx) => update({ goals: (state.goals || []).filter((_, i) => i !== idx) })}
            onRecovery={() => setRecovery(true)}
            onAdvanceWeek={() => { update({ weekIdx: state.weekIdx + 1 }); sfxJingle(); buzz(120); }}
            nextMatch={state.nextMatch}
            onSetMatch={(m) => update({ nextMatch: m })}
            onSkipToday={() => {
              const idx = assign.indexOf(dayName());
              if (idx !== -1) skipSlot(idx, assign);
            }}
            onNav={goView}
            recs={buildRecs(state, qs, todaysPlan)}
            onStart={() => {
              if (todaysPlan) {
                setActiveWorkout(initSession(todaysPlan));
                setView("workout");
              }
            }}
            onChat={() => setView("chat")}
          />
        )}
        {view === "workout" && (
          <Workout
            plan={todaysPlan}
            active={activeWorkout}
            setActive={setActiveWorkout}
            qs={qs}
            prMap={prMap}
            sessions={state.sessions}
            program={program}
            customWorkouts={state.customWorkouts || []}
            onSaveCustom={(w) => update({ customWorkouts: [...(state.customWorkouts || []), w] })}
            onDeleteCustom={(idx) => update({ customWorkouts: (state.customWorkouts || []).filter((_, i) => i !== idx) })}
            onStartAny={(p) => setActiveWorkout(initSession(p))}
            onStart={() => todaysPlan && setActiveWorkout(initSession(todaysPlan))}
            onPR={(pr) => {
              buzz(120);
              sfxJingle();
              setCelebrate(pr);
            }}
            onFinish={(session) => {
              const { plan: _p, ...lean } = session;
              setState((s) => ({ ...s, sessions: [...s.sessions, lean] }));
              setActiveWorkout(null);
              setView("home");
              if (!COACH_ENABLED) return;
              const summary =
                `${lean.type}. Quad before ${lean.quadBefore}/10, after ${lean.quadAfter}/10. ` +
                lean.exercises
                  .filter((e) => e.sets.length)
                  .map((e) => `${e.name}: ${e.sets.map((st) => `${st.reps}x${st.weight}lb @RPE${st.rpe}`).join(", ")}`)
                  .join(" | ");
              const ctx = {
                quad: qs,
                recentPain: state.injuryLog.slice(-5).map((e) => ({ date: e.date, pain: e.pain })),
                todayWorkout: lean.type,
                recentSessions: state.sessions.slice(-3).map((s) => `${s.date} ${s.type}`).join(" | ") || "None",
                soccerSummary: (state.soccer || []).slice(-5).map((e) => `${e.date} ${e.kind}${e.kind === "match" ? ` ${e.saves} saves/${e.conceded} conceded` : ""} rated ${e.rating}/10${e.notes ? " (" + e.notes + ")" : ""}`).join(" | "),
              };
              callClaude(
                [{ role: "user", content: `Post-session review, 3-4 sentences max: what went well, one thing to watch next time, and a quad note if relevant. Session just completed: ${summary}` }],
                coachSystem(ctx)
              )
                .then((reply) => {
                  if (reply)
                    setState((s) => ({ ...s, chat: [...s.chat, { role: "assistant", text: `📋 Session review — ${lean.type}\n\n${reply}` }] }));
                })
                .catch(() => {});
            }}
            onAskCoach={() => setView("chat")}
          />
        )}
        {view === "injury" && <Injury log={state.injuryLog} qs={qs} onAdd={(entry) => update({ injuryLog: [...state.injuryLog, entry] })} onDelete={(idx) => update({ injuryLog: state.injuryLog.filter((_, i) => i !== idx) })} onRecovery={() => setRecovery(true)} />}
        {view === "chat" && (
          <Chat
            chat={state.chat}
            setChat={(chat) => update({ chat })}
            context={{
              quad: qs,
              recentPain: state.injuryLog.slice(-5).map((e) => ({ date: e.date, pain: e.pain, notes: e.notes })),
              todayWorkout: todaysPlan ? `${todaysPlan.type}: ${todaysPlan.exercises.map((e) => `${e.name} ${e.sets}x${e.reps}`).join("; ")}` : "Rest day",
              recentSessions:
                state.sessions.slice(-3).map((s) => `${s.date} ${s.type} (quad after: ${s.quadAfter}/10)`).join(" | ") || "None logged yet",
              soccerSummary: (state.soccer || []).slice(-5).map((e) => `${e.date} ${e.kind}${e.kind === "match" ? ` ${e.saves} saves/${e.conceded} conceded` : ""} rated ${e.rating}/10${e.notes ? " (" + e.notes + ")" : ""}`).join(" | "),
            }}
          />
        )}
        {view === "stats" && (
          <Stats
            sessions={state.sessions}
            injuryLog={state.injuryLog}
            tests={state.tests || []}
            onAddTest={(t) => update({ tests: [...(state.tests || []), t] })}
            bodyweight={state.bodyweight || []}
            onAddBW={(e) => update({ bodyweight: [...(state.bodyweight || []), e] })}
            soccer={state.soccer || []}
            onAddSoccer={(e) => update({ soccer: [...(state.soccer || []), e] })}
            onDel={{
              session: (idx) => update({ sessions: state.sessions.filter((_, i) => i !== idx) }),
              bw: (idx) => update({ bodyweight: (state.bodyweight || []).filter((_, i) => i !== idx) }),
              test: (idx) => update({ tests: (state.tests || []).filter((_, i) => i !== idx) }),
              soccer: (idx) => update({ soccer: (state.soccer || []).filter((_, i) => i !== idx) }),
            }}
          />
        )}
        {view === "schedule" && (
          <Schedule
            week={week}
            weekIdx={state.weekIdx}
            setWeekIdx={(i) => update({ weekIdx: i })}
            qs={qs}
            onAssign={(a) => update({ weekDays: { ...(state.weekDays || {}), [state.weekIdx]: a } })}
            onSkip={(slotIdx) => skipSlot(slotIdx, assign)}
          />
        )}
      </main>

      <nav style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 560, margin: "0 auto", background: C.card, borderTop: `2px solid ${C.border}`, display: "flex", zIndex: 50, paddingBottom: "env(safe-area-inset-bottom)" }}>
        {nav.map(([id, label]) => (
          <button
            key={id}
            onClick={() => goView(id)}
            style={{ flex: 1, padding: "12px 0 14px", background: view === id ? C.card2 : "none", border: "none", color: view === id ? C.accent : C.muted, fontSize: 17, fontWeight: 600, letterSpacing: "0.03em", borderTop: view === id ? `2px solid ${C.accent}` : "2px solid transparent", transition: "background 0.15s ease, color 0.15s ease" }}
          >
            <span className={view === id ? "kc-navactive" : ""} style={{ display: "inline-block" }}>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ---------- Shared ---------- */
function Card({ children, style }) {
  return <div className="kc-card" style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16, marginBottom: 12, ...style }}>{children}</div>;
}
function H({ children }) {
  return (
    <div className="display" style={{ fontSize: 12, fontWeight: 400, textTransform: "uppercase", marginBottom: 12, letterSpacing: "0.01em", display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ width: 6, height: 6, background: C.gold, flexShrink: 0 }} />
      <span>{children}</span>
    </div>
  );
}
function StatusBadge({ qs, onClick }) {
  return (
    <button onClick={onClick} style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 999, padding: "6px 12px", display: "flex", alignItems: "center", gap: 7, color: C.text, fontSize: 14, fontWeight: 600 }}>
      <span className={qs.level !== "green" ? "kc-dotwarn" : ""} style={{ width: 9, height: 9, background: statusColor(qs.level) }} />
      Left quad
    </button>
  );
}
function Btn({ children, onClick, primary, style, disabled }) {
  return (
    <button
      className={`kc-btn${primary ? " kc-primary" : ""}`}
      onClick={onClick}
      disabled={disabled}
      style={{
        background: primary ? C.accent : C.card2,
        color: primary ? "#03180A" : C.text,
        border: primary ? "none" : `1px solid ${C.border}`,
        borderRadius: 8,
        padding: "11px 16px",
        fontWeight: 700,
        fontSize: 17,
        opacity: disabled ? 0.45 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
function CountUp({ value, suffix = "" }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf; const t0 = performance.now(); const dur = 650;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(value * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  const shown = value >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n));
  return <>{shown}{suffix}</>;
}

function FillBar({ pct, color, glow }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(pct), 60);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <div className="kc-bar">
      <div style={{ width: `${w}%`, background: color || C.accent, boxShadow: glow ? `0 0 10px ${color || "rgba(0,228,54,0.6)"}` : undefined }} />
    </div>
  );
}

function DelBtn({ onDelete }) {
  const [arm, setArm] = useState(false);
  useEffect(() => {
    if (!arm) return;
    const t = setTimeout(() => setArm(false), 2500);
    return () => clearTimeout(t);
  }, [arm]);
  return (
    <button
      className="kc-chip"
      onClick={(e) => {
        e.stopPropagation();
        if (arm) { onDelete(); buzz(60); } else setArm(true);
      }}
      style={{ background: arm ? C.red : "transparent", border: `2px solid ${arm ? C.red : C.border}`, color: arm ? "#fff" : C.muted, fontSize: 12, fontWeight: 700, padding: "2px 7px", marginLeft: 8, flexShrink: 0 }}
    >
      {arm ? "SURE?" : "✕"}
    </button>
  );
}

const selectAll = (e) => e.target.select();
const inputStyle = { flex: 1, background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 12px", color: C.text, fontSize: 18, width: "100%" };

function WeekBar({ pct }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(pct), 80);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <div className="kc-bar" style={{ position: "relative", overflow: "visible" }}>
      <div style={{ width: `${Math.max(w, 2)}%`, position: "relative", minWidth: 2 }}>
        <span style={{ position: "absolute", right: -8, top: "50%", transform: "translateY(-50%)", lineHeight: 0, display: "block", height: 16 }}>
          <PixelBall size={16} />
        </span>
      </div>
    </div>
  );
}

/* ---------- Guided recovery mode ---------- */
const RECOVERY_FLOW = [
  { name: "Couch stretch — LEFT quad", dur: 60, cue: "Easy intensity, breathe into it. This is the healing one." },
  { name: "Couch stretch — right quad", dur: 60, cue: "Match the left side, tall chest." },
  { name: "90/90 hip switches", dur: 60, cue: "Slow transitions, no hands if you can." },
  { name: "Hamstring floss — left", dur: 45, cue: "Gentle kicks, hamstrings guard the knee." },
  { name: "Hamstring floss — right", dur: 45, cue: "Same rhythm, easy range." },
  { name: "Foam roll quads", dur: 120, cue: "Slow passes. AROUND the sore spot on the left, not on it." },
  { name: "Calf + ankle circles", dur: 60, cue: "Springy ankles save low shots." },
  { name: "Isometric quad sets", dur: 60, cue: "10 × 5s gentle squeezes. Pain-free only — stop if it bites." },
];

function RecoveryMode({ onClose }) {
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(RECOVERY_FLOW[0].dur);
  const done = idx >= RECOVERY_FLOW.length;

  useEffect(() => {
    if (done) { sfxJingle(); buzz(150); return; }
    if (left <= 0) {
      beep();
      setIdx((i) => i + 1);
      if (idx + 1 < RECOVERY_FLOW.length) setLeft(RECOVERY_FLOW[idx + 1].dur);
      return;
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, done, idx]);

  const item = RECOVERY_FLOW[Math.min(idx, RECOVERY_FLOW.length - 1)];
  const total = RECOVERY_FLOW.reduce((a, b) => a + b.dur, 0);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 85, background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
      {done ? (
        <>
          <Confetti />
          <div className="display kc-glow" style={{ fontSize: 16, color: C.green, marginBottom: 10 }}>RECOVERY COMPLETE</div>
          <div style={{ fontSize: 18, color: C.muted, marginBottom: 20 }}>~{Math.round(total / 60)} minutes of quad insurance banked.</div>
          <Btn primary onClick={onClose}>Done</Btn>
        </>
      ) : (
        <>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Recovery · {idx + 1} / {RECOVERY_FLOW.length}</div>
          <div style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.3, marginBottom: 6 }}>{item.name}</div>
          <div style={{ color: C.muted, fontSize: 17, marginBottom: 18, maxWidth: 300 }}>{item.cue}</div>
          <div className="display kc-glow" style={{ fontSize: 40, marginBottom: 18 }}>{left}</div>
          <FillBar pct={((item.dur - left) / item.dur) * 100} />
          <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
            <Btn onClick={() => { setIdx(idx + 1); if (idx + 1 < RECOVERY_FLOW.length) setLeft(RECOVERY_FLOW[idx + 1].dur); }}>Next stretch</Btn>
            <Btn onClick={onClose}>Exit</Btn>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Match day countdown ---------- */
function MatchCountdown({ nextMatch, onSetMatch, onNav }) {
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState("");
  const [opp, setOpp] = useState("");

  if (!nextMatch)
    return (
      <Card style={{ padding: adding ? 16 : "10px 16px" }}>
        {adding ? (
          <>
            <H>Next match</H>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ ...inputStyle, marginBottom: 8 }} />
            <input value={opp} onChange={(e) => setOpp(e.target.value)} placeholder="Opponent (optional)" style={{ ...inputStyle, marginBottom: 8 }} />
            <div style={{ display: "flex", gap: 8 }}>
              <Btn onClick={() => setAdding(false)} style={{ flex: 1 }}>Cancel</Btn>
              <Btn primary disabled={!date} onClick={() => { onSetMatch({ date, opp: opp.trim() }); setAdding(false); buzz(40); }} style={{ flex: 1 }}>Set</Btn>
            </div>
          </>
        ) : (
          <button onClick={() => setAdding(true)} style={{ background: "none", border: "none", color: C.muted, fontSize: 15, width: "100%", textAlign: "left", padding: 0 }}>
            ⚽ Got a match coming up? <span style={{ color: C.accent, fontWeight: 700 }}>Set the date →</span>
          </button>
        )}
      </Card>
    );

  const days = Math.ceil((new Date(nextMatch.date + "T12:00:00") - new Date(todayKey() + "T12:00:00")) / 864e5);
  const past = days < 0;
  const checklist =
    days > 1
      ? ["Train normal — but no heavy legs the day before", "Sleep 8+ hrs each night", "Note the pitch: turf or grass?"]
      : days === 1
      ? ["NO heavy leg work today", "Hydrate hard — it's summer", "Pack kit tonight: gloves, both jerseys, tape", "Visualize: crosses, 1v1s, distribution"]
      : ["Guided recovery flow this morning, easy", "Eat 3+ hrs before kickoff", "Arrive early — full GK warm-up", "First touch confident. Loud early."]

  return (
    <Card style={{ borderColor: past ? C.border : C.gold }}>
      {past ? (
        <>
          <H>Match played{nextMatch.opp ? ` vs ${nextMatch.opp}` : ""}</H>
          <div style={{ color: C.muted, fontSize: 15, marginBottom: 10 }}>How'd it go between the posts?</div>
          <div style={{ display: "flex", gap: 8 }}>
            <Btn primary onClick={() => { onNav("stats"); }} style={{ flex: 1 }}>Log the match</Btn>
            <Btn onClick={() => onSetMatch(null)}>Clear</Btn>
          </div>
        </>
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div className="eyebrow">Next match{nextMatch.opp ? ` · vs ${nextMatch.opp}` : ""}</div>
              <div className="display kc-glow-gold" style={{ fontSize: 15, color: C.gold, margin: "6px 0" }}>
                {days === 0 ? "MATCH DAY" : `${days} DAY${days === 1 ? "" : "S"} OUT`}
              </div>
            </div>
            <DelBtn onDelete={() => onSetMatch(null)} />
          </div>
          {checklist.map((t, i) => (
            <label key={i} style={{ display: "flex", gap: 8, padding: "4px 0", fontSize: 15, alignItems: "flex-start" }}>
              <input type="checkbox" /> <span>{t}</span>
            </label>
          ))}
        </>
      )}
    </Card>
  );
}

/* ---------- Goals ---------- */
const GOAL_TYPES = [
  { id: "lift", label: "Lift (est. 1RM)" },
  { id: "bodyweight", label: "Body weight (lb)" },
  { id: "cleansheets", label: "Clean sheets" },
  { id: "saves", label: "Total saves" },
];

function GoalsCard({ goals, onAddGoal, onDelGoal, prMap, bodyweight, soccer }) {
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState("lift");
  const [exName, setExName] = useState("");
  const [target, setTarget] = useState("");
  const exOptions = [...new Set(Object.values(DAY_TEMPLATES).flatMap((t) => t.exercises.map((e) => e.name)))];

  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <H>Goals</H>
        <Btn onClick={() => setAdding(!adding)} style={{ padding: "6px 12px", marginBottom: 10 }}>{adding ? "Close" : "+ Goal"}</Btn>
      </div>

      {goals.length === 0 && !adding && (
        <div style={{ color: C.muted, fontSize: 15 }}>Set a target — "trap bar 250 by August" hits different when there's a bar filling toward it.</div>
      )}

      {goals.map((g, i) => {
        const { current, pct } = goalProgress(g, { prMap, bodyweight, soccer });
        const done = pct >= 100;
        return (
          <div key={i} style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 15, marginBottom: 4 }}>
              <span style={{ display: "flex", alignItems: "center" }}>
                {done ? "🏆 " : ""}{g.title}
                <DelBtn onDelete={() => onDelGoal(i)} />
              </span>
              <span style={{ color: done ? C.gold : C.muted }}>{current} / {g.target}</span>
            </div>
            <FillBar pct={pct} color={done ? C.gold : C.accent} glow={done} />
          </div>
        );
      })}

      {adding && (
        <div style={{ background: C.card2, border: `2px solid ${C.border}`, padding: 12, marginTop: 6 }}>
          <select value={type} onChange={(e) => setType(e.target.value)} style={{ ...inputStyle, marginBottom: 8 }}>
            {GOAL_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          {type === "lift" && (
            <>
              <input list="kc-ex" value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Exercise (e.g. Trap Bar Deadlift)" style={{ ...inputStyle, marginBottom: 8 }} />
              <datalist id="kc-ex">{exOptions.map((n) => <option key={n} value={n} />)}</datalist>
            </>
          )}
          <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Target number" inputMode="decimal" style={{ ...inputStyle, marginBottom: 8 }} />
          <Btn
            primary
            style={{ width: "100%" }}
            disabled={!parseFloat(target) || (type === "lift" && !exName.trim())}
            onClick={() => {
              const t = GOAL_TYPES.find((x) => x.id === type);
              const title = type === "lift" ? `${exName.trim()} ${target} lb` : `${t.label.split(" (")[0]} ${target}`;
              onAddGoal({ type, exercise: type === "lift" ? exName.trim() : undefined, target: parseFloat(target), title });
              setAdding(false); setExName(""); setTarget("");
              buzz(40); sfxBlip();
            }}
          >
            Set goal
          </Btn>
        </div>
      )}
    </Card>
  );
}

/* ---------- Home ---------- */
function Home({ todaysPlan, qs, week, sessions, onStart, onChat, chat, onNav, recs, soccer, tests, bodyweight, prMap, goals, onAddGoal, onDelGoal, onSkipToday, onRecovery, nextMatch, onSetMatch, onAdvanceWeek }) {
  const { thisCount, grade } = weekStats(sessions);
  const streak = dayStreak(sessions);
  const lastCoach = (chat || []).slice().reverse().find((m) => m.role === "assistant");
  const [seasonOpen, setSeasonOpen] = useState(false);
  const prs = recentPRs(sessions);
  const doneToday = sessions.some((s) => s.date === todayKey());
  const weekVol = sessions
    .filter((s) => Date.now() - new Date(s.date).getTime() < 7 * 864e5)
    .reduce((sum, s) => sum + s.exercises.reduce((a, e) => a + e.sets.reduce((b, st) => b + (st.reps || 0) * (st.weight || 0), 0), 0), 0);

  return (
    <>
      <Card style={{ borderColor: C.gold, padding: 18 }}>
        <div className="eyebrow">{(() => { const h = new Date().getHours(); return h < 12 ? "GOOD MORNING, LUCA" : h < 18 ? "GOOD AFTERNOON, LUCA" : "GOOD EVENING, LUCA"; })()} · {dayName()}</div>
        {todaysPlan ? (
          <>
            <div className="display" style={{ fontSize: 14, fontWeight: 400, margin: "10px 0 6px", lineHeight: 1.7 }}>{todaysPlan.type}</div>
            <div style={{ color: C.muted, fontSize: 16, marginBottom: 12 }}>
              {todaysPlan.exercises.length} exercises · ~60 min · {todaysPlan.note}
            </div>
            {qs.level !== "green" && todaysPlan.key !== "mobility" && (
              <div style={{ background: "#241F0E", border: `1px solid ${C.yellow}44`, color: C.yellow, borderRadius: 8, padding: "8px 12px", fontSize: 16, marginBottom: 12 }}>
                Quad is {qs.level} — substitutions active on leg work.
              </div>
            )}
            <Btn primary onClick={onStart} style={{ width: "100%" }}>{doneToday ? "Train again" : "Start workout"}</Btn>
            {!doneToday && (
              <button onClick={onSkipToday} style={{ background: "none", border: "none", color: C.muted, fontSize: 14, width: "100%", padding: "8px 0 0" }}>
                Can't train today? Skip → auto-reschedule
              </button>
            )}
          </>
        ) : (
          <>
            <div className="display" style={{ fontSize: 14, fontWeight: 400, margin: "10px 0 6px", lineHeight: 1.7 }}>Rest day</div>
            <div style={{ color: C.muted, fontSize: 16, marginBottom: 12 }}>Recovery is where the muscle gets built. Hydrate, eat, and give the quad its minutes.</div>
            <Btn primary onClick={onRecovery} style={{ width: "100%" }}>Start guided recovery · ~9 min</Btn>
          </>
        )}
        <div style={{ marginTop: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span className="eyebrow">Week progress</span>
            <span style={{ fontSize: 14, color: C.muted }}>{thisCount}/5</span>
          </div>
          <WeekBar pct={Math.min(100, (thisCount / 5) * 100)} />
        </div>
      </Card>

      {thisCount >= 5 && (
        <Card style={{ borderColor: C.gold, textAlign: "center" }}>
          <div className="display kc-glow-gold" style={{ fontSize: 13, color: C.gold, marginBottom: 6 }}>WEEK COMPLETE — 5/5</div>
          <div style={{ color: C.muted, fontSize: 15, marginBottom: 10 }}>Full week banked. Ready to roll the program forward?</div>
          <Btn primary onClick={onAdvanceWeek} style={{ width: "100%" }}>Advance to next matchday →</Btn>
        </Card>
      )}

      <MatchCountdown nextMatch={nextMatch} onSetMatch={onSetMatch} onNav={onNav} />

      {/* form strip: streak · grade · volume */}
      <div style={{ display: "flex", gap: 10, marginBottom: 12, alignItems: "stretch" }}>
        {[
          { val: streak > 1 ? <><span className="kc-flame">🔥</span><CountUp value={streak} /></> : <CountUp value={streak} />, color: streak > 1 ? C.gold : C.text, label: "Day streak", to: "stats" },
          { val: grade, color: grade === "A" ? C.green : grade === "B" ? C.accent : C.text, label: `${thisCount}/5 sessions`, to: "schedule" },
          { val: <CountUp value={weekVol} />, color: C.text, label: "7-day lb", to: "stats" },
        ].map((t, i) => (
          <div key={i} onClick={() => onNav(t.to)} style={{ flex: 1, cursor: "pointer", display: "flex" }}>
            <Card style={{ marginBottom: 0, textAlign: "center", padding: "12px 6px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", minHeight: 74 }}>
              <div className="display" style={{ fontSize: 15, fontWeight: 400, color: t.color, lineHeight: 1.4, whiteSpace: "nowrap" }}>{t.val}</div>
              <div className="eyebrow" style={{ whiteSpace: "nowrap" }}>{t.label}</div>
            </Card>
          </div>
        ))}
      </div>

      {recs && recs.length > 0 && (
        <Card>
          <H>Coach recommends</H>
          {recs.map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
              <span style={{ fontSize: 20 }}>{r.icon}</span>
              <span style={{ flex: 1, fontSize: 16, lineHeight: 1.35 }}>{r.text}</span>
              {r.view && (
                <button className="kc-chip" onClick={() => onNav(r.view)} style={{ background: C.card2, border: `2px solid ${C.accent}`, color: C.accent, fontSize: 14, fontWeight: 700, padding: "5px 10px", whiteSpace: "nowrap" }}>
                  {r.label} →
                </button>
              )}
            </div>
          ))}
        </Card>
      )}

      <GoalsCard goals={goals} onAddGoal={onAddGoal} onDelGoal={onDelGoal} prMap={prMap} bodyweight={bodyweight} soccer={soccer} />

      {lastCoach && (
        <Card style={{ borderLeft: `3px solid ${C.accent}` }}>
          <div className="eyebrow" style={{ marginBottom: 4 }}>Coach's notes</div>
          <div style={{ fontSize: 16, color: C.text, whiteSpace: "pre-wrap", maxHeight: 110, overflow: "hidden" }}>
            {lastCoach.text.length > 260 ? lastCoach.text.slice(0, 260) + "…" : lastCoach.text}
          </div>
          <button onClick={onChat} style={{ background: "none", border: "none", color: C.accent, fontSize: 14, fontWeight: 700, padding: "6px 0 0" }}>
            Open chat →
          </button>
        </Card>
      )}

      {prs.length > 0 && (
        <Card>
          <H>Recent PRs</H>
          {prs.map((p, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 16 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="display" style={{ background: C.gold, color: "#1F1500", borderRadius: 5, fontSize: 10, fontWeight: 800, padding: "2px 6px" }}>PR</span>
                {p.name}
              </span>
              <span style={{ color: C.muted }}>{p.e1rm} lb · {p.date.slice(5)}</span>
            </div>
          ))}
        </Card>
      )}

      {(sessions.length > 0 || (soccer || []).length > 0) && (
        <Card style={{ padding: seasonOpen ? 16 : "10px 16px" }}>
          <button onClick={() => setSeasonOpen(!seasonOpen)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", background: "none", border: "none", color: "inherit", padding: 0 }}>
            <H>Season totals</H>
            <span style={{ color: C.muted, fontSize: 15, marginBottom: 10 }}>{seasonOpen ? "▲" : "▼"}</span>
          </button>
          {seasonOpen && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 14px", fontSize: 16 }}>
            {(() => {
              const totalVol = sessions.reduce((sum, x) => sum + x.exercises.reduce((a, e) => a + e.sets.reduce((b, st) => b + (st.reps || 0) * (st.weight || 0), 0), 0), 0);
              const prCount = recentPRs(sessions, 999).length;
              const m = (soccer || []).filter((e) => e.kind === "match");
              const mins = (soccer || []).reduce((a, e) => a + (e.minutes || 0), 0);
              const saves = m.reduce((a, e) => a + (e.saves || 0), 0);
              const cleans = m.filter((e) => e.conceded === 0).length;
              const rx = (tests || []).filter((t) => t.metric === "reaction");
              const bestRx = rx.length ? Math.min(...rx.map((t) => t.value)) : null;
              const rows = [
                ["Gym sessions", sessions.length],
                ["Total volume", totalVol >= 1000 ? `${(totalVol / 1000).toFixed(1)}k lb` : `${Math.round(totalVol)} lb`],
                ["PRs set", prCount],
                ["Soccer minutes", mins],
                ["Saves", saves],
                ["Clean sheets", cleans],
              ];
              if (bestRx) rows.push(["Best reaction", `${bestRx} ms`]);
              return rows.map(([label, val], i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.border}`, padding: "4px 0" }}>
                  <span style={{ color: C.muted }}>{label}</span>
                  <b style={{ color: C.accent }}>{val}</b>
                </div>
              ));
            })()}
          </div>
          )}
        </Card>
      )}

      <Card>
        <H>Fixture list</H>
        {week.days.map((d) => (
          <button key={d.day} onClick={() => onNav("schedule")} style={{ display: "flex", justifyContent: "space-between", width: "100%", background: "none", border: "none", borderBottom: `1px solid ${C.border}`, padding: "8px 0", fontSize: 17, color: "inherit", textAlign: "left" }}>
            <span style={{ color: d.day === dayName() ? C.accent : C.text, fontWeight: d.day === dayName() ? 700 : 400 }}>{d.day}</span>
            <span style={{ color: C.muted }}>{d.type} ›</span>
          </button>
        ))}
        <div style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>Wed + Sun: soccer / rest · tap a day to manage</div>
      </Card>

      <div className="eyebrow" style={{ textAlign: "center", padding: "6px 0 2px", opacity: 0.7 }}>
        KEEPER COACH v1.0 · BUILT FOR LUCA · SWARTHMORE PA
      </div>

    </>
  );
}

/* ---------- Workout ---------- */
/* 5-min warm-ups per session type */
const WARMUPS = {
  upperPush: ["60s jump rope or arm circles + band pull-aparts", "10 scap push-ups", "10/side band external rotations", "2 light warm-up sets of the first lift"],
  upperPull: ["60s jump rope + dead hang 20s", "10 scap pulls", "10 band face pulls", "2 light warm-up sets of the first lift"],
  lowerSafe: ["3 min bike or brisk walk", "10 leg swings each direction (easy on left)", "8/side glute bridges", "10 bodyweight RDLs", "2 easy box step-ups per side"],
  fullPower: ["3 min light jog or skips", "10 hip openers", "5/side low-intent lateral hops", "8 med-ball chest passes (light)"],
  mobility: ["2 min easy walk or bike to raise body temp"],
  gkfield: ["3 min jog with high knees + side shuffles", "10 leg swings each way (easy left)", "10 easy volley catches to warm the hands", "3 low-intent set-position hops"],
  custom: ["3 min light cardio", "Dynamic stretches for today's muscle groups", "1-2 light warm-up sets of your first exercise"],
};

function Warmup({ plan, onDone }) {
  const items = WARMUPS[plan.key] || WARMUPS.custom;
  return (
    <Card style={{ borderColor: C.accentDim }}>
      <H>Warm-up · 5 min</H>
      <div style={{ color: C.muted, fontSize: 15, marginBottom: 8 }}>Cold muscles + a healing quad don't mix. Quick and easy:</div>
      {items.map((t, i) => (
        <label key={i} style={{ display: "flex", gap: 8, padding: "6px 0", fontSize: 17, alignItems: "flex-start" }}>
          <input type="checkbox" /> <span>{t}</span>
        </label>
      ))}
      <Btn primary onClick={onDone} style={{ width: "100%", marginTop: 12 }}>Warmed up — let's go</Btn>
      <button onClick={onDone} style={{ background: "none", border: "none", color: C.muted, fontSize: 14, width: "100%", padding: "10px 0 2px" }}>
        Skip (already warm)
      </button>
    </Card>
  );
}

function initSession(plan) {
  return {
    date: todayKey(),
    type: plan.type,
    plan,
    startedAt: Date.now(),
    exIdx: 0,
    quadBefore: null,
    quadAfter: null,
    notes: "",
    exercises: plan.exercises.map((e) => ({ name: e.name, sets: [] })),
  };
}

function Workout({ plan, active, setActive, qs, onStart, onFinish, onAskCoach, customWorkouts, onSaveCustom, onDeleteCustom, onStartAny, prMap, onPR, program, sessions }) {
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState("");
  const [rpe, setRpe] = useState(8);
  const [rest, setRest] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [building, setBuilding] = useState(false);
  const [excluded, setExcluded] = useState([]);
  const timerRef = useRef(null);

  useEffect(() => {
    if (rest > 0) {
      timerRef.current = setTimeout(() => {
        if (rest === 1) {
          beep();
          buzz(200);
        } else if (rest <= 4) {
          sfxBlip();
        }
        setRest((r) => r - 1);
      }, 1000);
    }
    return () => clearTimeout(timerRef.current);
  }, [rest]);

  if (!active) {
    if (building)
      return (
        <Builder
          program={program}
          onCancel={() => setBuilding(false)}
          onSave={(w) => {
            onSaveCustom(w);
            setBuilding(false);
          }}
        />
      );
    return (
      <>
        {plan ? (
          <Card>
            <H>Today: {plan.type}</H>
            <div style={{ color: C.muted, fontSize: 14, marginBottom: 6 }}>Uncheck anything you're dropping today.</div>
            {plan.exercises.map((e, i) => {
              const off = excluded.includes(i);
              return (
                <label key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: `1px solid ${C.border}`, opacity: off ? 0.4 : 1 }}>
                  <input
                    type="checkbox"
                    checked={!off}
                    onChange={() => setExcluded(off ? excluded.filter((k) => k !== i) : [...excluded, i])}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    <div style={{ fontWeight: 600, fontSize: 17, textDecoration: off ? "line-through" : "none" }}>{e.name}</div>
                    <div style={{ color: C.muted, fontSize: 14 }}>{e.sets} × {e.reps} · rest {e.rest}s · RPE {e.rpe}</div>
                  </span>
                </label>
              );
            })}
            <Btn
              primary
              disabled={excluded.length >= plan.exercises.length}
              onClick={() => {
                const kept = plan.exercises.filter((_, i) => !excluded.includes(i));
                onStartAny({ ...plan, exercises: kept });
                setExcluded([]);
              }}
              style={{ width: "100%", marginTop: 14 }}
            >
              Start today's workout{excluded.length ? ` (${plan.exercises.length - excluded.length} exercises)` : ""}
            </Btn>
          </Card>
        ) : (
          <Card>
            <H>Rest day</H>
            <div style={{ color: C.muted, fontSize: 17 }}>No programmed session — your own workouts below are always available.</div>
          </Card>
        )}

        <Card>
          <H>Keeper field sessions</H>
          <div style={{ color: C.muted, fontSize: 15, marginBottom: 8 }}>
            Take these to the pitch — rounds and rest run through the same player. Kicking work is right-foot only until the quad clears.
          </div>
          {Object.values(GK_FIELD).map((w, idx) => (
            <div key={idx} style={{ border: `2px solid ${C.border}`, padding: 12, marginBottom: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 17 }}>🧤 {w.type}</div>
              <div style={{ color: C.muted, fontSize: 14, margin: "2px 0 8px" }}>{w.exercises.map((e) => e.name.split(":")[0].split("(")[0].trim()).slice(0, 4).join(" · ")}…</div>
              <Btn primary onClick={() => onStartAny(w)} style={{ width: "100%", padding: "9px 12px" }}>Start field session</Btn>
            </div>
          ))}
        </Card>

        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <H>My workouts</H>
            <Btn primary onClick={() => setBuilding(true)} style={{ padding: "8px 14px" }}>+ New</Btn>
          </div>
          {(customWorkouts || []).length === 0 && (
            <div style={{ color: C.muted, fontSize: 16 }}>
              Build from scratch, copy a program day, or have Coach AI generate one from a description.
            </div>
          )}
          {(customWorkouts || []).map((w, idx) => (
            <div key={idx} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 18 }}>{w.type}</div>
              <div style={{ color: C.muted, fontSize: 14, margin: "2px 0 8px" }}>{w.exercises.map((e) => e.name).join(" · ")}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn primary onClick={() => onStartAny(w)} style={{ flex: 1, padding: "8px 12px" }}>Start</Btn>
                <Btn onClick={() => onDeleteCustom(idx)} style={{ padding: "8px 12px" }}>Delete</Btn>
              </div>
            </div>
          ))}
        </Card>
      </>
    );
  }

  const p = active.plan || plan;

  if (active.quadBefore === null)
    return <PainCheck title="Pre-workout quad check" onDone={(pain) => setActive({ ...active, quadBefore: pain })} />;

  if (!active.warmedUp) return <Warmup plan={p} onDone={() => setActive({ ...active, warmedUp: true })} />;

  const i = active.exIdx;
  if (i >= p.exercises.length || active.finishing)
    return (
      <PainCheck
        title="Post-workout quad check"
        onDone={(pain) => onFinish({ ...active, quadAfter: pain, endedAt: Date.now(), finishing: undefined })}
      />
    );

  const exPlan = p.exercises[i];
  const exLog = active.exercises[i];
  const quadFlag = qs.level !== "green" && exPlan.sub;
  const nextEx = p.exercises[i + 1];

  const logSet = () => {
    const set = { reps: parseInt(reps) || 0, weight: parseFloat(weight) || 0, rpe };
    const exercises = active.exercises.map((e, idx) => (idx === i ? { ...e, sets: [...e.sets, set] } : e));
    setActive({ ...active, exercises });
    buzz(40);
    sfxBlip();
    const v = e1rmOf(set.weight, set.reps);
    const sessionBest = Math.max(0, ...exLog.sets.map((st) => e1rmOf(st.weight, st.reps)));
    if (v > 0 && v > Math.max(prMap[exPlan.name] || 0, sessionBest)) {
      onPR({ name: exPlan.name, e1rm: Math.round(v) });
    }
    setReps("");
    setRestTotal(exPlan.rest);
    setRest(exPlan.rest);
  };

  /* Rest takeover screen */
  if (rest > 0) {
    const R = 74;
    const circ = 2 * Math.PI * R;
    const frac = restTotal ? rest / restTotal : 0;
    const setsDone = exLog.sets.length;
    const moreSets = setsDone < exPlan.sets;
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 80, background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div className="eyebrow" style={{ marginBottom: 14 }}>Rest</div>
        <div style={{ position: "relative", width: 180, height: 180, marginBottom: 20 }}>
          <svg width="180" height="180">
            <circle cx="90" cy="90" r={R} stroke={C.border} strokeWidth="8" fill="none" />
            <circle
              cx="90" cy="90" r={R}
              stroke={rest <= 5 ? C.gold : C.accent} strokeWidth="8" fill="none" strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)}
              transform="rotate(-90 90 90)" style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s ease" }}
            />
          </svg>
          <div className={`display ${rest <= 5 ? "kc-glow-gold" : "kc-glow"}`} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 400, color: rest <= 5 ? C.gold : C.text, transform: rest <= 5 ? "scale(1.08)" : "none", transition: "transform 0.3s ease, color 0.3s ease" }}>
            {rest}
          </div>
        </div>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div className="eyebrow">Up next</div>
          <div className="display" style={{ fontSize: 22, fontWeight: 600, margin: "6px 0", lineHeight: 1.3, fontFamily: "'VT323', monospace" }}>
            {moreSets ? `${exPlan.name} — set ${setsDone + 1} of ${exPlan.sets}` : nextEx ? nextEx.name : "Finish + quad check"}
          </div>
          <div style={{ color: C.muted, fontSize: 16 }}>
            {moreSets ? `Target ${exPlan.reps} @ RPE ${exPlan.rpe}` : nextEx ? `${nextEx.sets} × ${nextEx.reps} · ${nextEx.cues}` : "Nice work — log how the quad feels"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Btn onClick={() => { setRest(rest + 30); setRestTotal(restTotal + 30); }}>+30s</Btn>
          <Btn primary onClick={() => setRest(0)}>Skip rest</Btn>
        </div>
        <div style={{ marginTop: 18, textAlign: "center" }}>
          <PixelBall size={28} />
          <div style={{ color: C.muted, fontSize: 14, marginTop: 6 }}>Sip water · shake it out</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="eyebrow" style={{ marginBottom: 6 }}>Exercise {i + 1} / {p.exercises.length} · {p.type}</div>
      <Card style={{ borderColor: C.accentDim }}>
        <div style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.25 }}>{exPlan.name}</div>
        <div style={{ color: C.accent, fontSize: 17, fontWeight: 600, margin: "4px 0" }}>
          Target: {exPlan.sets} × {exPlan.reps} @ RPE {exPlan.rpe} · rest {exPlan.rest}s
        </div>
        <div style={{ color: C.muted, fontSize: 16, marginBottom: 8 }}>{exPlan.cues}</div>
        {(() => {
          const sg = suggestWeight(sessions || [], exPlan.name);
          return sg ? (
            <button className="kc-chip" onClick={() => setWeight(String(sg.weight))} style={{ display: "block", background: C.card2, border: `2px solid ${C.accent}`, color: C.accent, fontSize: 15, fontWeight: 700, padding: "6px 10px", marginBottom: 8, textAlign: "left" }}>
              🎯 Coach's load: {sg.weight} lb — tap to use ({sg.note})
            </button>
          ) : null;
        })()}
        {prMap[exPlan.name] > 0 && (
          <div style={{ color: C.gold, fontSize: 14, marginBottom: 8 }}>Club record: est. 1RM {Math.round(prMap[exPlan.name])} lb — beat it.</div>
        )}
        {quadFlag && (
          <div style={{ background: "#241F0E", border: `1px solid ${C.yellow}44`, color: C.yellow, borderRadius: 8, padding: "8px 12px", fontSize: 16, marginBottom: 8 }}>
            Quad {qs.level}: {exPlan.sub}
          </div>
        )}
        {exLog.sets.map((s, k) => (
          <div key={k} style={{ fontSize: 16, color: C.muted }}>Set {k + 1}: {s.reps} reps × {s.weight} lb · RPE {s.rpe}</div>
        ))}
        <div style={{ marginTop: 12 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input value={reps} onFocus={selectAll} onChange={(e) => setReps(e.target.value)} placeholder="Reps" inputMode="numeric" style={inputStyle} />
            <input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight (lb)" inputMode="decimal" style={inputStyle} />
          </div>
          <div style={{ fontSize: 16, color: C.muted, marginBottom: 4 }}>RPE: {rpe}</div>
          <input type="range" min={5} max={10} value={rpe} onChange={(e) => setRpe(parseInt(e.target.value))} />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Btn primary onClick={logSet} style={{ flex: 1 }} disabled={!reps}>Log set</Btn>
            <Btn onClick={() => setActive({ ...active, exIdx: i + 1 })}>{exLog.sets.length ? "Next exercise" : "Skip exercise"}</Btn>
          </div>
        </div>
      </Card>
      <div style={{ display: "flex", gap: 8 }}>
        <Btn onClick={onAskCoach} style={{ flex: 1 }}>Ask Coach</Btn>
        <Btn onClick={() => setActive({ ...active, finishing: true })} style={{ flex: 1 }}>Finish workout</Btn>
      </div>
    </>
  );
}

function PainCheck({ title, onDone }) {
  const [pain, setPain] = useState(2);
  return (
    <Card>
      <H>{title}</H>
      <div style={{ color: C.muted, fontSize: 16, marginBottom: 10 }}>Left quad right now, 0 = nothing, 10 = worst.</div>
      <div className="display" style={{ fontSize: 32, fontWeight: 400, color: pain <= 3 ? C.green : pain <= 6 ? C.yellow : C.red, textAlign: "center" }}>{pain}</div>
      <input type="range" min={0} max={10} value={pain} onChange={(e) => setPain(parseInt(e.target.value))} />
      <Btn primary onClick={() => onDone(pain)} style={{ width: "100%", marginTop: 12 }}>Continue</Btn>
    </Card>
  );
}

/* ---------- Builder (scratch / copy / AI) ---------- */
function Builder({ onSave, onCancel, program }) {
  const [name, setName] = useState("");
  const [exercises, setExercises] = useState([]);
  const [exName, setExName] = useState("");
  const [sets, setSets] = useState("3");
  const [repsT, setRepsT] = useState("8–10");
  const [restT, setRestT] = useState("90");
  const [cues, setCues] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const templates = [
    ...Object.entries(DAY_TEMPLATES).map(([key, t]) => ({ key, ...t })),
    ...Object.entries(GK_FIELD).map(([key, t]) => ({ ...t, key: "gk-" + key })),
  ];

  const loadTemplate = (key) => {
    const t = templates.find((x) => x.key === key);
    if (!t) return;
    setName(`Copy of ${t.type}`);
    setExercises(JSON.parse(JSON.stringify(t.exercises)));
  };

  const aiGenerate = async () => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError("");
    try {
      const system = `You design gym workouts for Luca, a 17-year-old goalkeeper recovering from a left quad strain (avoid heavy isolated quad work; single-leg controlled work only if pain-free). Equipment: Smith machine, dumbbells, barbells, cables. Respond ONLY with raw JSON, no markdown fences, no preamble, in exactly this shape: {"type":"Workout Name","exercises":[{"name":"","group":"","sets":3,"reps":"8–10","rest":90,"cues":"","sub":null,"rpe":8}]} with 4–7 exercises.`;
      const text = await callClaude([{ role: "user", content: aiPrompt }], system);
      const clean = text.replace(/```json|```/g, "").trim();
      const w = JSON.parse(clean);
      if (!w.type || !Array.isArray(w.exercises)) throw new Error("bad shape");
      setName(w.type);
      setExercises(
        w.exercises.map((e) => ({
          name: e.name || "Exercise",
          group: e.group || "Custom",
          sets: parseInt(e.sets) || 3,
          reps: String(e.reps || "8–10"),
          rest: parseInt(e.rest) || 90,
          cues: e.cues || "Controlled reps, full range",
          sub: e.sub || null,
          rpe: parseInt(e.rpe) || 8,
        }))
      );
    } catch (e) {
      setAiError("Couldn't generate that one — try rewording and send again.");
    }
    setAiLoading(false);
  };

  const addExercise = () => {
    if (!exName.trim()) return;
    setExercises([
      ...exercises,
      { name: exName.trim(), group: "Custom", sets: parseInt(sets) || 3, reps: repsT || "8–10", rest: parseInt(restT) || 90, cues: cues.trim() || "Controlled reps, full range", sub: null, rpe: 8 },
    ]);
    setExName("");
    setCues("");
  };

  return (
    <>
      <Card>
        <H>Build a workout</H>

        <div className="eyebrow" style={{ marginBottom: 6 }}>Start from a program day</div>
        <select defaultValue="" onChange={(e) => e.target.value && loadTemplate(e.target.value)} style={{ ...inputStyle, marginBottom: 12 }}>
          <option value="">Choose a template to copy…</option>
          {templates.map((t) => (
            <option key={t.key} value={t.key}>{t.type}</option>
          ))}
        </select>

        {COACH_ENABLED ? (
          <>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Or let Coach AI build it</div>
            <input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder='e.g. "45-min upper body pump, no bench"' style={{ ...inputStyle, marginBottom: 8 }} />
            <Btn onClick={aiGenerate} disabled={aiLoading || !aiPrompt.trim()} style={{ width: "100%", marginBottom: 4 }}>
              {aiLoading ? "Coach is writing it…" : "Generate with Coach AI"}
            </Btn>
            {aiError && <div style={{ color: C.red, fontSize: 14, marginTop: 4 }}>{aiError}</div>}
          </>
        ) : (
          <div style={{ color: C.muted, fontSize: 14 }}>AI-generated workouts arrive with Coach chat — copy a template above for now.</div>
        )}
      </Card>

      <Card>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Workout name (e.g. GK Explosive Day)" style={{ ...inputStyle, marginBottom: 10 }} />

        {exercises.map((e, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 16 }}>
            <span><b>{e.name}</b> · {e.sets} × {e.reps} · rest {e.rest}s</span>
            <button onClick={() => setExercises(exercises.filter((_, k) => k !== i))} style={{ background: "none", border: "none", color: C.red, fontSize: 16, fontWeight: 600 }}>Remove</button>
          </div>
        ))}

        <div style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, padding: 12, marginTop: 12 }}>
          <input value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Exercise name" style={{ ...inputStyle, marginBottom: 8 }} />
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input value={sets} onChange={(e) => setSets(e.target.value)} placeholder="Sets" inputMode="numeric" style={inputStyle} />
            <input value={repsT} onChange={(e) => setRepsT(e.target.value)} placeholder="Reps" style={inputStyle} />
            <input value={restT} onChange={(e) => setRestT(e.target.value)} placeholder="Rest (s)" inputMode="numeric" style={inputStyle} />
          </div>
          <input value={cues} onChange={(e) => setCues(e.target.value)} placeholder="Form cue (optional)" style={{ ...inputStyle, marginBottom: 8 }} />
          <Btn onClick={addExercise} style={{ width: "100%" }} disabled={!exName.trim()}>+ Add exercise</Btn>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <Btn onClick={onCancel} style={{ flex: 1 }}>Cancel</Btn>
          <Btn primary style={{ flex: 1 }} disabled={!name.trim() || exercises.length === 0} onClick={() => onSave({ type: name.trim(), key: "custom", exercises, note: "Custom workout" })}>
            Save workout
          </Btn>
        </div>
        <div style={{ color: C.muted, fontSize: 14, marginTop: 10 }}>
          Keep loaded quad work out until your status badge is green — templates and AI builds already respect that.
        </div>
      </Card>
    </>
  );
}

/* ---------- Injury ---------- */
function Injury({ log, qs, onAdd, onDelete, onRecovery }) {
  const [pain, setPain] = useState(3);
  const [location, setLocation] = useState("VMO (inner quad)");
  const [swelling, setSwelling] = useState(false);
  const [notes, setNotes] = useState("");
  const chartData = log.slice(-14).map((e) => ({ date: e.date.slice(5), pain: e.pain }));

  return (
    <>
      <Card style={{ borderColor: statusColor(qs.level) + "66" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 14, height: 14, borderRadius: 99, background: statusColor(qs.level) }} />
          <div>
            <div className="display" style={{ fontSize: 11, fontWeight: 400, textTransform: "uppercase", lineHeight: 1.6 }}>Left quad: {qs.level}</div>
            <div style={{ color: C.muted, fontSize: 16 }}>
              {qs.label}{qs.avg != null ? ` · avg ${qs.avg.toFixed(1)}/10` : ""}
              {(() => {
                if (log.length < 6) return null;
                const prev = log.slice(-6, -3).reduce((a, e) => a + e.pain, 0) / 3;
                const diff = qs.avg - prev;
                if (Math.abs(diff) < 0.4) return <span style={{ color: C.muted }}> · steady →</span>;
                return diff < 0 ? <span style={{ color: C.green }}> · improving ↓</span> : <span style={{ color: C.red }}> · worsening ↑</span>;
              })()}
            </div>
          </div>
        </div>
        {qs.level === "red" && (
          <div style={{ color: C.red, fontSize: 16, marginTop: 10 }}>
            If pain is sharp or shooting, you can't bear weight normally, or swelling hasn't improved in 48 hours — see a PT or doctor before training legs again.
          </div>
        )}
      </Card>

      <Card>
        <H>Log a check-in</H>
        <div style={{ fontSize: 16, color: C.muted }}>Pain: {pain}/10</div>
        <input type="range" min={0} max={10} value={pain} onChange={(e) => setPain(parseInt(e.target.value))} />
        <select value={location} onChange={(e) => setLocation(e.target.value)} style={{ ...inputStyle, marginTop: 8 }}>
          <option>VMO (inner quad)</option>
          <option>Vastus lateralis (outer quad)</option>
          <option>Rectus femoris (middle)</option>
          <option>Hip flexor / upper quad</option>
        </select>
        <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "10px 0", fontSize: 17 }}>
          <input type="checkbox" checked={swelling} onChange={(e) => setSwelling(e.target.checked)} /> Visible swelling
        </label>
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (trigger, tightness, ROM…)" style={inputStyle} />
        <Btn primary style={{ width: "100%", marginTop: 10 }} onClick={() => { onAdd({ date: todayKey(), time: new Date().toTimeString().slice(0, 5), pain, location, swelling, notes }); setNotes(""); buzz(40); }}>
          Save check-in
        </Btn>
      </Card>

      {chartData.length > 1 && (
        <Card>
          <H>Pain trend</H>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData}>
              <CartesianGrid stroke={C.border} vertical={false} />
              <XAxis dataKey="date" stroke={C.muted} fontSize={11} />
              <YAxis domain={[0, 10]} stroke={C.muted} fontSize={11} width={24} />
              <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
              <Line type="monotone" dataKey="pain" stroke={C.accent} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {log.length > 0 && (
        <Card>
          <H>Check-in history</H>
          {log.slice(-10).reverse().map((e, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 15 }}>
              <span style={{ flex: 1 }}>
                <b style={{ color: e.pain <= 3 ? C.green : e.pain <= 6 ? C.yellow : C.red }}>{e.pain}/10</b> · {e.location}{e.swelling ? " · swelling" : ""}
                {e.notes ? <span style={{ color: C.muted }}> — {e.notes}</span> : ""}
              </span>
              <span style={{ color: C.muted, whiteSpace: "nowrap", marginLeft: 8 }}>{e.date.slice(5)} {e.time}</span>
              <DelBtn onDelete={() => onDelete(log.length - 1 - i)} />
            </div>
          ))}
        </Card>
      )}

      <Card>
        <H>Guided recovery</H>
        <div style={{ color: C.muted, fontSize: 15, marginBottom: 10 }}>Auto-advancing stretch + roll flow, built around the left quad. Timers run themselves — just follow along.</div>
        <Btn primary onClick={onRecovery} style={{ width: "100%" }}>Start · ~9 min</Btn>
      </Card>

      <Card>
        <H>Tonight's recovery checklist</H>
        {["Ice 15 min if pain ≥5 or swelling", "Foam roll quads — gentle around the sore spot, not on it", "Couch stretch 60s/side, easy intensity", "Massage gun, low speed, 3 min around left quad", "Isometric quad sets: 10 × 5s, pain-free only"].map((t, i) => (
          <label key={i} style={{ display: "flex", gap: 8, padding: "6px 0", fontSize: 17, alignItems: "flex-start" }}>
            <input type="checkbox" /> <span>{t}</span>
          </label>
        ))}
      </Card>
    </>
  );
}

/* ---------- Chat ---------- */
function Chat({ chat, setChat, context }) {
  const [input, setInput] = useState("");
  if (!COACH_ENABLED) {
    return (
      <Card style={{ textAlign: "center", padding: 24 }}>
        <div className="display" style={{ fontSize: 14, color: C.gold, marginBottom: 10 }}>COACH — COMING SOON</div>
        <div style={{ color: C.muted, fontSize: 16, lineHeight: 1.5 }}>
          AI chat isn't switched on for this build yet — it's a zero-cost choice for now.
          Everything else keeps working: workouts, quad tracking, soccer log, goals, tests, and history.
        </div>
      </Card>
    );
  }
  const [loading, setLoading] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 3000);
    return () => clearTimeout(t);
  }, [confirmClear]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  const send = async (text) => {
    if (!text.trim() || loading) return;
    const history = [...chat, { role: "user", text }];
    setChat(history);
    setInput("");
    setLoading(true);
    try {
      // merge consecutive same-role messages and ensure the thread starts with a user turn
      const merged = [];
      history.forEach((m) => {
        const last = merged[merged.length - 1];
        if (last && last.role === m.role) last.content += "\n\n" + m.text;
        else merged.push({ role: m.role, content: m.text });
      });
      if (merged[0] && merged[0].role === "assistant") merged.unshift({ role: "user", content: "(Opening my training log)" });
      const reply = await callClaude(merged, coachSystem(context));
      setChat([...history, { role: "assistant", text: reply || "Hmm, I didn't get a response — try again." }]);
    } catch (e) {
      setChat([...history, { role: "assistant", text: "Coach can't respond right now — this usually means the free starting credit has run out. Everything else in the app still works." }]);
    }
    setLoading(false);
  };

  const quick = ["Is my quad ready for legs today?", "Form check: trap bar deadlift", "What should I eat post-workout?", "Heavy or explosive before a match?"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 190px)" }}>
      {chat.length > 0 && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
          <button
            className="kc-btn"
            onClick={() => {
              if (confirmClear) {
                setChat([]);
                setConfirmClear(false);
                buzz(40);
              } else setConfirmClear(true);
            }}
            style={{
              background: confirmClear ? C.red : C.card2,
              border: `1px solid ${confirmClear ? C.red : C.border}`,
              borderRadius: 8,
              color: confirmClear ? "#fff" : C.muted,
              fontSize: 14,
              fontWeight: 700,
              padding: "6px 12px",
            }}
          >
            {confirmClear ? "Tap again to clear all" : "Clear chat"}
          </button>
        </div>
      )}
      <div style={{ flex: 1, overflowY: "auto", paddingBottom: 8 }}>
        {chat.length === 0 && (
          <Card>
            <H>Coach is here</H>
            <div style={{ color: C.muted, fontSize: 16, marginBottom: 10 }}>I can see today's workout, your quad log, and your last sessions. Ask anything.</div>
            {quick.map((q, i) => (
              <button key={i} onClick={() => send(q)} style={{ display: "block", width: "100%", textAlign: "left", background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", color: C.text, fontSize: 16, marginBottom: 6 }}>
                {q}
              </button>
            ))}
          </Card>
        )}
        {chat.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 8, animation: "kc-fadein 0.22s ease both" }}>
            <div style={{ maxWidth: "85%", background: m.role === "user" ? C.accentDim : C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 13px", fontSize: 17, whiteSpace: "pre-wrap" }}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && <div style={{ color: C.muted, fontSize: 16 }}>Coach is thinking…</div>}
        <div ref={endRef} />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(input)} placeholder="Ask your coach…" style={inputStyle} />
        <Btn primary onClick={() => send(input)} disabled={loading}>Send</Btn>
      </div>
    </div>
  );
}

/* ---------- Stats (Progress + GK Tests) ---------- */
function Stats({ sessions, injuryLog, tests, onAddTest, bodyweight, onAddBW, soccer, onAddSoccer, onDel }) {
  const [tab, setTab] = useState("progress");
  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[["progress", "Gym"], ["tests", "Tests"], ["soccer", "Soccer"], ["all", "All"]].map(([id, label]) => (
          <Btn key={id} primary={tab === id} onClick={() => setTab(id)} style={{ flex: 1, padding: "10px 6px" }}>{label}</Btn>
        ))}
      </div>
      {tab === "progress" && <Progress sessions={sessions} injuryLog={injuryLog} bodyweight={bodyweight} onAddBW={onAddBW} onDel={onDel} />}
      {tab === "tests" && <GKTests tests={tests} onAddTest={onAddTest} onDelTest={onDel.test} />}
      {tab === "soccer" && <SoccerLog entries={soccer} onAdd={onAddSoccer} onDelete={onDel.soccer} />}
      {tab === "all" && <AllHistory sessions={sessions} injuryLog={injuryLog} tests={tests} bodyweight={bodyweight} soccer={soccer} />}
    </>
  );
}

/* ---------- Unified activity feed ---------- */
function AllHistory({ sessions, injuryLog, tests, bodyweight, soccer }) {
  const feed = [
    ...sessions.map((x) => ({ date: x.date, tag: "GYM", color: C.accent, text: `${x.type} — quad ${x.quadBefore}→${x.quadAfter}/10` })),
    ...injuryLog.map((x) => ({ date: x.date, tag: "QUAD", color: x.pain <= 3 ? C.green : x.pain <= 6 ? C.yellow : C.red, text: `Check-in ${x.pain}/10 · ${x.location}${x.swelling ? " · swelling" : ""}` })),
    ...(tests || []).map((x) => ({ date: x.date, tag: "TEST", color: C.gold, text: x.metric === "reaction" ? `Reaction ${x.value} ms` : `${x.metric} ${x.value}"` })),
    ...(bodyweight || []).map((x) => ({ date: x.date, tag: "BW", color: C.muted, text: `Weigh-in ${x.lb} lb` })),
    ...(soccer || []).map((x) => ({ date: x.date, tag: "SOCCER", color: C.green, text: x.kind === "match" ? `Match ${x.saves}sv/${x.conceded}ga · rated ${x.rating}/10${x.conceded === 0 ? " · CLEAN SHEET" : ""}` : `${x.kind === "gk" ? "GK training" : "Team training"} · rated ${x.rating}/10` })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);

  if (!feed.length)
    return (
      <Card>
        <H>Nothing yet</H>
        <div style={{ color: C.muted, fontSize: 16 }}>Everything you log — workouts, quad check-ins, weigh-ins, tests, soccer — shows up here in one timeline.</div>
      </Card>
    );

  return (
    <Card>
      <H>Everything logged</H>
      {feed.map((f, i) => (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 15 }}>
          <span className="display" style={{ fontSize: 7, background: f.color, color: "#03180A", padding: "3px 5px", marginTop: 2, flexShrink: 0 }}>{f.tag}</span>
          <span style={{ flex: 1, lineHeight: 1.35 }}>{f.text}</span>
          <span style={{ color: C.muted, whiteSpace: "nowrap", fontSize: 14 }}>{f.date.slice(5)}</span>
        </div>
      ))}
    </Card>
  );
}

/* ---------- Session history browser ---------- */
function SessionHistory({ sessions, onDelete }) {
  const [open, setOpen] = useState(null);
  if (!sessions.length) return null;
  return (
    <Card>
      <H>Session history</H>
      {sessions.slice(-15).reverse().map((s, i) => {
        const vol = Math.round(s.exercises.reduce((a, e) => a + e.sets.reduce((b, st) => b + (st.reps || 0) * (st.weight || 0), 0), 0));
        const isOpen = open === i;
        return (
          <div key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
            <button
              onClick={() => setOpen(isOpen ? null : i)}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", background: "none", border: "none", color: C.text, padding: "10px 0", fontSize: 16, textAlign: "left" }}
            >
              <span><b>{s.date.slice(5)}</b> · {s.type}</span>
              <span style={{ color: C.muted, fontSize: 14 }}>{vol ? vol.toLocaleString() + " lb " : ""}{isOpen ? "▲" : "▼"}</span>
            </button>
            {isOpen && (
              <div style={{ paddingBottom: 10, animation: "kc-fadein 0.2s ease both" }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 4 }}>
                  Quad {s.quadBefore}/10 → {s.quadAfter}/10
                </div>
                {s.exercises.filter((e) => e.sets.length).map((e, k) => (
                  <div key={k} style={{ fontSize: 15, padding: "3px 0" }}>
                    <b style={{ color: C.accent }}>{e.name}</b>
                    <div style={{ color: C.muted }}>
                      {e.sets.map((st, j) => `${st.reps}×${st.weight}lb @${st.rpe}`).join("  ·  ")}
                    </div>
                  </div>
                ))}
                {!s.exercises.some((e) => e.sets.length) && <div style={{ color: C.muted, fontSize: 14 }}>No sets logged</div>}
                {onDelete && (
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
                    <DelBtn onDelete={() => { onDelete(sessions.length - 1 - i); setOpen(null); }} />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}

/* ---------- Soccer / GK match & training log ---------- */
function SoccerLog({ entries, onAdd, onDelete }) {
  const [cs, setCs] = useState(false);
  useEffect(() => {
    if (!cs) return;
    const t = setTimeout(() => setCs(false), 2600);
    return () => clearTimeout(t);
  }, [cs]);
  const [kind, setKind] = useState("match");
  const [minutes, setMinutes] = useState("");
  const [saves, setSaves] = useState("");
  const [conceded, setConceded] = useState("");
  const [rating, setRating] = useState(7);
  const [notes, setNotes] = useState("");

  const matches = entries.filter((e) => e.kind === "match");
  const chartData = matches.slice(-10).map((m) => ({ date: m.date.slice(5), saves: m.saves || 0, conceded: m.conceded || 0 }));
  const totSaves = matches.reduce((a, m) => a + (m.saves || 0), 0);
  const totConceded = matches.reduce((a, m) => a + (m.conceded || 0), 0);
  const savePct = totSaves + totConceded > 0 ? Math.round((totSaves / (totSaves + totConceded)) * 100) : null;
  const cleanSheets = matches.filter((m) => m.conceded === 0).length;

  return (
    <>
      {cs && (
        <>
          <Confetti />
          <div style={{ position: "fixed", top: "34%", left: 0, right: 0, margin: "0 auto", width: "fit-content", maxWidth: "84%", zIndex: 95, background: C.card, border: `2px solid ${C.green}`, padding: "16px 26px", textAlign: "center", animation: "kc-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both", boxShadow: "6px 6px 0 rgba(0,0,0,0.55)" }}>
            <div className="display kc-glow" style={{ fontSize: 14, color: C.green }}>CLEAN SHEET</div>
            <div style={{ fontSize: 16 }}>🧤 Nothing past you today</div>
          </div>
        </>
      )}
      {matches.length > 0 && (
        <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
          <Card style={{ flex: 1, marginBottom: 0, textAlign: "center", padding: 12 }}>
            <div className="display kc-glow" style={{ fontSize: 15, color: C.accent }}>{savePct !== null ? savePct + "%" : "—"}</div>
            <div className="eyebrow">Save pct</div>
          </Card>
          <Card style={{ flex: 1, marginBottom: 0, textAlign: "center", padding: 12 }}>
            <div className="display" style={{ fontSize: 15, color: C.green }}>{cleanSheets}</div>
            <div className="eyebrow">Clean sheets</div>
          </Card>
          <Card style={{ flex: 1, marginBottom: 0, textAlign: "center", padding: 12 }}>
            <div className="display" style={{ fontSize: 15 }}>{matches.length}</div>
            <div className="eyebrow">Matches</div>
          </Card>
        </div>
      )}

      <Card>
        <H>Log soccer</H>
        <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ ...inputStyle, marginBottom: 8 }}>
          <option value="match">Match (in goal)</option>
          <option value="gk">GK training session</option>
          <option value="team">Team training</option>
        </select>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Minutes" inputMode="numeric" style={inputStyle} />
          {kind === "match" && (
            <>
              <input value={saves} onChange={(e) => setSaves(e.target.value)} placeholder="Saves" inputMode="numeric" style={inputStyle} />
              <input value={conceded} onChange={(e) => setConceded(e.target.value)} placeholder="Conceded" inputMode="numeric" style={inputStyle} />
            </>
          )}
        </div>
        <div style={{ fontSize: 16, color: C.muted, marginBottom: 2 }}>How'd you play? {rating}/10</div>
        <input type="range" min={1} max={10} value={rating} onChange={(e) => setRating(parseInt(e.target.value))} />
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (footwork, distribution, 1v1s, crosses…)" style={{ ...inputStyle, marginTop: 8 }} />
        <Btn
          primary
          style={{ width: "100%", marginTop: 10 }}
          onClick={() => {
            onAdd({
              date: todayKey(),
              kind,
              minutes: parseInt(minutes) || 0,
              saves: kind === "match" ? parseInt(saves) || 0 : undefined,
              conceded: kind === "match" ? parseInt(conceded) || 0 : undefined,
              rating,
              notes,
            });
            if (kind === "match" && (parseInt(conceded) || 0) === 0) { setCs(true); sfxJingle(); buzz(150); }
            setMinutes(""); setSaves(""); setConceded(""); setNotes("");
            buzz(40);
          }}
        >
          Save entry
        </Btn>
        <div style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>
          Log matches and GK sessions here — heavy match weeks are a cue to lighten the next gym leg day.
        </div>
      </Card>

      {chartData.length > 1 && (
        <Card>
          <H>Saves vs conceded</H>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={chartData}>
              <CartesianGrid stroke={C.border} vertical={false} />
              <XAxis dataKey="date" stroke={C.muted} fontSize={13} />
              <YAxis stroke={C.muted} fontSize={13} width={24} allowDecimals={false} />
              <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
              <Bar dataKey="saves" fill={C.green} />
              <Bar dataKey="conceded" fill={C.red} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {entries.length > 0 && (
        <Card>
          <H>Recent</H>
          {entries.slice(-6).reverse().map((e, i) => (
            <div key={i} style={{ padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontSize: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <b>{e.kind === "match" ? "⚽ Match" : e.kind === "gk" ? "🧤 GK training" : "Team training"}</b>
                <span style={{ color: C.muted, display: "flex", alignItems: "center" }}>{e.date.slice(5)} · {e.rating}/10{onDelete && <DelBtn onDelete={() => onDelete(entries.length - 1 - i)} />}</span>
              </div>
              <div style={{ color: C.muted, fontSize: 15 }}>
                {e.minutes ? `${e.minutes} min` : ""}
                {e.kind === "match" ? ` · ${e.saves} saves, ${e.conceded} conceded${e.conceded === 0 ? " · CLEAN SHEET" : ""}` : ""}
                {e.notes ? ` · ${e.notes}` : ""}
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}

function Progress({ sessions, injuryLog, bodyweight, onAddBW, onDel }) {
  const [bw, setBw] = useState("");
  const bwData = (bodyweight || []).map((e) => ({ date: e.date.slice(5), lb: e.lb }));
  const bwChange =
    bwData.length > 1 ? (bwData[bwData.length - 1].lb - bwData[0].lb).toFixed(1) : null;
  const volByDate = sessions.map((s) => ({
    date: s.date.slice(5),
    volume: Math.round(s.exercises.reduce((a, e) => a + e.sets.reduce((b, st) => b + (st.reps || 0) * (st.weight || 0), 0), 0)),
  }));
  const painData = injuryLog.slice(-20).map((e) => ({ date: e.date.slice(5), pain: e.pain }));
  const e1rmSeries = (lift) =>
    sessions
      .map((s) => {
        const e = s.exercises.find((x) => x.name.toLowerCase().includes(lift));
        if (!e || !e.sets.length) return null;
        const best = Math.max(...e.sets.map((st) => e1rmOf(st.weight, st.reps)));
        return best > 0 ? { date: s.date.slice(5), e1rm: Math.round(best) } : null;
      })
      .filter(Boolean);
  const dl = e1rmSeries("deadlift");
  const bench = e1rmSeries("bench");

  return (
    <>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <H>Body weight</H>
          {bwChange !== null && (
            <span style={{ color: parseFloat(bwChange) >= 0 ? C.green : C.muted, fontSize: 14, fontWeight: 700 }}>
              {parseFloat(bwChange) >= 0 ? "+" : ""}{bwChange} lb since start
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={bw} onChange={(e) => setBw(e.target.value)} placeholder="Today's weight (lb)" inputMode="decimal" style={inputStyle} />
          <Btn
            primary
            disabled={!parseFloat(bw)}
            onClick={() => {
              onAddBW({ date: todayKey(), lb: parseFloat(bw) });
              setBw("");
              buzz(40);
            }}
          >
            Save
          </Btn>
        </div>
        {bwData.length > 1 && (
          <ResponsiveContainer width="100%" height={130}>
            <LineChart data={bwData}>
              <CartesianGrid stroke={C.border} vertical={false} />
              <XAxis dataKey="date" stroke={C.muted} fontSize={11} />
              <YAxis stroke={C.muted} fontSize={11} width={34} domain={["auto", "auto"]} />
              <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
              <Line type="monotone" dataKey="lb" stroke={C.gold} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
        {bwData.length > 0 && (
          <div style={{ marginTop: 6 }}>
            {(bodyweight || []).slice(-4).reverse().map((e, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 15, padding: "3px 0", color: C.muted }}>
                <span>{e.date.slice(5)}</span>
                <span style={{ color: C.text }}>{e.lb} lb{onDel && <DelBtn onDelete={() => onDel.bw(bodyweight.length - 1 - i)} />}</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ color: C.muted, fontSize: 14, marginTop: 6 }}>
          Weigh in same time of day (morning works best). For lean gain, ~0.5 lb/week trend is the sweet spot — the trend line matters, daily bounces don't.
        </div>
      </Card>

      {volByDate.length > 0 && (
        <Card>
          <H>Session volume (lb)</H>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={volByDate}>
              <CartesianGrid stroke={C.border} vertical={false} />
              <XAxis dataKey="date" stroke={C.muted} fontSize={11} />
              <YAxis stroke={C.muted} fontSize={11} width={40} />
              <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
              <Bar dataKey="volume" fill={C.accent} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
      {(dl.length > 1 || bench.length > 1) && (
        <Card>
          <H>Estimated 1RM</H>
          {[["Trap bar deadlift", dl], ["Bench press", bench]].map(
            ([name, data]) =>
              data.length > 1 && (
                <div key={name}>
                  <div className="eyebrow" style={{ margin: "6px 0" }}>{name}</div>
                  <ResponsiveContainer width="100%" height={120}>
                    <LineChart data={data}>
                      <XAxis dataKey="date" stroke={C.muted} fontSize={11} />
                      <YAxis stroke={C.muted} fontSize={11} width={40} domain={["auto", "auto"]} />
                      <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
                      <Line type="monotone" dataKey="e1rm" stroke={C.green} strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )
          )}
        </Card>
      )}
      {painData.length > 1 && (
        <Card>
          <H>Quad pain over time</H>
          <ResponsiveContainer width="100%" height={140}>
            <LineChart data={painData}>
              <CartesianGrid stroke={C.border} vertical={false} />
              <XAxis dataKey="date" stroke={C.muted} fontSize={11} />
              <YAxis domain={[0, 10]} stroke={C.muted} fontSize={11} width={24} />
              <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
              <Line type="monotone" dataKey="pain" stroke={C.red} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ color: C.muted, fontSize: 14 }}>Watch for spikes the day after leg sessions — that's your signal to scale back.</div>
        </Card>
      )}
      {(() => {
        const pm = buildPRMap(sessions);
        const rows = Object.entries(pm).sort((a, b) => b[1] - a[1]).slice(0, 8);
        return rows.length ? (
          <Card>
            <H>Club records</H>
            {rows.map(([name, v], i) => (
              <div key={name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 16 }}>
                <span className="display" style={{ fontSize: 8, color: i === 0 ? C.gold : C.muted, width: 22 }}>{i + 1}</span>
                <span style={{ flex: 1 }}>{name}</span>
                <b style={{ color: i === 0 ? C.gold : C.accent }}>{Math.round(v)} lb</b>
              </div>
            ))}
            <div style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>Estimated 1RM from your best logged set</div>
          </Card>
        ) : null;
      })()}
      <SessionHistory sessions={sessions} onDelete={onDel && onDel.session} />
    </>
  );
}

/* ---------- GK Testing module ---------- */
const TEST_METRICS = [
  { id: "vert", label: "Vertical jump (in)" },
  { id: "broad", label: "Broad jump (in)" },
  { id: "boundL", label: "Lateral bound — left push (in)" },
  { id: "boundR", label: "Lateral bound — right push (in)" },
];

function GKTests({ tests, onAddTest, onDelTest }) {
  const [metric, setMetric] = useState("vert");
  const [value, setValue] = useState("");

  const series = (id) => tests.filter((t) => t.metric === id).map((t) => ({ date: t.date.slice(5), value: t.value }));
  const best = (id) => {
    const s = tests.filter((t) => t.metric === id);
    if (!s.length) return null;
    return id === "reaction" ? Math.min(...s.map((t) => t.value)) : Math.max(...s.map((t) => t.value));
  };

  return (
    <>
      <ReactionTest onResult={(ms) => onAddTest({ date: todayKey(), metric: "reaction", value: ms })} best={best("reaction")} />

      <Card>
        <H>Log a jump test</H>
        <select value={metric} onChange={(e) => setMetric(e.target.value)} style={{ ...inputStyle, marginBottom: 8 }}>
          {TEST_METRICS.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Result (inches)" inputMode="decimal" style={inputStyle} />
          <Btn
            primary
            disabled={!parseFloat(value)}
            onClick={() => {
              onAddTest({ date: todayKey(), metric, value: parseFloat(value) });
              setValue("");
              buzz(40);
            }}
          >
            Save
          </Btn>
        </div>
        <div style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>
          Test fresh (start of a session, never after leg day). Left-vs-right bound gap over ~10% = keep working that side.
        </div>
      </Card>

      {tests.length > 0 && (
        <Card>
          <H>Recent results</H>
          {tests.slice(-8).reverse().map((t, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: `1px solid ${C.border}`, fontSize: 15 }}>
              <span>{t.metric === "reaction" ? "Reaction" : (TEST_METRICS.find((x) => x.id === t.metric) || {}).label || t.metric}</span>
              <span style={{ color: C.muted, display: "flex", alignItems: "center" }}>{t.metric === "reaction" ? `${t.value} ms` : `${t.value}"`} · {t.date.slice(5)}{onDelTest && <DelBtn onDelete={() => onDelTest(tests.length - 1 - i)} />}</span>
            </div>
          ))}
        </Card>
      )}

      {TEST_METRICS.map((m) => {
        const data = series(m.id);
        if (data.length < 2) return null;
        return (
          <Card key={m.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <H>{m.label}</H>
              <span style={{ color: C.gold, fontSize: 14, fontWeight: 700 }}>Best: {best(m.id)}"</span>
            </div>
            <ResponsiveContainer width="100%" height={110}>
              <LineChart data={data}>
                <XAxis dataKey="date" stroke={C.muted} fontSize={11} />
                <YAxis stroke={C.muted} fontSize={11} width={30} domain={["auto", "auto"]} />
                <Tooltip contentStyle={{ background: C.card2, border: `2px solid ${C.border}` }} />
                <Line type="monotone" dataKey="value" stroke={C.accent} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        );
      })}
    </>
  );
}

function ReactionTest({ onResult, best }) {
  const [phase, setPhase] = useState("idle"); // idle | waiting | go | result | false
  const [ms, setMs] = useState(null);
  const goAt = useRef(0);
  const timer = useRef(null);

  const start = () => {
    setPhase("waiting");
    setMs(null);
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
    }, 1500 + Math.random() * 2500);
  };

  const tap = () => {
    if (phase === "waiting") {
      clearTimeout(timer.current);
      setPhase("false");
    } else if (phase === "go") {
      const t = Math.round(performance.now() - goAt.current);
      setMs(t);
      setPhase("result");
      buzz(60);
      onResult(t);
    }
  };

  const bg = phase === "go" ? C.green : phase === "waiting" ? C.card2 : C.card;
  return (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "14px 16px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <H>Reaction test</H>
          {best && <span style={{ color: C.gold, fontSize: 14, fontWeight: 700 }}>Best: {best} ms</span>}
        </div>
      </div>
      <button
        onClick={phase === "idle" || phase === "result" || phase === "false" ? start : tap}
        style={{ width: "100%", border: "none", background: bg, color: C.text, padding: "34px 16px", textAlign: "center", transition: "background 0.1s" }}
      >
        {phase === "idle" && <span style={{ fontSize: 18, fontWeight: 600 }}>Tap to start — then tap the instant it turns green</span>}
        {phase === "waiting" && <span style={{ fontSize: 18, color: C.muted, animation: "kc-pulse 1.2s infinite" }}>Wait for it…</span>}
        {phase === "go" && <span className="display" style={{ fontSize: 16, fontWeight: 400, color: "#03180A" }}>TAP!</span>}
        {phase === "result" && (
          <span>
            <span className="display" style={{ fontSize: 24, fontWeight: 400, color: C.accent }}>{ms} ms</span>
            <div style={{ fontSize: 16, color: C.muted }}>{ms < 250 ? "Elite keeper reflexes" : ms < 320 ? "Solid — saved" : "Beaten at the near post — go again"}</div>
          </span>
        )}
        {phase === "false" && <span style={{ fontSize: 18, color: C.red, fontWeight: 600 }}>False start — dived before the shot. Tap to retry</span>}
      </button>
    </Card>
  );
}

/* ---------- Schedule ---------- */
function Schedule({ week, weekIdx, setWeekIdx, qs, onAssign, onSkip }) {
  const [moveIdx, setMoveIdx] = useState(null);
  const assign = week.days.map((d) => d.day);

  const doMove = (targetDay) => {
    const a = [...assign];
    const otherIdx = a.indexOf(targetDay);
    const oldDay = a[moveIdx];
    a[moveIdx] = targetDay;
    if (otherIdx !== -1 && otherIdx !== moveIdx) a[otherIdx] = oldDay;
    onAssign(a);
    setMoveIdx(null);
    buzz(40);
  };

  return (
    <>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <Btn onClick={() => setWeekIdx(Math.max(0, weekIdx - 1))} disabled={weekIdx === 0}>←</Btn>
          <div className="display" style={{ fontSize: 11, fontWeight: 400, textTransform: "uppercase", lineHeight: 1.6 }}>MD {week.week} · {week.phase}</div>
          <Btn onClick={() => setWeekIdx(weekIdx + 1)}>→</Btn>
        </div>
        {moveIdx !== null && (
          <div style={{ background: C.card2, border: `1px solid ${C.accent}66`, borderRadius: 8, padding: "8px 12px", fontSize: 16, color: C.accent, marginBottom: 8 }}>
            Moving <b>{week.days[moveIdx].type}</b> — tap the day you want it on. Occupied days swap.
            <button onClick={() => setMoveIdx(null)} style={{ background: "none", border: "none", color: C.muted, fontWeight: 600, marginLeft: 8 }}>Cancel</button>
          </div>
        )}
        {DAYS.map((d) => {
          const slotIdx = assign.indexOf(d);
          const plan = slotIdx !== -1 ? week.days[slotIdx] : null;
          const isSoccer = d === "Wed" || d === "Sun";
          const row = (
            <div key={d} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: `1px solid ${C.border}` }}>
              <span style={{ fontWeight: d === dayName() ? 700 : 400, color: d === dayName() ? C.accent : C.text, width: 44 }}>{d}</span>
              <span style={{ color: plan ? C.text : C.muted, fontSize: 16, flex: 1 }}>{plan ? plan.type : isSoccer ? "Soccer (FC Europa / rest)" : "Rest"}</span>
              {plan && plan.key === "lowerSafe" && qs.level !== "green" && <span style={{ color: C.yellow, fontSize: 13, marginRight: 8 }}>modified</span>}
              {moveIdx === null && plan && (
                <span style={{ display: "flex", gap: 6 }}>
                  <button className="kc-chip" onClick={() => setMoveIdx(slotIdx)} style={{ background: C.card2, border: `2px solid ${C.border}`, color: C.accent, fontSize: 14, fontWeight: 700, padding: "4px 10px" }}>
                    Move
                  </button>
                  <button className="kc-chip" onClick={() => onSkip(slotIdx)} style={{ background: C.card2, border: `2px solid ${C.border}`, color: C.gold, fontSize: 14, fontWeight: 700, padding: "4px 10px" }}>
                    Skip
                  </button>
                </span>
              )}
            </div>
          );
          if (moveIdx !== null)
            return (
              <button key={d} onClick={() => doMove(d)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: 0, color: "inherit" }}>
                {row}
              </button>
            );
          return row;
        })}
        <div style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>Match landed on a leg day? Move Lower earlier in the week.</div>
      </Card>
      <Card>
        <H>Standing rules</H>
        <div style={{ color: C.muted, fontSize: 16, lineHeight: 1.7 }}>
          · No heavy leg work the day before a match — swap Lower earlier in the week if needed.<br />
          · 95°F+ heat: train before 9 AM or after 7 PM, cap at 60 min, water every rest period.<br />
          · Quad yellow → substitutions on; red → skip loaded quad work entirely.<br />
          · Week 4 is a deload: lighter on purpose. That's when growth consolidates.
        </div>
      </Card>
    </>
  );
}
