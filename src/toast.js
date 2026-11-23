const listeners = new Set();
let seq = 0;
const push = (type, title, message) => {
  const t = { id: ++seq, type, title, message };
  listeners.forEach((f) => f(t));
};
export const toast = {
  subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
  success: (title, message) => push('success', title, message),
  error: (title, message) => push('error', title, message),
  warn: (title, message) => push('warn', title, message),
  info: (title, message) => push('info', title, message),
};
