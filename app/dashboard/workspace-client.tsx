"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Pack = "personal" | "product_manager" | "ecommerce" | "clinic_ops" | "legal_ops";
type View = "overview" | "tasks" | "reminders" | "shopping" | "integrations";
type Task = {
  id: string; title: string; instructions: string; status: string; priority: number;
  work_area: string; due_at: string | null; completed_at: string | null; created_at: string;
};
type Reminder = {
  id: string; title: string; description: string | null; due_at: string;
  recurrence_rule: string | null; status: string;
};
type ShoppingList = { id: string; name: string; created_at: string };
type ShoppingItem = {
  id: string; list_id: string; name: string; quantity: string | null;
  is_purchased: boolean; sort_order: number;
};
type ApiToken = {
  id: string; name: string; scopes: string[]; last_used_at: string | null;
  revoked_at: string | null; created_at: string;
};

const packOptions: { value: Pack; label: string; description: string }[] = [
  { value: "personal", label: "Personal", description: "Everyday priorities, reminders, shopping and personal admin." },
  { value: "product_manager", label: "Product Manager", description: "Sprint follow-ups, blockers, release readiness and feedback actions." },
  { value: "ecommerce", label: "E-commerce", description: "Store operations, catalogue, payment, inventory and deployment follow-ups." },
  { value: "clinic_ops", label: "Clinic Operations", description: "Appointments, staff operations and non-clinical follow-ups." },
  { value: "legal_ops", label: "Legal Operations", description: "Matter checklists, calendar deadlines and document follow-ups." },
];

const suggestions: Record<Pack, string[]> = {
  personal: ["Plan today's priorities", "Pay a recurring bill", "Restock household essentials"],
  product_manager: ["Review sprint blockers", "Prepare release-readiness checklist", "Summarise customer feedback"],
  ecommerce: ["Review failed checkout follow-ups", "Check inventory and catalogue sync", "Validate storefront deployment"],
  clinic_ops: ["Confirm tomorrow's appointment schedule", "Review pending administrative follow-ups", "Check staff rota"],
  legal_ops: ["Review upcoming matter deadlines", "Confirm hearing calendar", "Prepare a document checklist"],
};

const workAreaByPack: Record<Pack, string> = {
  personal: "personal",
  product_manager: "product_management",
  ecommerce: "ecommerce",
  clinic_ops: "clinic_ops",
  legal_ops: "legal_ops",
};

function dateTime(value: string | null) {
  if (!value) return "No due date";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Invalid date" : parsed.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}
function localDayStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}
function isOpen(task: Task) {
  return task.status !== "completed" && task.status !== "cancelled";
}

