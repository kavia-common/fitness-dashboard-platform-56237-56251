import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

/**
 * Small helper for stable IDs (keys) for UI-only items.
 * Not cryptographically secure; only used client-side for mock data.
 */
function createId(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

function formatISODate(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function startOfWeekMonday(d) {
  const date = new Date(d);
  const day = date.getDay(); // 0 Sun ... 6 Sat
  const diff = (day === 0 ? -6 : 1) - day; // move to Monday
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(d, days) {
  const date = new Date(d);
  date.setDate(date.getDate() + days);
  return date;
}

// PUBLIC_INTERFACE
function App() {
  /**
   * Environment variables:
   * - REACT_APP_API_BASE / REACT_APP_BACKEND_URL can be used if backend is available.
   * This UI currently uses safe mock data/fallbacks because the backend endpoints are not specified.
   */
  const apiBase = (process.env.REACT_APP_API_BASE || process.env.REACT_APP_BACKEND_URL || "").trim();

  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState(false);
  const [activeTopTab, setActiveTopTab] = useState("Dashboard"); // Dashboard | Plans | Log
  const [activeView, setActiveView] = useState("Plans"); // Plans | Log (main content)
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showNutritionNotes, setShowNutritionNotes] = useState(false);

  const [profile, setProfile] = useState({
    name: "Alex Morgan",
    goal: "Build strength + improve cardio",
    weeklyTarget: 4,
    focus: "Full-body + Running",
  });

  const today = useMemo(() => new Date(), []);
  const weekStart = useMemo(() => startOfWeekMonday(today), [today]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => addDays(weekStart, idx));
  }, [weekStart]);

  const [workoutPlans, setWorkoutPlans] = useState(() => {
    // Mock weekly plan
    return [
      { id: createId("plan"), dayIndex: 0, title: "Upper Body Strength", durationMin: 45, intensity: "Moderate" },
      { id: createId("plan"), dayIndex: 1, title: "Zone 2 Run", durationMin: 30, intensity: "Easy" },
      { id: createId("plan"), dayIndex: 2, title: "Lower Body Strength", durationMin: 50, intensity: "Hard" },
      { id: createId("plan"), dayIndex: 3, title: "Mobility + Core", durationMin: 25, intensity: "Easy" },
      { id: createId("plan"), dayIndex: 4, title: "Intervals (Run)", durationMin: 35, intensity: "Hard" },
      { id: createId("plan"), dayIndex: 5, title: "Full Body Circuit", durationMin: 40, intensity: "Moderate" },
      { id: createId("plan"), dayIndex: 6, title: "Active Recovery Walk", durationMin: 30, intensity: "Easy" },
    ];
  });

  const [workoutLogs, setWorkoutLogs] = useState(() => {
    // Mock recent logs
    const t = new Date();
    return [
      {
        id: createId("log"),
        date: formatISODate(addDays(t, -1)),
        type: "Strength",
        title: "Lower Body Strength",
        durationMin: 48,
        rpe: 8,
        notes: "Felt strong on squats. Add 2.5kg next week.",
      },
      {
        id: createId("log"),
        date: formatISODate(addDays(t, -3)),
        type: "Run",
        title: "Zone 2 Run",
        durationMin: 32,
        rpe: 5,
        notes: "Kept HR stable. Great aerobic work.",
      },
    ];
  });

  const [newLog, setNewLog] = useState({
    date: formatISODate(new Date()),
    type: "Strength",
    title: "",
    durationMin: 30,
    rpe: 6,
    notes: "",
  });

  const completedThisWeek = useMemo(() => {
    // Count logs that are within this week (Mon..Sun)
    const start = formatISODate(weekStart);
    const end = formatISODate(addDays(weekStart, 6));
    return workoutLogs.filter((l) => l.date >= start && l.date <= end).length;
  }, [workoutLogs, weekStart]);

  const progressPct = useMemo(() => {
    const target = Math.max(1, Number(profile.weeklyTarget) || 1);
    return Math.min(100, Math.round((completedThisWeek / target) * 100));
  }, [completedThisWeek, profile.weeklyTarget]);

  // Show onboarding once per browser (localStorage gate)
  useEffect(() => {
    const key = "fitness.onboardingSeen.v1";
    const seen = window.localStorage.getItem(key);
    if (!seen) {
      setShowOnboarding(true);
      window.localStorage.setItem(key, "1");
    }
  }, []);

  useEffect(() => {
    // Close mobile sidebar if switching to desktop (best-effort)
    const onResize = () => {
      if (window.innerWidth >= 980) setIsSidebarOpenMobile(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function openNutritionNotes() {
    setShowNutritionNotes(true);
  }

  function submitNewLog(e) {
    e.preventDefault();

    const cleanedTitle = newLog.title.trim();
    if (!cleanedTitle) return;

    const duration = Number(newLog.durationMin);
    const rpe = Number(newLog.rpe);

    const entry = {
      id: createId("log"),
      date: newLog.date,
      type: newLog.type,
      title: cleanedTitle,
      durationMin: Number.isFinite(duration) ? Math.max(5, duration) : 30,
      rpe: Number.isFinite(rpe) ? Math.min(10, Math.max(1, rpe)) : 6,
      notes: newLog.notes.trim(),
    };

    setWorkoutLogs((prev) => [entry, ...prev]);
    setNewLog((prev) => ({ ...prev, title: "", notes: "" }));
    setActiveView("Log");
    setActiveTopTab("Log");
  }

  function markPlanAsDone(plan) {
    const date = weekDays[plan.dayIndex] ? formatISODate(weekDays[plan.dayIndex]) : formatISODate(new Date());
    const entry = {
      id: createId("log"),
      date,
      type: plan.title.toLowerCase().includes("run") ? "Run" : "Workout",
      title: plan.title,
      durationMin: plan.durationMin,
      rpe: plan.intensity === "Hard" ? 8 : plan.intensity === "Moderate" ? 6 : 4,
      notes: "Logged from plan.",
    };
    setWorkoutLogs((prev) => [entry, ...prev]);
  }

  const intensityBadgeClass = (intensity) => {
    if (intensity === "Hard") return "badge badge-hard";
    if (intensity === "Moderate") return "badge badge-moderate";
    return "badge badge-easy";
  };

  const sidebar = (
    <aside className="sidebar" aria-label="User profile sidebar">
      <div className="sidebar__brand">
        <div className="brandMark" aria-hidden="true">
          FT
        </div>
        <div className="brandText">
          <div className="brandText__name">Fitness Tracker</div>
          <div className="brandText__sub">Personalized dashboard</div>
        </div>
      </div>

      <div className="card profileCard">
        <div className="profileCard__row">
          <div className="avatar" aria-hidden="true">
            {profile.name
              .split(" ")
              .slice(0, 2)
              .map((x) => x[0]?.toUpperCase())
              .join("")}
          </div>
          <div className="profileMeta">
            <div className="profileMeta__name">{profile.name}</div>
            <div className="profileMeta__goal">{profile.goal}</div>
          </div>
        </div>

        <div className="profileStats">
          <div className="profileStat">
            <div className="profileStat__label">Weekly target</div>
            <div className="profileStat__value">{profile.weeklyTarget} workouts</div>
          </div>
          <div className="profileStat">
            <div className="profileStat__label">Focus</div>
            <div className="profileStat__value">{profile.focus}</div>
          </div>
        </div>

        <div className="progress">
          <div className="progress__top">
            <span className="muted">This week</span>
            <span className="muted">
              {completedThisWeek}/{profile.weeklyTarget}
            </span>
          </div>
          <div className="progress__bar" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="progress__fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="profileActions">
          <button className="btn btn--primary" type="button" onClick={() => setShowOnboarding(true)}>
            Update profile
          </button>
          <button className="btn btn--ghost" type="button" onClick={openNutritionNotes}>
            Nutrition notes
          </button>
        </div>
      </div>

      <nav className="nav" aria-label="Primary navigation">
        <button
          className={`navItem ${activeView === "Plans" ? "navItem--active" : ""}`}
          type="button"
          onClick={() => {
            setActiveView("Plans");
            setActiveTopTab("Plans");
            setIsSidebarOpenMobile(false);
          }}
        >
          <span className="navItem__icon" aria-hidden="true">
            ▦
          </span>
          Workout plans
        </button>
        <button
          className={`navItem ${activeView === "Log" ? "navItem--active" : ""}`}
          type="button"
          onClick={() => {
            setActiveView("Log");
            setActiveTopTab("Log");
            setIsSidebarOpenMobile(false);
          }}
        >
          <span className="navItem__icon" aria-hidden="true">
            ✓
          </span>
          Logging
        </button>
      </nav>

      <div className="sidebar__footer">
        <div className="tinyHint">
          {apiBase ? (
            <>
              Connected base: <span className="mono">{apiBase}</span>
            </>
          ) : (
            <>Backend not configured (using mock data)</>
          )}
        </div>
      </div>
    </aside>
  );

  return (
    <div className="appShell">
      <div className="bgGradient" aria-hidden="true" />
      <header className="topbar" aria-label="Top navigation bar">
        <div className="topbar__left">
          <button
            className="iconBtn topbar__menuBtn"
            type="button"
            aria-label="Open sidebar"
            onClick={() => setIsSidebarOpenMobile(true)}
          >
            ☰
          </button>
          <div className="topbar__titleGroup">
            <div className="topbar__title">Your Fitness Dashboard</div>
            <div className="topbar__subtitle">Plan, track, and adjust each week</div>
          </div>
        </div>

        <div className="topbar__right">
          <div className="tabs" role="tablist" aria-label="Top tabs">
            {["Dashboard", "Plans", "Log"].map((tab) => (
              <button
                key={tab}
                role="tab"
                className={`tab ${activeTopTab === tab ? "tab--active" : ""}`}
                aria-selected={activeTopTab === tab}
                type="button"
                onClick={() => {
                  setActiveTopTab(tab);
                  if (tab === "Plans") setActiveView("Plans");
                  if (tab === "Log") setActiveView("Log");
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <button className="btn btn--accent" type="button" onClick={() => setShowNutritionNotes(true)}>
            Add nutrition note
          </button>
        </div>
      </header>

      <div className="layout">
        {/* Desktop sidebar */}
        <div className="layout__sidebar">{sidebar}</div>

        {/* Mobile sidebar overlay */}
        <div className={`mobileSidebar ${isSidebarOpenMobile ? "mobileSidebar--open" : ""}`} aria-hidden={!isSidebarOpenMobile}>
          <div
            className="mobileSidebar__backdrop"
            onClick={() => setIsSidebarOpenMobile(false)}
            role="button"
            tabIndex={0}
            aria-label="Close sidebar"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setIsSidebarOpenMobile(false);
            }}
          />
          <div className="mobileSidebar__panel" role="dialog" aria-modal="true" aria-label="Sidebar">
            <div className="mobileSidebar__panelTop">
              <div className="mobileSidebar__panelTitle">Menu</div>
              <button className="iconBtn" type="button" aria-label="Close sidebar" onClick={() => setIsSidebarOpenMobile(false)}>
                ✕
              </button>
            </div>
            {sidebar}
          </div>
        </div>

        <main className="main" aria-label="Main content">
          <section className="hero">
            <div className="hero__text">
              <div className="hero__kicker">Weekly snapshot</div>
              <div className="hero__headline">
                {progressPct}% of your goal completed
                <span className="hero__accent">.</span>
              </div>
              <div className="hero__desc">
                Keep momentum with a balanced mix of strength, cardio, and recovery. Log your sessions to get more accurate insights.
              </div>
            </div>

            <div className="hero__cards">
              <div className="miniCard">
                <div className="miniCard__label">Completed</div>
                <div className="miniCard__value">{completedThisWeek}</div>
                <div className="miniCard__hint">Workouts logged this week</div>
              </div>
              <div className="miniCard miniCard--accent">
                <div className="miniCard__label">Next up</div>
                <div className="miniCard__value">
                  {
                    workoutPlans.find((p) => p.dayIndex === Math.min(6, Math.max(0, new Date().getDay() === 0 ? 6 : new Date().getDay() - 1)))
                      ?.title
                  }
                </div>
                <div className="miniCard__hint">Based on your weekly plan</div>
              </div>
            </div>
          </section>

          <section className="grid">
            <div className="panel panel--wide">
              <div className="panel__head">
                <div>
                  <div className="panel__title">{activeView === "Plans" ? "Workout plans" : "Workout logging"}</div>
                  <div className="panel__subtitle">
                    {activeView === "Plans" ? "Your plan for the week (tap Done to log quickly)." : "Add sessions and keep notes for adjustments."}
                  </div>
                </div>

                <div className="panel__actions">
                  <button
                    className={`chip ${activeView === "Plans" ? "chip--active" : ""}`}
                    type="button"
                    onClick={() => setActiveView("Plans")}
                  >
                    Plans
                  </button>
                  <button
                    className={`chip ${activeView === "Log" ? "chip--active" : ""}`}
                    type="button"
                    onClick={() => setActiveView("Log")}
                  >
                    Log
                  </button>
                </div>
              </div>

              {activeView === "Plans" ? (
                <div className="planList" role="list" aria-label="Weekly workout plans">
                  {workoutPlans.map((p) => {
                    const date = weekDays[p.dayIndex];
                    const dayLabel = date.toLocaleDateString(undefined, { weekday: "short" });
                    const dateLabel = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
                    return (
                      <div className="planRow" key={p.id} role="listitem">
                        <div className="planRow__date">
                          <div className="planRow__day">{dayLabel}</div>
                          <div className="planRow__num">{dateLabel}</div>
                        </div>
                        <div className="planRow__main">
                          <div className="planRow__title">{p.title}</div>
                          <div className="planRow__meta">
                            <span className={intensityBadgeClass(p.intensity)}>{p.intensity}</span>
                            <span className="muted">{p.durationMin} min</span>
                          </div>
                        </div>
                        <div className="planRow__cta">
                          <button className="btn btn--small btn--primary" type="button" onClick={() => markPlanAsDone(p)}>
                            Done
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="logArea">
                  <form className="logForm" onSubmit={submitNewLog} aria-label="Add a workout log">
                    <div className="formGrid">
                      <label className="field">
                        <span className="field__label">Date</span>
                        <input
                          className="input"
                          type="date"
                          value={newLog.date}
                          onChange={(e) => setNewLog((prev) => ({ ...prev, date: e.target.value }))}
                        />
                      </label>

                      <label className="field">
                        <span className="field__label">Type</span>
                        <select
                          className="input"
                          value={newLog.type}
                          onChange={(e) => setNewLog((prev) => ({ ...prev, type: e.target.value }))}
                        >
                          <option>Strength</option>
                          <option>Run</option>
                          <option>Workout</option>
                          <option>Mobility</option>
                        </select>
                      </label>

                      <label className="field field--span2">
                        <span className="field__label">Session</span>
                        <input
                          className="input"
                          type="text"
                          placeholder="e.g., Upper body + accessories"
                          value={newLog.title}
                          onChange={(e) => setNewLog((prev) => ({ ...prev, title: e.target.value }))}
                          required
                        />
                      </label>

                      <label className="field">
                        <span className="field__label">Duration (min)</span>
                        <input
                          className="input"
                          type="number"
                          min={5}
                          max={240}
                          value={newLog.durationMin}
                          onChange={(e) => setNewLog((prev) => ({ ...prev, durationMin: e.target.value }))}
                        />
                      </label>

                      <label className="field">
                        <span className="field__label">Effort (RPE 1-10)</span>
                        <input
                          className="input"
                          type="number"
                          min={1}
                          max={10}
                          value={newLog.rpe}
                          onChange={(e) => setNewLog((prev) => ({ ...prev, rpe: e.target.value }))}
                        />
                      </label>

                      <label className="field field--span2">
                        <span className="field__label">Notes</span>
                        <textarea
                          className="input textarea"
                          placeholder="What went well? What to change next time?"
                          value={newLog.notes}
                          onChange={(e) => setNewLog((prev) => ({ ...prev, notes: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="formActions">
                      <button className="btn btn--primary" type="submit">
                        Add log
                      </button>
                      <button className="btn btn--ghost" type="button" onClick={() => setNewLog((p) => ({ ...p, title: "", notes: "" }))}>
                        Clear
                      </button>
                    </div>
                  </form>

                  <div className="logList" aria-label="Recent workout logs">
                    {workoutLogs.length === 0 ? (
                      <div className="emptyState">
                        <div className="emptyState__title">No logs yet</div>
                        <div className="emptyState__desc">Add your first workout to start tracking progress.</div>
                      </div>
                    ) : (
                      workoutLogs.map((l) => (
                        <div className="logCard" key={l.id}>
                          <div className="logCard__top">
                            <div className="logCard__title">{l.title}</div>
                            <div className="logCard__pill">
                              <span className="mono">{l.date}</span>
                            </div>
                          </div>
                          <div className="logCard__meta">
                            <span className="badge badge-neutral">{l.type}</span>
                            <span className="muted">{l.durationMin} min</span>
                            <span className="muted">RPE {l.rpe}</span>
                          </div>
                          {l.notes ? <div className="logCard__notes">{l.notes}</div> : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="panel">
              <div className="panel__head">
                <div>
                  <div className="panel__title">Quick actions</div>
                  <div className="panel__subtitle">Small nudges that improve consistency.</div>
                </div>
              </div>

              <div className="actionList">
                <button className="actionItem" type="button" onClick={() => setActiveView("Plans")}>
                  <div className="actionItem__icon" aria-hidden="true">
                    ▦
                  </div>
                  <div className="actionItem__text">
                    <div className="actionItem__title">Review this week’s plan</div>
                    <div className="actionItem__desc">See intensity balance across days.</div>
                  </div>
                </button>

                <button className="actionItem" type="button" onClick={() => setActiveView("Log")}>
                  <div className="actionItem__icon" aria-hidden="true">
                    ✓
                  </div>
                  <div className="actionItem__text">
                    <div className="actionItem__title">Log today’s session</div>
                    <div className="actionItem__desc">Capture duration, effort, and notes.</div>
                  </div>
                </button>

                <button className="actionItem" type="button" onClick={() => setShowNutritionNotes(true)}>
                  <div className="actionItem__icon" aria-hidden="true">
                    ✎
                  </div>
                  <div className="actionItem__text">
                    <div className="actionItem__title">Add a nutrition note</div>
                    <div className="actionItem__desc">Record what fuels your best workouts.</div>
                  </div>
                </button>
              </div>

              <div className="divider" />

              <div className="tips">
                <div className="tips__title">This week’s tip</div>
                <div className="tips__body">
                  Keep hard days hard and easy days easy. If you feel run-down, swap the next hard workout with mobility + recovery.
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      {showOnboarding ? (
        <Modal
          title="Welcome — personalize your plan"
          subtitle="Set your weekly target and focus to tailor recommendations."
          onClose={() => setShowOnboarding(false)}
        >
          <OnboardingForm
            initialProfile={profile}
            onSave={(next) => {
              setProfile(next);
              setShowOnboarding(false);
            }}
          />
        </Modal>
      ) : null}

      {showNutritionNotes ? (
        <Modal
          title="Nutrition notes"
          subtitle="Track meals, hydration, and what improves performance."
          onClose={() => setShowNutritionNotes(false)}
        >
          <NutritionNotes />
        </Modal>
      ) : null}
    </div>
  );
}

function Modal({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modalRoot" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modalBackdrop" onClick={onClose} role="button" tabIndex={0} aria-label="Close modal" />
      <div className="modal">
        <div className="modal__head">
          <div>
            <div className="modal__title">{title}</div>
            {subtitle ? <div className="modal__subtitle">{subtitle}</div> : null}
          </div>
          <button className="iconBtn" type="button" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}

function OnboardingForm({ initialProfile, onSave }) {
  const [name, setName] = useState(initialProfile.name || "");
  const [goal, setGoal] = useState(initialProfile.goal || "");
  const [weeklyTarget, setWeeklyTarget] = useState(initialProfile.weeklyTarget || 4);
  const [focus, setFocus] = useState(initialProfile.focus || "");

  return (
    <form
      className="modalForm"
      onSubmit={(e) => {
        e.preventDefault();
        onSave?.({
          name: name.trim() || "Athlete",
          goal: goal.trim() || "Stay consistent",
          weeklyTarget: Math.min(7, Math.max(1, Number(weeklyTarget) || 4)),
          focus: focus.trim() || "Balanced training",
        });
      }}
    >
      <label className="field">
        <span className="field__label">Name</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
      </label>

      <label className="field">
        <span className="field__label">Primary goal</span>
        <input className="input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g., Get stronger, improve endurance" />
      </label>

      <label className="field">
        <span className="field__label">Workouts per week</span>
        <input
          className="input"
          type="number"
          min={1}
          max={7}
          value={weeklyTarget}
          onChange={(e) => setWeeklyTarget(e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">Focus</span>
        <input className="input" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g., Full-body + running" />
      </label>

      <div className="formActions">
        <button className="btn btn--primary" type="submit">
          Save
        </button>
        <div className="tinyHint">You can update these anytime from the sidebar.</div>
      </div>
    </form>
  );
}

function NutritionNotes() {
  const [notes, setNotes] = useState(() => {
    const key = "fitness.nutritionNotes.v1";
    return window.localStorage.getItem(key) || "";
  });
  const [savedAt, setSavedAt] = useState("");

  function save() {
    const key = "fitness.nutritionNotes.v1";
    window.localStorage.setItem(key, notes);
    setSavedAt(new Date().toLocaleString());
  }

  return (
    <div className="nutrition">
      <label className="field">
        <span className="field__label">Notes</span>
        <textarea
          className="input textarea textarea--tall"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Examples:
• Pre-workout: banana + coffee
• Hydration: 2L/day, electrolytes on run days
• Recovery: protein within 60 min"
        />
      </label>

      <div className="formActions">
        <button className="btn btn--accent" type="button" onClick={save}>
          Save notes
        </button>
        <div className="tinyHint">{savedAt ? `Saved ${savedAt}` : "Stored locally in this browser."}</div>
      </div>

      <div className="noteCallout">
        <div className="noteCallout__title">Suggestion</div>
        <div className="noteCallout__body">
          If energy is low, try a small carb snack 30–60 minutes before training and track how it affects performance.
        </div>
      </div>
    </div>
  );
}

export default App;
