import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend,
} from "recharts";

// ─── Config ──────────────────────────────────────────────────────────────────

const HABITS = [
  { key: "hydration",  label: "Hydration",       icon: "💧", unit: "glasses", type: "numeric",  defaultTarget: 8,  color: "#3B82F6" },
  { key: "sleep",      label: "Sleep",            icon: "🌙", unit: "hours",   type: "numeric",  defaultTarget: 8,  color: "#8B5CF6" },
  { key: "activity",   label: "Activity",         icon: "🏃", unit: "minutes", type: "numeric",  defaultTarget: 30, color: "#10B981" },
  { key: "meals",      label: "Healthy Meals",    icon: "🥗", unit: "meals",   type: "numeric",  defaultTarget: 3,  color: "#F59E0B" },
  { key: "screenBreak",label: "Screen Break",     icon: "👁️", unit: "",        type: "boolean",  defaultTarget: 1,  color: "#EC4899" },
  { key: "stress",     label: "Stress Relief",    icon: "🧘", unit: "",        type: "boolean",  defaultTarget: 1,  color: "#F97316" },
];

const TIPS = {
  hydration:   "💧 Place a water bottle on your desk. Drink one glass before each meal and one when you wake up.",
  sleep:       "🌙 Set a consistent bedtime alarm. Avoid screens 30 min before bed and keep your room cool and dark.",
  activity:    "🏃 Start with 10-minute walks after meals. Even light stretching counts — just move your body daily.",
  meals:       "🥗 Batch-prep one healthy ingredient weekly. Having healthy options ready removes decision fatigue.",
  screenBreak: "👁️ Try the 20-20-20 rule: every 20 min, look 20 feet away for 20 seconds. Set a phone alarm.",
  stress:      "🧘 Try box breathing — inhale 4 counts, hold 4, exhale 4, hold 4. Five minutes daily reduces cortisol.",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const todayStr = () => new Date().toISOString().split("T")[0];

/** Wellness score 0-100 */
function calcScore(habits, targets) {
  const weight = 100 / HABITS.length;
  return Math.round(
    HABITS.reduce((sum, { key, type }) => {
      if (type === "boolean") return sum + (habits[key] ? weight : 0);
      const ratio = Math.min(1, (habits[key] || 0) / (targets[key] || 1));
      return sum + ratio * weight;
    }, 0)
  );
}

/** Generate 13-day demo history so charts and streaks look great on first load */
function generateDemoHistory(targets) {
  const history = {};
  const today = new Date();
  for (let i = 13; i >= 1; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const habits = {
      hydration:   Math.floor(Math.random() * 4) + 4,
      sleep:       Math.round((Math.random() * 3 + 5.5) * 10) / 10,
      activity:    Math.floor(Math.random() * 40) + 10,
      meals:       Math.floor(Math.random() * 2) + 1,
      screenBreak: Math.random() > 0.4,
      stress:      Math.random() > 0.5,
    };
    history[dateStr] = { habits, targets, score: calcScore(habits, targets) };
  }
  return history;
}

const DEFAULT_TARGETS = { hydration: 8, sleep: 8, activity: 30, meals: 3, screenBreak: 1, stress: 1 };
const DEFAULT_HABITS  = { hydration: 0, sleep: 0, activity: 0, meals: 0, screenBreak: false, stress: false };

const LS_KEY = "wellnesstracker_v2";

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveState(state) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch {}
}

// ─── Score Ring ───────────────────────────────────────────────────────────────

