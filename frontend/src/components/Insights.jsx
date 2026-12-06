const ORDER = { easy: 0, medium: 1, hard: 2 };
const QLABEL = { max: "Find highest", min: "Find lowest", count_above: "Count above line" };

function Bars({ title, rows }) {
  return (
    <div className="bars">
      <h3>{title}</h3>
      {rows.length === 0 ? (
        <p className="muted">No answers yet. Press Ask AI.</p>
      ) : (
        rows.map((r) => (
          <div className="bar-row" key={r.label}>
            <span className="bar-label">{r.label}</span>
            <div className="bar-track">
              <div className={"bar-fill" + (r.accuracy < 60 ? " low" : "")} style={{ width: r.accuracy + "%" }} />
            </div>
            <span className="bar-value">
              {r.accuracy}% <small>({r.correct}/{r.total})</small>
            </span>
          </div>
        ))
      )}
    </div>
  );
}

export default function Insights({ stats }) {
  if (!stats) return <p className="empty">Loading...</p>;
  const g = stats.generation;

  const byDifficulty = [...stats.byDifficulty]
    .sort((a, b) => ORDER[a.key] - ORDER[b.key])
    .map((r) => ({ ...r, label: r.key }));
  const byType = stats.byType.map((r) => ({ ...r, label: r.key }));
  const byQtype = stats.byQtype.map((r) => ({ ...r, label: QLABEL[r.key] || r.key }));

  return (
    <div>
      <div className="stats">
        <div>
          <b>{stats.totalTasks}</b>
          <span>verified tasks</span>
        </div>
        <div>
          <b>{g.rejected}</b>
          <span>rejected as invalid</span>
        </div>
        <div>
          <b>{g.duplicates}</b>
          <span>duplicates skipped</span>
        </div>
        <div>
          <b>{stats.overallAccuracy == null ? "-" : stats.overallAccuracy + "%"}</b>
          <span>Gemini accuracy ({stats.evaluated} answered)</span>
        </div>
      </div>

      <Bars title="Accuracy by difficulty" rows={byDifficulty} />
      <Bars title="Accuracy by chart type" rows={byType} />
      <Bars title="Accuracy by question type" rows={byQtype} />
      <p className="muted">Red bars are below 60%.</p>
    </div>
  );
}
