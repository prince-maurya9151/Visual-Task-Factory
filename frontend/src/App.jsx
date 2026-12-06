import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import {
  evalStatus,
  generateTasks,
  getExport,
  getStats,
  getTasks,
  resetAll,
  startEval,
} from "./api.js";
import Gallery from "./components/Gallery.jsx";
import Insights from "./components/Insights.jsx";

export default function App() {
  const [count, setCount] = useState("");
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [tab, setTab] = useState("insights");
  const [generating, setGenerating] = useState(false);
  const [job, setJob] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const timer = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const [s, t] = await Promise.all([getStats(), getTasks()]);
      setStats(s);
      setTasks(t);
    } catch {
      setError("Could not reach the backend. Check that it is running on port 5000.");
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => clearInterval(timer.current);
  }, [refresh]);

  const getCount = () => {
    const n = parseInt(count, 10);
    if (!n || n < 1 || n > 50) {
      setError("Enter a number between 1 and 50.");
      return null;
    }
    setError("");
    return n;
  };

  const handleGenerate = async () => {
    const n = getCount();
    if (!n) return;
    setGenerating(true);
    setInfo("Generating and validating tasks...");
    try {
      const r = await generateTasks(n);
      setInfo(
        `Saved ${r.generated} tasks. Rejected ${r.rejected} invalid, skipped ${r.duplicates} duplicates.`
      );
      await refresh();
    } catch (e) {
      setInfo("");
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const poll = () => {
    clearInterval(timer.current);
    timer.current = setInterval(async () => {
      try {
        const s = await evalStatus();
        setJob(s);
        refresh();
        if (!s.running) {
          clearInterval(timer.current);
          if (s.total === 0) setInfo("Nothing to evaluate. Every task already has an answer.");
          else if (s.failed) {
            setInfo("");
            setError(`${s.failed} tasks failed. ${String(s.lastError || "").slice(0, 200)}`);
          } else setInfo("Evaluation finished.");
        }
      } catch {
        clearInterval(timer.current);
        setError("Lost connection to the backend.");
      }
    }, 2500);
  };

  const handleAskAI = async () => {
    if (tasks.length === 0) {
      setError("Generate some tasks first.");
      return;
    }
    setError("");
    setInfo("Asking Gemini...");
    try {
      const r = await startEval();
      setJob(r.state);
      poll();
    } catch (e) {
      setInfo("");
      setError(e.message);
    }
  };

  const handleDownload = async () => {
    try {
      const data = await getExport();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "visual-tasks-dataset.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Delete all tasks and results?")) return;
    try {
      await resetAll();
      setCount("");
      setJob(null);
      setError("");
      setInfo("Everything deleted.");
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };

  const pct = job && job.total ? Math.round((job.done / job.total) * 100) : 0;

  return (
    <div className="app">
      <main className="panel">
        <h1 className="title">Visual Task Factory</h1>

        <section className="input-box">
          <label htmlFor="count">Number of tasks</label>
          <input
            id="count"
            type="number"
            min="1"
            max="50"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            placeholder="e.g. 10"
          />
          <div className="row">
            <button className="btn ai" onClick={handleAskAI} disabled={job?.running}>
              {job?.running ? "Asking AI..." : "Ask AI"}
            </button>
            <button className="btn primary" onClick={handleGenerate} disabled={generating}>
              {generating ? "Generating..." : "Generate Task"}
            </button>
          </div>

          {job?.running && (
            <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
              <div style={{ width: pct + "%" }} />
              <span>
                {job.done} of {job.total} answered
              </span>
            </div>
          )}
          {error && <p className="error">{error}</p>}
          {info && !error && <p className="info">{info}</p>}
        </section>

        <section className="output">
          <div className="tabs">
            <button className={tab === "insights" ? "active" : ""} onClick={() => setTab("insights")}>
              Insights
            </button>
            <button className={tab === "tasks" ? "active" : ""} onClick={() => setTab("tasks")}>
              Tasks ({tasks.length})
            </button>
          </div>

          {tasks.length === 0 ? (
            <p className="empty">
              Enter a number and press Generate Task. Then press Ask AI to test Gemini on the charts.
            </p>
          ) : tab === "insights" ? (
            <Insights stats={stats} />
          ) : (
            <Gallery tasks={tasks} />
          )}
        </section>

        <div className="row actions">
          <button className="btn" onClick={handleDownload} disabled={tasks.length === 0}>
            Download Data
          </button>
          <button className="btn ghost" onClick={handleReset}style={{ backgroundColor: "red" }}>
            Reset
          </button>
        </div>
      </main>

      <footer className="footer">
        <p>KALAKAR</p>
        <p>Visual Task Factory || Built with React</p>
        <p>Priyanshi Sahu | Prince Maurya | Pawan Kumar Yadav</p>
        <p>BBD NIIT, Lucknow</p>
      </footer>
    </div>
  );
}