export default function TaskFlowWorkspace({
  workspaceId, workspaceName, userId, email, initialPack,
}: {
  workspaceId: string; workspaceName: string; userId: string; email: string; initialPack: Pack;
}) {
  const [view, setView] = useState<View>("overview");
  const [pack, setPack] = useState<Pack>(initialPack);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [activeListId, setActiveListId] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDue, setReminderDue] = useState("");
  const [reminderRepeat, setReminderRepeat] = useState("none");
  const [listName, setListName] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemQuantity, setItemQuantity] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [apiTokens, setApiTokens] = useState<ApiToken[]>([]);
  const [apiTokenName, setApiTokenName] = useState("OpenClaw connection");
  const [oneTimeApiToken, setOneTimeApiToken] = useState("");
  const [tokenBusy, setTokenBusy] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  async function loadWorkspace() {
    if (!supabase) { setError("Supabase is not configured. Add the project URL and publishable key."); setLoading(false); return; }
    setError("");
    const [taskResult, reminderResult, listResult] = await Promise.all([
      supabase.from("tasks").select("id,title,instructions,status,priority,work_area,due_at,completed_at,created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(100),
      supabase.from("reminders").select("id,title,description,due_at,recurrence_rule,status").eq("workspace_id", workspaceId).neq("status", "dismissed").order("due_at", { ascending: true }).limit(100),
      supabase.from("shopping_lists").select("id,name,created_at").eq("workspace_id", workspaceId).is("archived_at", null).order("created_at", { ascending: false }),
    ]);
    const issue = taskResult.error || reminderResult.error || listResult.error;
    if (issue) {
      setError("The daily-operations schema is not available yet. Apply the new TaskFlow daily-operations migration in Supabase, then reload this page. Details: " + issue.message);
      setLoading(false);
      return;
    }
    const nextLists = (listResult.data || []) as ShoppingList[];
    setTasks((taskResult.data || []) as Task[]);
    setReminders((reminderResult.data || []) as Reminder[]);
    setLists(nextLists);
    const nextActive = activeListId && nextLists.some((list) => list.id === activeListId) ? activeListId : (nextLists[0]?.id || "");
    setActiveListId(nextActive);
    if (nextLists.length) {
      const itemResult = await supabase.from("shopping_list_items").select("id,list_id,name,quantity,is_purchased,sort_order").in("list_id", nextLists.map((list) => list.id)).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
      if (itemResult.error) setError(itemResult.error.message);
      else setItems((itemResult.data || []) as ShoppingItem[]);
    } else setItems([]);
    try {
      const tokenResponse = await fetch(`/api/settings/api-tokens?workspace_id=${encodeURIComponent(workspaceId)}`, { cache: "no-store" });
      const tokenPayload = await tokenResponse.json() as { tokens?: ApiToken[]; error?: string };
      if (tokenResponse.ok) setApiTokens(tokenPayload.tokens || []);
      else setError(tokenPayload.error || "Could not load workspace API keys.");
    } catch {
      setError("Could not load workspace API keys.");
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadWorkspace();
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const today = localDayStart();
  const tomorrow = today + 24 * 60 * 60 * 1000;
  const now = new Date().getTime();
  const dueToday = tasks.filter((task) => isOpen(task) && task.due_at && new Date(task.due_at).getTime() >= today && new Date(task.due_at).getTime() < tomorrow);
  const overdue = tasks.filter((task) => isOpen(task) && task.due_at && new Date(task.due_at).getTime() < today);
  const completedToday = tasks.filter((task) => task.completed_at && new Date(task.completed_at).getTime() >= today);
  const dueReminders = reminders.filter((reminder) => reminder.status === "scheduled" && new Date(reminder.due_at).getTime() < tomorrow);
  const completedThisWeek = tasks.filter((task) => task.completed_at && now - new Date(task.completed_at).getTime() <= 7 * 24 * 60 * 60 * 1000);
  const currentList = lists.find((list) => list.id === activeListId);
  const activeItems = items.filter((item) => item.list_id === activeListId);
  const pendingShopping = activeItems.filter((item) => !item.is_purchased).length;
  const packInfo = packOptions.find((option) => option.value === pack) || packOptions[0];

  async function savePack(nextPack: Pack) {
    if (!supabase) return;
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from("workspaces").update({ workflow_pack: nextPack }).eq("id", workspaceId);
    if (updateError) setError(updateError.message);
    else { setPack(nextPack); setNotice("Workspace pack updated."); }
    setBusy(false);
  }

  async function addTask(title = taskTitle) {
    const clean = title.trim();
    if (!clean || !supabase) return;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("tasks").insert({
      workspace_id: workspaceId, created_by: userId, title: clean,
      instructions: clean, work_area: workAreaByPack[pack], status: "queued",
      priority: 3, due_at: taskDue ? new Date(taskDue).toISOString() : null,
    });
    if (insertError) setError(insertError.message);
    else { setTaskTitle(""); setTaskDue(""); setNotice("Task added to your workspace."); await loadWorkspace(); }
    setBusy(false);
  }

  async function toggleTask(task: Task) {
    if (!supabase) return;
    const done = task.status !== "completed";
    const { error: updateError } = await supabase.from("tasks").update({
      status: done ? "completed" : "queued", completed_at: done ? new Date().toISOString() : null,
    }).eq("id", task.id).eq("workspace_id", workspaceId);
    if (updateError) setError(updateError.message); else await loadWorkspace();
  }

  async function addReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !reminderTitle.trim() || !reminderDue) return;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("reminders").insert({
      workspace_id: workspaceId, created_by: userId, title: reminderTitle.trim(),
      due_at: new Date(reminderDue).toISOString(),
      recurrence_rule: reminderRepeat === "none" ? null : reminderRepeat,
      status: "scheduled",
    });
    if (insertError) setError(insertError.message);
    else { setReminderTitle(""); setReminderDue(""); setReminderRepeat("none"); setNotice("Reminder saved. It will appear in your TaskFlow workspace."); await loadWorkspace(); }
    setBusy(false);
  }

  async function completeReminder(reminder: Reminder) {
    if (!supabase) return;
    if (reminder.recurrence_rule) {
      const nextDue = new Date(reminder.due_at);
      const anchor = new Date(Math.max(new Date().getTime(), nextDue.getTime()));
      let attempts = 0;
      while (nextDue.getTime() <= anchor.getTime() && attempts < 120) {
        if (reminder.recurrence_rule === "daily") nextDue.setDate(nextDue.getDate() + 1);
        if (reminder.recurrence_rule === "weekly") nextDue.setDate(nextDue.getDate() + 7);
        if (reminder.recurrence_rule === "monthly") {
          const day = nextDue.getDate();
          nextDue.setDate(1);
          nextDue.setMonth(nextDue.getMonth() + 1);
          const lastDay = new Date(nextDue.getFullYear(), nextDue.getMonth() + 1, 0).getDate();
          nextDue.setDate(Math.min(day, lastDay));
        }
        attempts += 1;
      }
      const { error: updateError } = await supabase.from("reminders").update({ due_at: nextDue.toISOString(), status: "scheduled" }).eq("id", reminder.id).eq("workspace_id", workspaceId);
      if (updateError) setError(updateError.message); else { setNotice("Recurring reminder completed and moved to its next date."); await loadWorkspace(); }
    } else {
      const { error: updateError } = await supabase.from("reminders").update({ status: "completed" }).eq("id", reminder.id).eq("workspace_id", workspaceId);
      if (updateError) setError(updateError.message); else await loadWorkspace();
    }
  }

  async function createList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !listName.trim()) return;
    setBusy(true); setError(""); setNotice("");
    const { data, error: insertError } = await supabase.from("shopping_lists").insert({
      workspace_id: workspaceId, created_by: userId, name: listName.trim(),
    }).select("id,name,created_at").single();
    if (insertError) setError(insertError.message);
    else { setListName(""); setActiveListId(data.id); setNotice("Shopping list created."); await loadWorkspace(); }
    setBusy(false);
  }

  async function addShoppingItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !activeListId || !itemName.trim()) return;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("shopping_list_items").insert({
      workspace_id: workspaceId, list_id: activeListId, created_by: userId,
      name: itemName.trim(), quantity: itemQuantity.trim() || null,
      sort_order: activeItems.length,
    });
    if (insertError) setError(insertError.message);
    else { setItemName(""); setItemQuantity(""); await loadWorkspace(); }
    setBusy(false);
  }

  async function toggleShoppingItem(item: ShoppingItem) {
    if (!supabase) return;
    const purchased = !item.is_purchased;
    const { error: updateError } = await supabase.from("shopping_list_items").update({
      is_purchased: purchased, purchased_at: purchased ? new Date().toISOString() : null,
    }).eq("id", item.id).eq("workspace_id", workspaceId);
    if (updateError) setError(updateError.message); else await loadWorkspace();
  }

  async function createApiToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!apiTokenName.trim()) return;
    setTokenBusy(true); setError(""); setNotice(""); setOneTimeApiToken("");
    try {
      const response = await fetch("/api/settings/api-tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, name: apiTokenName.trim() }),
      });
      const payload = await response.json() as { token?: string; error?: string };
      if (!response.ok || !payload.token) {
        setError(payload.error || "Could not create a workspace API key.");
      } else {
        setOneTimeApiToken(payload.token);
        setApiTokenName("");
        setNotice("TaskFlow API key created. Copy it now; the secret is shown only once.");
        const tokenResponse = await fetch(`/api/settings/api-tokens?workspace_id=${encodeURIComponent(workspaceId)}`, { cache: "no-store" });
        const tokenPayload = await tokenResponse.json() as { tokens?: ApiToken[] };
        if (tokenResponse.ok) setApiTokens(tokenPayload.tokens || []);
      }
    } catch {
      setError("Could not create a workspace API key. Please try again.");
    }
    setTokenBusy(false);
  }

  async function revokeApiToken(tokenId: string) {
    if (!window.confirm("Revoke this TaskFlow API key? Any OpenClaw connection using it will stop working.")) return;
    setTokenBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/settings/api-tokens/${tokenId}`, { method: "DELETE" });
      const payload = await response.json() as { revoked?: boolean; error?: string };
      if (!response.ok || !payload.revoked) setError(payload.error || "This key could not be revoked.");
      else {
        setNotice("TaskFlow API key revoked.");
        setApiTokens((current) => current.map((item) => item.id === tokenId ? { ...item, revoked_at: new Date().toISOString() } : item));
        if (oneTimeApiToken) setOneTimeApiToken("");
      }
    } catch {
      setError("Could not revoke this API key.");
    }
    setTokenBusy(false);
  }

  async function copyText(value: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(successMessage);
    } catch {
      setError("Clipboard access is unavailable. Select and copy the text manually.");
    }
  }

  const openClawConfig = [
    "{",
    '  "mcp": {',
    '    "servers": {',
    '      "taskflow": {',
    '        "url": "https://taskflow.xurely.co/api/mcp",',
    '        "transport": "streamable-http",',
    '        "enabled": true,',
    '        "headers": {',
    '          "Authorization": "Bearer ${TASKFLOW_API_KEY}"',
    "        },",
    '        "toolFilter": {',
    '          "include": ["taskflow_*"]',
    "        }",
    "      }",
    "    }",
    "  }",
    "}",
  ].join("\n");

  const openTasks = tasks.filter(isOpen);
  const viewTitle: Record<View, string> = {
    overview: "Your day, under control", tasks: "Tasks & follow-ups", reminders: "Reminders", shopping: "Shopping lists", integrations: "Connections",
  };

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>
        <p className="muted" style={{ margin: "30px 10px 12px" }}>WORKSPACE</p>
        {([
          ["overview", "Overview"], ["tasks", "Tasks"], ["reminders", "Reminders"],
          ["shopping", "Shopping list"], ["integrations", "Connections"],
        ] as [View, string][]).map(([value, label]) => (
          <button key={value} className={`side-link ${view === value ? "active" : ""}`} onClick={() => setView(value)}>{label}</button>
        ))}
        <div style={{ marginTop: 28, padding: "12px 10px", borderTop: "1px solid var(--line)" }}>
          <span className="muted">{email}</span>
          <form action="/auth/signout" method="post"><button className="side-link" style={{ background: "transparent", border: 0, cursor: "pointer", paddingLeft: 0 }}>Sign out</button></form>
        </div>
      </aside>

      <section className="dash-main">
        <header className="dash-header">
          <div><p className="muted">WORKSPACE / {workspaceName.toUpperCase()}</p><h1>{viewTitle[view]}</h1><p className="muted">A shared execution layer for everyday work and professional operations.</p></div>
          <span className="status">● WORKSPACE CONNECTED</span>
        </header>

        <div className="mvp-pack-bar">
          <div><span className="mvp-kicker">STARTER WORKFLOW PACK</span><strong>{packInfo.label}</strong><p>{packInfo.description}</p></div>
          <select aria-label="Select workflow pack" value={pack} disabled={busy} onChange={(event) => void savePack(event.target.value as Pack)}>
            {packOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </div>

        {error && <div className="mvp-alert" role="alert">{error}</div>}
        {notice && <div className="mvp-notice" role="status">{notice}</div>}

        {loading ? <div className="panel"><p className="muted">Loading workspace data…</p></div> : (
          <>
            {view === "overview" && <>
              <section className="mvp-stats">
                {[[String(dueToday.length), "Due today"], [String(overdue.length), "Overdue"], [String(dueReminders.length), "Reminders due"], [String(completedToday.length), "Completed today"]].map(([number, label]) => <article className="stat" key={label}><strong>{number}</strong><span>{label}</span></article>)}
              </section>
              <section className="panel mvp-brief">
                <div className="mvp-panel-head"><div><span className="mvp-kicker">DAILY OPERATIONS BRIEF</span><h2>{dueToday.length + overdue.length === 0 ? "You're clear for now." : `${dueToday.length + overdue.length} things need your attention.`}</h2></div><span className="mvp-date">{new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}</span></div>
                <p className="muted">{overdue.length} overdue tasks · {dueToday.length} due today · {completedToday.length} completed today · {completedThisWeek.length} completed in the last 7 days.</p>
                <div className="mvp-brief-list">
                  {overdue.slice(0, 3).map((task) => <div key={task.id}><span className="mvp-dot mvp-dot-warn" />Overdue: {task.title}</div>)}
                  {dueToday.slice(0, 4).map((task) => <div key={task.id}><span className="mvp-dot" />Due today: {task.title}</div>)}
                  {dueReminders.slice(0, 3).map((reminder) => <div key={reminder.id}><span className="mvp-dot mvp-dot-blue" />Reminder: {reminder.title} · {dateTime(reminder.due_at)}</div>)}
                  {overdue.length + dueToday.length + dueReminders.length === 0 && <div><span className="mvp-dot" />Nothing due right now. Add a task, reminder or shopping item to get started.</div>}
                </div>
                <div className="mvp-brief-foot">This brief is calculated from your saved TaskFlow records. Scheduled email or chat delivery will be enabled with the background notification worker.</div>
              </section>
              <div className="mvp-grid-2">
                <section className="panel"><div className="mvp-panel-head"><h2 className="section-label">Open tasks</h2><button className="mvp-text-button" onClick={() => setView("tasks")}>View all ↗</button></div>
                  {openTasks.slice(0, 5).map((task) => <TaskRow key={task.id} task={task} onToggle={() => void toggleTask(task)} />)}
                  {openTasks.length === 0 && <p className="muted">No open tasks yet.</p>}
                </section>
                <section className="panel"><div className="mvp-panel-head"><h2 className="section-label">Upcoming reminders</h2><button className="mvp-text-button" onClick={() => setView("reminders")}>View all ↗</button></div>
                  {reminders.filter((item) => item.status === "scheduled").slice(0, 5).map((reminder) => <ReminderRow key={reminder.id} reminder={reminder} onComplete={() => void completeReminder(reminder)} />)}
                  {reminders.filter((item) => item.status === "scheduled").length === 0 && <p className="muted">No reminders scheduled yet.</p>}
                </section>
              </div>
            </>}

            {view === "tasks" && <div className="panel">
              <div className="mvp-panel-head"><div><span className="mvp-kicker">TASK MANAGEMENT</span><h2 className="section-label">Add a task or use a starter action</h2></div></div>
              <form className="mvp-inline-form" onSubmit={(event) => { event.preventDefault(); void addTask(); }}>
                <input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="What needs to get done?" aria-label="Task title" required />
                <input type="datetime-local" value={taskDue} onChange={(event) => setTaskDue(event.target.value)} aria-label="Task due date" />
                <button className="btn btn-primary" disabled={busy}>Add task</button>
              </form>
              <div className="mvp-suggestions">{suggestions[pack].map((suggestion) => <button key={suggestion} type="button" onClick={() => void addTask(suggestion)} disabled={busy}>{suggestion} +</button>)}</div>
              <div className="mvp-list">{tasks.map((task) => <TaskRow key={task.id} task={task} onToggle={() => void toggleTask(task)} showArea />)}</div>
              {tasks.length === 0 && <p className="muted">Your tasks will appear here as you add them.</p>}
            </div>}

            {view === "reminders" && <div className="mvp-grid-2 mvp-grid-top">
              <section className="panel"><span className="mvp-kicker">NEW REMINDER</span><h2 className="section-label">Remember it at the right time</h2>
                <form onSubmit={(event) => void addReminder(event)}>
                  <label className="mvp-label">Reminder<input value={reminderTitle} onChange={(event) => setReminderTitle(event.target.value)} placeholder="e.g. Pay electricity bill" required /></label>
                  <label className="mvp-label">Date and time<input type="datetime-local" value={reminderDue} onChange={(event) => setReminderDue(event.target.value)} required /></label>
                  <label className="mvp-label">Repeat<select value={reminderRepeat} onChange={(event) => setReminderRepeat(event.target.value)}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
                  <button className="btn btn-primary" disabled={busy}>Save reminder</button>
                </form>
                <p className="mvp-footnote">Reminders are saved and visible in TaskFlow. Background delivery and mobile push notifications are not enabled in this MVP yet.</p>
              </section>
              <section className="panel"><span className="mvp-kicker">YOUR REMINDERS</span><h2 className="section-label">Scheduled and completed</h2>
                {reminders.map((reminder) => <ReminderRow key={reminder.id} reminder={reminder} onComplete={() => void completeReminder(reminder)} />)}
                {reminders.length === 0 && <p className="muted">You haven&apos;t added a reminder yet.</p>}
              </section>
            </div>}

            {view === "shopping" && <div className="mvp-grid-2 mvp-grid-top">
              <section className="panel"><span className="mvp-kicker">YOUR LISTS</span><h2 className="section-label">Create a shopping list</h2>
                <form className="mvp-stacked-form" onSubmit={(event) => void createList(event)}><input value={listName} onChange={(event) => setListName(event.target.value)} placeholder="e.g. Weekly groceries" required /><button className="btn btn-primary" disabled={busy}>Create list</button></form>
                <div className="mvp-list">{lists.map((list) => <button key={list.id} className={`mvp-list-choice ${activeListId === list.id ? "selected" : ""}`} onClick={() => setActiveListId(list.id)}>{list.name}<span>{items.filter((item) => item.list_id === list.id && !item.is_purchased).length} left</span></button>)}</div>
              </section>
              <section className="panel"><div className="mvp-panel-head"><div><span className="mvp-kicker">CHECKLIST</span><h2 className="section-label">{currentList?.name || "Select a list"}</h2></div>{currentList && <span className="status">{pendingShopping} LEFT</span>}</div>
                {currentList && <form className="mvp-inline-form mvp-shopping-form" onSubmit={(event) => void addShoppingItem(event)}>
                  <input value={itemName} onChange={(event) => setItemName(event.target.value)} placeholder="Add item (e.g. milk)" required />
                  <input value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} placeholder="Qty" aria-label="Quantity" />
                  <button className="btn btn-primary" disabled={busy}>Add</button>
                </form>}
                {activeItems.map((item) => <label className={`mvp-shopping-item ${item.is_purchased ? "purchased" : ""}`} key={item.id}><input type="checkbox" checked={item.is_purchased} onChange={() => void toggleShoppingItem(item)} /><span>{item.name}</span>{item.quantity && <small>{item.quantity}</small>}</label>)}
                {!currentList && <p className="muted">Create a list to start adding items.</p>}
                {currentList && activeItems.length === 0 && <p className="muted">Your list is empty. Add your first item above.</p>}
              </section>
            </div>}

            {view === "integrations" && <div className="panel">
              <span className="mvp-kicker">CUSTOMER-OWNED CONNECTIONS</span><h2 className="section-label">Your tools. Your APIs. Your accounts.</h2>
              <p className="muted mvp-copy">TaskFlow provides the workspace and execution layer. You supply and pay for your own model-provider accounts and any external service APIs such as Jira, Shopify, calendars or practice-management systems. TaskFlow does not bundle API usage or add token markups.</p>

              <div className="mvp-connection-grid">
                <article className="mvp-connection"><span className="mvp-connection-mark">BYOK</span><h3>Model providers</h3><p>Use your own model-provider account and API credentials. Provider billing stays between you and that provider.</p><span className="mvp-planned">Provider adapters expand over time</span></article>
                <article className="mvp-connection"><span className="mvp-connection-mark">API</span><h3>Business APIs</h3><p>Bring your own credentials and permissions for Jira, Linear, Shopify, WooCommerce, calendars and other services.</p><span className="mvp-planned">Customer-owned APIs</span></article>
                <article className="mvp-connection"><span className="mvp-connection-mark">MCP</span><h3>OpenClaw</h3><p>Connect your self-hosted OpenClaw Gateway to TaskFlow&apos;s remote MCP endpoint using a workspace-scoped TaskFlow key.</p><span className="mvp-live">MCP endpoint available on this build</span></article>
              </div>

              <section className="mvp-api-key-panel">
                <div className="mvp-panel-head"><div><span className="mvp-kicker">TASKFLOW MCP ACCESS</span><h2 className="section-label">Workspace API keys</h2></div><span className="status">{apiTokens.filter((item) => !item.revoked_at).length} ACTIVE</span></div>
                <p className="mvp-footnote">Create a key for your OpenClaw connection. It can access only this workspace&apos;s daily brief, tasks, reminders and shopping lists. The secret is shown once and stored as a one-way hash.</p>
                <form className="mvp-inline-form" onSubmit={(event) => void createApiToken(event)}>
                  <input value={apiTokenName} onChange={(event) => setApiTokenName(event.target.value)} placeholder="Key label (e.g. OpenClaw home)" aria-label="API key label" maxLength={80} required />
                  <button className="btn btn-primary" disabled={tokenBusy}>Create API key</button>
                </form>
                {oneTimeApiToken && <div className="mvp-created-key" role="status"><div><strong>Copy this key now</strong><span>It will not be shown again after you leave this panel.</span></div><code>{oneTimeApiToken}</code><button className="btn btn-primary" type="button" onClick={() => void copyText(oneTimeApiToken, "TaskFlow API key copied.")}>Copy key</button></div>}
                <div className="mvp-token-list">
                  {apiTokens.map((token) => <div className="mvp-token-row" key={token.id}><div><strong>{token.name}</strong><span>{token.scopes.join(" · ")}</span><small>{token.revoked_at ? "Revoked" : token.last_used_at ? `Last used ${dateTime(token.last_used_at)}` : "Not used yet"} · Created {dateTime(token.created_at)}</small></div>{token.revoked_at ? <span className="mvp-status-tag complete">REVOKED</span> : <button className="mvp-text-button" type="button" disabled={tokenBusy} onClick={() => void revokeApiToken(token.id)}>Revoke</button>}</div>)}
                  {apiTokens.length === 0 && <p className="muted">No workspace API keys created yet.</p>}
                </div>
              </section>

              <section className="mvp-api-key-panel">
                <div className="mvp-panel-head"><div><span className="mvp-kicker">OPENCLAW SETUP</span><h2 className="section-label">Connect the TaskFlow MCP server</h2></div></div>
                <ol className="mvp-setup-steps">
                  <li>Create a TaskFlow API key above. Copy it once and keep it in your OpenClaw host&apos;s secret store or environment.</li>
                  <li>In OpenClaw, add a remote MCP server using Streamable HTTP. Keep the bearer value in an environment variable named <code>TASKFLOW_API_KEY</code>, not in a shared or committed config file.</li>
                  <li>Run <code>openclaw mcp doctor taskflow --probe</code> to confirm the server and its tools are reachable.</li>
                </ol>
                <pre className="mvp-config"><code>{openClawConfig}</code></pre>
                <div className="mvp-config-actions"><button className="btn btn-secondary" type="button" onClick={() => void copyText(openClawConfig, "OpenClaw MCP config copied.")}>Copy OpenClaw config</button><span className="mvp-footnote">Endpoint: https://taskflow.xurely.co/api/mcp</span></div>
              </section>

              <div className="mvp-security-note"><strong>Security and cost boundaries</strong><p>This key is not your OpenClaw Gateway token. It grants only the TaskFlow workspace actions listed above and can be revoked here. OpenClaw is open-source software you host and operate; you remain responsible for your model-provider account, hosting, messaging channels and external API charges. Store the TaskFlow key using OpenClaw&apos;s supported secret/environment handling.</p></div>
              <p className="mvp-footnote">MCP tools currently manage TaskFlow records only. They do not call Jira, Shopify, calendar, clinical or legal APIs. Clinic and legal packs remain administrative templates, not professional advice or automated professional decisions.</p>
            </div>}
          </>
        )}
      </section>
    </main>
  );
}

function TaskRow({ task, onToggle, showArea = false }: { task: Task; onToggle: () => void; showArea?: boolean }) {
  const done = task.status === "completed";
  return <div className={`mvp-task-row ${done ? "done" : ""}`}>
    <button className="mvp-check" aria-label={done ? "Reopen task" : "Complete task"} onClick={onToggle}>{done ? "✓" : ""}</button>
    <div className="mvp-row-main"><strong>{task.title}</strong><span>{task.due_at ? `Due ${dateTime(task.due_at)}` : "No due date"}{showArea ? ` · ${task.work_area.replaceAll("_", " ")}` : ""}</span></div>
    <span className={`mvp-status-tag ${done ? "complete" : "queued"}`}>{done ? "DONE" : task.status.toUpperCase()}</span>
  </div>;
}

function ReminderRow({ reminder, onComplete }: { reminder: Reminder; onComplete: () => void }) {
  const complete = reminder.status === "completed";
  return <div className={`mvp-task-row ${complete ? "done" : ""}`}>
    <div className="mvp-reminder-icon">◷</div>
    <div className="mvp-row-main"><strong>{reminder.title}</strong><span>{dateTime(reminder.due_at)}{reminder.recurrence_rule ? ` · ${reminder.recurrence_rule}` : ""}</span></div>
    {!complete && <button className="mvp-text-button" onClick={onComplete}>Done</button>}
    {complete && <span className="mvp-status-tag complete">DONE</span>}
  </div>;
}
