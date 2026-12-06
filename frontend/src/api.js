export const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function req(path, options = {}) {
  const res = await fetch(`${API}/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = "Server error";
    try {
      message = (await res.json()).error || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return res.json();
}

export const generateTasks = (count) =>
  req("/tasks/generate", { method: "POST", body: JSON.stringify({ count }) });
export const getTasks = () => req("/tasks");
export const getStats = () => req("/stats");
export const startEval = () => req("/eval/run", { method: "POST" });
export const evalStatus = () => req("/eval/status");
export const resetAll = () => req("/tasks", { method: "DELETE" });
export const getExport = () => req("/export");
export const imageUrl = (id) => `${API}/api/images/${id}`;