function ScoreRing({ score, color }) {
  const R = 52, circ = 2 * Math.PI * R;
  const label = score >= 75 ? "Great Day! 🎉" : score >= 40 ? "Keep Going 💪" : "Let's Start 🌱";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <svg width={130} height={130} viewBox="0 0 130 130">
        <circle cx={65} cy={65} r={R} fill="none" stroke="#E5E7EB" strokeWidth={10} />
        <circle cx={65} cy={65} r={R} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={circ} strokeDashoffset={circ * (1 - score / 100)}
          strokeLinecap="round" transform="rotate(-90 65 65)"
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)" }} />
        <text x={65} y={59} textAnchor="middle" fontSize={28} fontWeight={700} fill="#111827" fontFamily="DM Serif Display,serif">{score}</text>
        <text x={65} y={77} textAnchor="middle" fontSize={11} fill="#9CA3AF" fontFamily="DM Sans,sans-serif">/ 100</text>
      </svg>
      <div>
        <div style={{ fontFamily: "'DM Serif Display',serif", fontSize: 20, color: "#111827" }}>{label}</div>
        <div style={{ fontSize: 13, color: "#9CA3AF", marginTop: 2 }}>Wellness Score</div>
        <div style={{ marginTop: 12 }}>
          {HABITS.map(({ key, type, color: c }) => {
            const val = type === "boolean" ? (DEFAULT_HABITS[key] ? 1 : 0) : 0;
            return (
              <div key={key} style={{ width: 72, height: 5, background: "#F3F4F6", borderRadius: 3, overflow: "hidden", marginBottom: 4 }}>
                <div style={{ width: `${val * 100}%`, height: "100%", background: c, borderRadius: 3 }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab]   = useState("today");
  const [targets, setTargets]       = useState(DEFAULT_TARGETS);
  const [todayHabits, setToday]     = useState(DEFAULT_HABITS);
  const [history, setHistory]       = useState({});
  const [initialized, setInit]      = useState(false);

  // Load from localStorage
  useEffect(() => {
    const saved = loadState();
    if (saved) {
      const t = saved.targets || DEFAULT_TARGETS;
      setTargets(t);
      setHistory(saved.history || generateDemoHistory(t));
      if (saved.lastDate === todayStr() && saved.todayHabits) setToday(saved.todayHabits);
    } else {
      setHistory(generateDemoHistory(DEFAULT_TARGETS));
    }
    setInit(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (!initialized) return;
    saveState({ targets, history, todayHabits, lastDate: todayStr() });
  }, [targets, history, todayHabits, initialized]);

  const todayScore = calcScore(todayHabits, targets);
  const scoreColor = todayScore >= 75 ? "#22C55E" : todayScore >= 40 ? "#F59E0B" : "#EF4444";

  // Persist today in history
  const persistToday = useCallback(() => {
    setHistory(prev => ({ ...prev, [todayStr()]: { habits: todayHabits, targets, score: todayScore } }));
  }, [todayHabits, targets, todayScore]);

  useEffect(() => { if (initialized) persistToday(); }, [todayHabits, initialized]);

  const updateHabit = (key, val) => setToday(prev => ({ ...prev, [key]: val }));

  // Last 7 days
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split("T")[0];
  });

  // Weakest habit this week → tip
  const weeklyAvg = {};
  HABITS.forEach(({ key, type }) => {
    const vals = last7.map(d => {
      const h = d === todayStr() ? todayHabits : history[d]?.habits;
      const t = d === todayStr() ? targets : history[d]?.targets || targets;
      if (!h) return 0;
      return type === "boolean" ? (h[key] ? 1 : 0) : Math.min(1, (h[key] || 0) / (t[key] || 1));
    });
    weeklyAvg[key] = vals.reduce((a, b) => a + b, 0) / 7;
  });
  const weakestKey = Object.entries(weeklyAvg).sort((a, b) => a[1] - b[1])[0]?.[0] || "sleep";

  // Chart data
  const chartData = last7.map(d => {
    const dayName = new Date(d).toLocaleDateString("en", { weekday: "short" });
    const entry   = d === todayStr() ? { habits: todayHabits, score: todayScore } : history[d];
    const h = entry?.habits || {};
    const t = d === todayStr() ? targets : history[d]?.targets || targets;
    const pct = (key, tgt) => Math.round(Math.min(100, ((h[key] || 0) / (tgt || 1)) * 100));
    return {
      day: dayName,
      score:       entry?.score || 0,
      hydration:   pct("hydration",   t.hydration),
      sleep:       pct("sleep",       t.sleep),
      activity:    pct("activity",    t.activity),
      meals:       pct("meals",       t.meals),
      screenBreak: h.screenBreak ? 100 : 0,
      stress:      h.stress ? 100 : 0,
    };
  });

  const streakColor = (d) => {
    const e = d === todayStr() ? { score: todayScore } : history[d];
    if (!e) return "#E5E7EB";
    return e.score >= 75 ? "#22C55E" : e.score >= 40 ? "#F59E0B" : "#EF4444";
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={S.root} className="app-root">
      <style>{CSS}</style>

      {/* ── Header ── */}
      <div style={S.header}>
        <div style={S.headerTitle}>WellnessTracker</div>
        <div style={S.headerDate}>
          {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        </div>
      </div>

      {/* ══════════ TODAY ════════════════════════════════════════════════════ */}
      {activeTab === "today" && (
        <div className="tab">
          {/* Score card */}
          <div style={S.card}>
            <ScoreRing score={todayScore} color={scoreColor} />
            <div style={{ marginTop: 16 }}>
              {HABITS.map(({ key, type, color: c }) => {
                const ratio = type === "boolean"
                  ? (todayHabits[key] ? 1 : 0)
                  : Math.min(1, (todayHabits[key] || 0) / (targets[key] || 1));
                return (
                  <div key={key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ width: "100%", height: 6, background: "#F3F4F6", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ width: `${ratio * 100}%`, height: "100%", background: c, borderRadius: 3, transition: "width .5s ease" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={S.sectionTitle}>Today's Habits</div>

          <div className="habit-grid">
            {HABITS.map(({ key, label, icon, unit, type, color: c }) => {
              const target = targets[key];
              const value  = todayHabits[key];
              const ratio  = type === "boolean" ? (value ? 1 : 0) : Math.min(1, (value || 0) / target);

              return (
                <div key={key} className="card habit-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ ...S.iconBox, background: `${c}18` }}>{icon}</div>
                      <div>
                        <div style={S.habitLabel}>{label}</div>
                        <div style={S.habitSub}>
                          {type === "boolean"
                            ? (value ? "✅ Completed" : "Not yet today")
                            : `${value || 0} / ${target} ${unit}`}
                        </div>
                      </div>
                    </div>

                    {type === "boolean" ? (
                      <button
                        onClick={() => updateHabit(key, !value)}
                        style={{ ...S.toggleBtn, background: value ? c : "#F3F4F6", color: value ? "white" : "#6B7280" }}
                      >
                        {value ? "Done!" : "Mark Done"}
                      </button>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <button className="btn-circle" onClick={() => updateHabit(key, Math.max(0, (value || 0) - 1))} style={{ background: "#F3F4F6", color: "#374151" }}>−</button>
                        <span style={{ fontWeight: 700, fontSize: 20, color: "#111827", minWidth: 28, textAlign: "center" }}>{value || 0}</span>
                        <button className="btn-circle" onClick={() => updateHabit(key, (value || 0) + 1)} style={{ background: c, color: "white" }}>+</button>
                      </div>
                    )}
                  </div>

                  <div style={{ marginTop: 12, height: 6, background: "#F3F4F6", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ width: `${ratio * 100}%`, height: "100%", background: c, borderRadius: 3, transition: "width .4s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Weekly tip */}
          <div style={S.sectionTitle}>This Week's Focus</div>
          <div style={S.tipCard}>
            <div style={S.tipLabel}>💡 Improvement Tip</div>
            <div style={S.tipText}>{TIPS[weakestKey]}</div>
            <div style={S.tipBadge}>
              Weakest: {HABITS.find(h => h.key === weakestKey)?.label} — avg {Math.round(weeklyAvg[weakestKey] * 100)}%
            </div>
          </div>
        </div>
      )}

      {/* ══════════ STREAK ═══════════════════════════════════════════════════ */}
      {activeTab === "streak" && (
        <div className="tab">
          <div style={S.sectionTitle}>7-Day Streak Calendar</div>

          <div style={{ display: "flex", gap: 6, padding: "0 16px 12px", flexWrap: "wrap" }}>
            {[["#22C55E", "≥75%"], ["#F59E0B", "40-74%"], ["#EF4444", "<40%"], ["#E5E7EB", "No data"]].map(([c, l]) => (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#6B7280" }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: c }} />{l}
              </div>
            ))}
          </div>

          {/* Streak row */}
          <div style={{ display: "flex", gap: 6, padding: "0 16px 20px" }}>
            {last7.map(d => {
              const entry  = d === todayStr() ? { score: todayScore } : history[d];
              const dayLbl = new Date(d).toLocaleDateString("en", { weekday: "short" });
              const dateLbl= new Date(d).getDate();
              const color  = streakColor(d);
              const isToday= d === todayStr();
              return (
                <div key={d} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div style={{ fontSize: 10, color: "#9CA3AF", fontWeight: 600 }}>{dayLbl}</div>
                  <div style={{
                    width: "100%", aspectRatio: "1", borderRadius: 12,
                    background: color, display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    border: `3px solid ${isToday ? "#065F46" : "transparent"}`,
                  }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: color === "#E5E7EB" ? "#9CA3AF" : "white" }}>{dateLbl}</div>
                    {entry && <div style={{ fontSize: 10, color: color === "#E5E7EB" ? "#9CA3AF" : "rgba(255,255,255,.85)", fontWeight: 600 }}>{entry.score}</div>}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={S.sectionTitle}>Day-by-Day Breakdown</div>
          <div className="day-grid">
            {last7.slice().reverse().map(d => {
              const entry = d === todayStr() ? { habits: todayHabits, score: todayScore } : history[d];
              const t     = d === todayStr() ? targets : history[d]?.targets || targets;
              if (!entry) return <div key={d} style={{ ...S.card, margin: 0, fontSize: 13, color: "#9CA3AF" }}>No data for {d}</div>;
              const dayLbl = new Date(d).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short" });
              const isToday= d === todayStr();
              return (
                <div key={d} className="card" style={{ margin: 0, border: isToday ? "2px solid #065F46" : "2px solid transparent" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{isToday ? "Today" : dayLbl}</div>
                    <div style={{ fontWeight: 700, color: entry.score >= 75 ? "#22C55E" : entry.score >= 40 ? "#F59E0B" : "#EF4444" }}>{entry.score}/100</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {HABITS.map(({ key, icon, type }) => {
                      const h    = entry.habits || {};
                      const done = type === "boolean" ? h[key] : (h[key] || 0) >= (t[key] || 1);
                      return <div key={key} style={{ fontSize: 20, opacity: done ? 1 : 0.2 }}>{icon}</div>;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════ TRENDS ═══════════════════════════════════════════════════ */}
      {activeTab === "trends" && (
        <div className="tab">
          <div style={S.sectionTitle}>Weekly Trends</div>

          {/* Overall score */}
          <div className="card" style={{ margin: "0 16px 16px" }}>
            <div style={S.chartTitle}>Wellness Score (7 Days)</div>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,.1)" }} />
                <Line type="monotone" dataKey="score" stroke="#065F46" strokeWidth={2.5} dot={{ fill: "#065F46", r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Stacked per-habit bar */}
          <div className="card" style={{ margin: "0 16px 16px" }}>
            <div style={S.chartTitle}>All Habits (% of target)</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barSize={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F9FAFB" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} width={25} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "none" }} formatter={v => [`${v}%`]} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {HABITS.map(({ key, label, color: c }) => (
                  <Bar key={key} dataKey={key} name={label} fill={c} radius={[3, 3, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Individual line charts */}
          <div className="trend-grid">
            {HABITS.map(({ key, label, icon, color: c }) => (
              <div key={key} className="card" style={{ margin: 0 }}>
                <div style={S.chartTitle}>{icon} {label}</div>
                <ResponsiveContainer width="100%" height={100}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F9FAFB" />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} width={25} />
                    <Tooltip formatter={v => [`${v}%`]} contentStyle={{ borderRadius: 10, border: "none" }} />
                    <Line type="monotone" dataKey={key} stroke={c} strokeWidth={2} dot={{ fill: c, r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
                <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 4 }}>
                  Weekly avg: <strong style={{ color: c }}>{Math.round(chartData.reduce((a, b) => a + (b[key] || 0), 0) / 7)}%</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════ SETTINGS ═════════════════════════════════════════════════ */}
      {activeTab === "settings" && (
        <div className="tab">
          <div style={S.sectionTitle}>Daily Targets</div>
          <div style={{ padding: "0 16px 16px", fontSize: 13, color: "#6B7280" }}>Personalise your goals to match your lifestyle.</div>

          <div className="settings-grid">
            {HABITS.filter(h => h.type === "numeric").map(({ key, label, icon, unit, color: c }) => (
              <div key={key} className="setting-row">
                <div style={{ ...S.iconBox, background: `${c}18` }}>{icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{label}</div>
                  <div style={{ fontSize: 12, color: "#9CA3AF" }}>{unit} / day</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button className="btn-circle" onClick={() => setTargets(t => ({ ...t, [key]: Math.max(1, t[key] - 1) }))} style={{ background: "#F3F4F6", color: "#374151" }}>−</button>
                  <span style={{ fontWeight: 700, fontSize: 20, color: "#065F46", minWidth: 28, textAlign: "center" }}>{targets[key]}</span>
                  <button className="btn-circle" onClick={() => setTargets(t => ({ ...t, [key]: t[key] + 1 }))} style={{ background: c, color: "white" }}>+</button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ ...S.sectionTitle, marginTop: 8 }}>Scoring Logic</div>
          <div className="card" style={{ margin: "0 16px 16px" }}>
            <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.8 }}>
              Each habit contributes <strong>16.7 pts</strong> max (6 habits × 16.7 = 100).<br />
              <strong>Numeric:</strong> (actual ÷ target) × 16.7 — capped at 16.7<br />
              <strong>Boolean:</strong> 16.7 if done, 0 if not<br /><br />
              <span style={{ color: "#22C55E", fontWeight: 700 }}>≥ 75</span> — Great Day &nbsp;
              <span style={{ color: "#F59E0B", fontWeight: 700 }}>40–74</span> — Keep Going &nbsp;
              <span style={{ color: "#EF4444", fontWeight: 700 }}>&lt; 40</span> — Needs Work
            </div>
          </div>

          <div style={{ ...S.sectionTitle, marginTop: 4 }}>About</div>
          <div className="card" style={{ margin: "0 16px 16px", fontSize: 13, color: "#374151", lineHeight: 1.8 }}>
            Built for HC-E01 · Group of Institutions Hackathon<br />
            Stack: React · Recharts · LocalStorage<br />
            Data persists locally — no account needed.
          </div>
        </div>
      )}

      {/* ── Bottom Nav ── */}
      <nav style={S.nav} className="bottom-nav">
        {[
          { id: "today",    icon: "🏠", label: "Today"    },
          { id: "streak",   icon: "📅", label: "Streak"   },
          { id: "trends",   icon: "📈", label: "Trends"   },
          { id: "settings", icon: "⚙️", label: "Settings" },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="nav-tab"
            style={{ ...S.navTab, color: activeTab === tab.id ? "#065F46" : "#9CA3AF" }}
          >
            <span style={{ fontSize: 22 }}>{tab.icon}</span>
            <span style={{ fontSize: 10, fontWeight: 600 }}>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
  root:        { fontFamily: "'DM Sans', sans-serif", background: "#F0F7F4", minHeight: "100vh", width: "100%", maxWidth: "none", margin: 0, position: "relative" },
  header:      { background: "linear-gradient(135deg,#065F46 0%,#047857 100%)", padding: "52px 20px 28px", color: "white" },
  headerTitle: { fontFamily: "'DM Serif Display',serif", fontSize: 26, letterSpacing: "-0.5px" },
  headerDate:  { fontSize: 13, opacity: 0.75, marginTop: 3 },
  sectionTitle:{ fontFamily: "'DM Serif Display',serif", fontSize: 18, color: "#111827", padding: "20px 16px 8px" },
  card:        { background: "white", borderRadius: 20, padding: 20, boxShadow: "0 2px 12px rgba(0,0,0,.06)" },
  iconBox:     { width: 44, height: 44, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 },
  habitLabel:  { fontWeight: 600, fontSize: 15, color: "#111827" },
  habitSub:    { fontSize: 12, color: "#9CA3AF", marginTop: 1 },
  toggleBtn:   { padding: "8px 16px", borderRadius: 20, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "'DM Sans',sans-serif", transition: "all .2s" },
  tipCard:     { background: "linear-gradient(135deg,#065F46,#047857)", borderRadius: 20, padding: 20, margin: "0 16px 16px", color: "white" },
  tipLabel:    { fontSize: 11, opacity: 0.7, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  tipText:     { fontSize: 14, lineHeight: 1.7 },
  tipBadge:    { marginTop: 12, background: "rgba(255,255,255,.15)", borderRadius: 10, padding: "6px 12px", fontSize: 12, fontWeight: 600 },
  chartTitle:  { fontWeight: 600, fontSize: 14, color: "#111827", marginBottom: 14 },
  nav:         { position: "fixed", bottom: 0, left: 0, transform: "none", width: "100%", maxWidth: "none", background: "white", borderTop: "1px solid #F3F4F6", display: "flex", boxShadow: "0 -4px 20px rgba(0,0,0,.06)", zIndex: 100 },
  navTab:      { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "10px 0", border: "none", background: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", transition: "color .2s" },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ::-webkit-scrollbar { display: none; }
  .tab { padding-bottom: 90px; }
  .card { background: white; border-radius: 20px; padding: 20px; box-shadow: 0 2px 12px rgba(0,0,0,.06); }
  .habit-grid,
  .day-grid,
  .trend-grid,
  .settings-grid { display: grid; grid-template-columns: 1fr; gap: 12px; padding: 0 16px 12px; }
  .habit-card { margin: 0; }
  .setting-row { background: white; border-radius: 16px; padding: 14px 16px; margin: 0; box-shadow: 0 2px 8px rgba(0,0,0,.05); display: flex; align-items: center; gap: 12px; }
  .btn-circle { width: 36px; height: 36px; border-radius: 50%; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; font-family: 'DM Sans',sans-serif; transition: transform .15s, opacity .15s; }
  .btn-circle:active { transform: scale(.9); }

  @media (min-width: 900px) {
    body { background: #F0F7F4; }
    .app-root { margin: 0; border-radius: 0; overflow: visible; box-shadow: none; }
    .tab { padding-bottom: 24px; }
    .habit-grid,
    .settings-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .day-grid,
    .trend-grid { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
    .bottom-nav { position: sticky !important; transform: none !important; left: 0 !important; max-width: none !important; border-top: 1px solid #E5E7EB; }
    .nav-tab { padding: 12px 0 !important; }
  }

  @media (min-width: 1280px) {
    .habit-grid,
    .settings-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .day-grid,
    .trend-grid { grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); }
  }
`;
