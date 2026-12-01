/**
 * CrewForge — persistence.
 * All state lives in localStorage. No server, no accounts, no network.
 */
import type { AppState } from './types';
import { DIVISIONS } from './types';
import { buildSeedState } from './seed';

export const STORAGE_KEY = 'crewforge-state-v1';

/* ------------------------------ validation ------------------------------ */
// Imported JSON is untrusted: every field the UI reads is checked here, so a
// bad file is refused up front instead of crashing a component at render time.

type Obj = Record<string, unknown>;

const DIVISION_IDS: string[] = DIVISIONS.map((d) => d.id);
const AGENT_STATUSES = ['idle', 'working', 'blocked'];
const TASK_STATUSES = ['todo', 'doing', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const FEED_KINDS = ['start', 'done', 'blocked', 'unblocked', 'assign', 'system'];

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isStr(v: unknown): v is string {
  return typeof v === 'string';
}
function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
function isStrOrNull(v: unknown): boolean {
  return v === null || isStr(v);
}
function isOneOf(v: unknown, allowed: string[]): boolean {
  return isStr(v) && allowed.includes(v);
}

function isAgent(v: unknown): boolean {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isStr(v.name) &&
    isStr(v.role) &&
    isOneOf(v.division, DIVISION_IDS) &&
    isStr(v.color) &&
    isStr(v.emoji) &&
    Array.isArray(v.skills) &&
    v.skills.every(isStr) &&
    isOneOf(v.status, AGENT_STATUSES) &&
    isStrOrNull(v.currentTaskId) &&
    isStrOrNull(v.blockedNote)
  );
}

function isTask(v: unknown): boolean {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isStr(v.title) &&
    isStr(v.description) &&
    isOneOf(v.division, DIVISION_IDS) &&
    isNum(v.effort) &&
    v.effort >= 1 &&
    v.effort <= 5 &&
    isOneOf(v.priority, PRIORITIES) &&
    isStrOrNull(v.assigneeId) &&
    isOneOf(v.status, TASK_STATUSES) &&
    isNum(v.progress) &&
    v.progress >= 0 &&
    v.progress <= 100 &&
    isNum(v.createdAt) &&
    (v.completedAt === null || isNum(v.completedAt))
  );
}

function isFeedEvent(v: unknown): boolean {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isNum(v.tick) &&
    isNum(v.at) &&
    isOneOf(v.kind, FEED_KINDS) &&
    isStr(v.text) &&
    isStrOrNull(v.agentId)
  );
}

function isSim(v: unknown): boolean {
  return (
    isObj(v) &&
    typeof v.running === 'boolean' &&
    (v.speed === 1 || v.speed === 2 || v.speed === 4) &&
    isNum(v.tick) &&
    v.tick >= 0 &&
    isNum(v.seed)
  );
}

function isStats(v: unknown): boolean {
  return isObj(v) && isNum(v.tasksDone) && isNum(v.tasksStarted) && isNum(v.blockedCount);
}

/** True only when `v` has the full AppState shape the UI and engine rely on. */
export function isValidState(v: unknown): v is AppState {
  return (
    isObj(v) &&
    Array.isArray(v.agents) &&
    v.agents.every(isAgent) &&
    Array.isArray(v.tasks) &&
    v.tasks.every(isTask) &&
    Array.isArray(v.feed) &&
    v.feed.every(isFeedEvent) &&
    isSim(v.sim) &&
    isStats(v.stats)
  );
}

/* ------------------------------ persistence ----------------------------- */

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedState();
    const parsed: unknown = JSON.parse(raw);
    return isValidState(parsed) ? parsed : buildSeedState();
  } catch {
    return buildSeedState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable (private mode) — the app keeps working
    // in memory for the session; nothing else to do.
  }
}

export function exportState(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

/** Parse an exported file. Returns null (caller changes nothing) when it is not a valid export. */
export function importState(json: string): AppState | null {
  try {
    const parsed: unknown = JSON.parse(json);
    return isValidState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
