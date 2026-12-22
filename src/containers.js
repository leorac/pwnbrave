import { COLORS } from "./rules.js";

const KEY = "containers";

export async function getRegistry() {
  return (await chrome.storage.local.get(KEY))[KEY] || {};
}

async function save(registry) {
  await chrome.storage.local.set({ [KEY]: registry });
}

export function pickColor(registry, open = new Set()) {
  const entries = Object.entries(registry);
  const pools = [
    entries,
    entries.filter(([id, entry]) => entry.keep || open.has(id)),
    entries.filter(([id]) => open.has(id))
  ];
  for (const pool of pools) {
    const used = new Set(pool.map(([, entry]) => entry.color));
    const free = COLORS.find(c => !used.has(c));
    if (free) return free;
  }
  return COLORS[entries.length % COLORS.length];
}

export function isDisposable(id, entry, open) {
  return !entry.keep && !open.has(id);
}

const capitalize = s => s.charAt(0).toUpperCase() + s.slice(1);

export async function ensure(partitionId, open) {
  const registry = await getRegistry();
  if (!registry[partitionId]) {
    const color = pickColor(registry, open);
    registry[partitionId] = { color, label: capitalize(color), firstSeen: Date.now() };
    await save(registry);
  }
  return registry[partitionId];
}

async function update(partitionId, patch) {
  const registry = await getRegistry();
  if (!registry[partitionId]) return null;
  Object.assign(registry[partitionId], patch);
  await save(registry);
  return registry[partitionId];
}

export function setColor(partitionId, color) {
  if (!COLORS.includes(color)) throw new Error(`unknown color: ${color}`);
  return update(partitionId, { color, keep: true });
}

export function setLabel(partitionId, label) {
  const clean = String(label || "").trim().slice(0, 40);
  if (!clean) throw new Error("empty label");
  return update(partitionId, { label: clean, keep: true });
}

export function markKept(partitionId) {
  return update(partitionId, { keep: true });
}

export async function forget(partitionId) {
  const registry = await getRegistry();
  delete registry[partitionId];
  await save(registry);
}

export async function forgetDisposable(open) {
  const registry = await getRegistry();
  await save(Object.fromEntries(
    Object.entries(registry).filter(([id, entry]) => !isDisposable(id, entry, open))
  ));
}
