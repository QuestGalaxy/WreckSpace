// Action IDs stay stable for the flight simulation and existing saves.
export const arcadeKeys: Record<string, string> = {
  KeyW: "ArrowUp",
  KeyS: "ArrowDown",
  KeyA: "ArrowLeft",
  KeyD: "ArrowRight",
  KeyQ: "KeyQ",
  ShiftLeft: "KeyW",
  KeyE: "KeyE",
  KeyF: "KeyA",
  KeyR: "KeyS",
  KeyV: "KeyD",
};
export function assignKey(
  bindings: Record<string, string>,
  commands: string[],
  action: string,
  key: string,
) {
  const other = commands.find((k) => (bindings[k] ?? k) === key);
  if (other) bindings[other] = bindings[action] ?? action;
  bindings[action] = key;
}
export function resolveKey(bindings: Record<string, string>, key: string) {
  const action = Object.keys(bindings).find((k) => bindings[k] === key);
  return action ?? (bindings[key] ? "" : key);
}
