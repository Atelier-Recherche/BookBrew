/**
 * Stub `immediate` / `setimmediate` sans createElement("script")
 * (rejeté par le scan store Obsidian). MessageChannel + setTimeout.
 */
type ImmediateCb = (...args: unknown[]) => void;

const queue: ImmediateCb[] = [];
let draining = false;

function drain(): void {
  draining = true;
  while (queue.length) {
    const fn = queue.shift();
    if (fn) fn();
  }
  draining = false;
}

function scheduleDrain(): void {
  if (typeof MessageChannel !== "undefined") {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      drain();
    };
    ch.port2.postMessage(null);
    return;
  }
  window.setTimeout(drain, 0);
}

/** API package `immediate` (lie / JSZip). */
function immediate(task: ImmediateCb): void {
  queue.push(task);
  if (!draining) scheduleDrain();
}

function setImmediate(cb: ImmediateCb, ...args: unknown[]): number {
  immediate(() => cb(...args));
  return 0;
}

function clearImmediate(_id: number): void {
  /* no-op */
}

export default immediate;
export { immediate, setImmediate, clearImmediate };
