import { useEffect, useRef, useState } from 'react';
import { EXPORT_URL, evalStatus, generateTasks, resetAll, startEval } from '../api.js';

export default function Controls({ onChange }) {
  const [count, setCount] = useState(30);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [job, setJob] = useState(null);
  const timer = useRef(null);

  const stopPolling = () => clearInterval(timer.current);

  const poll = () => {
    stopPolling();
    timer.current = setInterval(async () => {
      const s = await evalStatus();
      setJob(s);
      onChange();
      if (!s.running) {
        stopPolling();
        setMsg(
          s.failed
            ? `Evaluation finished with ${s.failed} failed. Last error: ${s.lastError}`
            : 'Evaluation finished.'
        );
      }
    }, 3000);
  };

  useEffect(() => stopPolling, []);

  const onGenerate = async () => {
    setBusy(true);
    setMsg('Generating and validating tasks...');
    try {
      const r = await generateTasks(count);
      setMsg(`Saved ${r.generated} tasks. Rejected ${r.rejected} invalid, skipped ${r.duplicates} duplicates.`);
      onChange();
    } catch (e) {
      setMsg(e.response?.data?.error || e.message);
    }
    setBusy(false);
  };

  const onEval = async () => {
    setMsg('Asking Gemini...');
    const r = await startEval();
    setJob(r.state);
    if (!r.started && !r.state.running) setMsg('Nothing to evaluate.');
    poll();
  };

  const onReset = async () => {
    if (!window.confirm('Delete all tasks and results?')) return;
    await resetAll();
    setMsg('Everything deleted.');
    onChange();
  };

  const pct = job && job.total ? Math.round((job.done / job.total) * 100) : 0;

  return (
    <section className="controls">
      <div className="row">
        <label>
          Number of tasks
          <input type="number" min="3" max="200" value={count} onChange={(e) => setCount(+e.target.value)} />
        </label>
        <button className="primary" disabled={busy} onClick={onGenerate}>
          Generate tasks
        </button>
        <button onClick={onEval} disabled={job?.running}>
          Evaluate with Gemini
        </button>
        <a className="btn" href={EXPORT_URL}>
          Download dataset
        </a>
        <button className="danger" onClick={onReset}>
          Reset
        </button>
      </div>

      {job?.running && (
        <div className="progress">
          <div style={{ width: pct + '%' }} />
          <span>
            {job.done} of {job.total} answered
          </span>
        </div>
      )}
      {msg && <p className="msg">{msg}</p>}
    </section>
  );
}
