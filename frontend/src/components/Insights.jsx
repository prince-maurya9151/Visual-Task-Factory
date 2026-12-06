// import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// const ORDER = { easy: 0, medium: 1, hard: 2 };
// const QLABEL = { max: 'Find highest', min: 'Find lowest', count_above: 'Count above line' };

// function AccuracyChart({ title, data, note }) {
//   return (
//     <div className="card">
//       <h3>{title}</h3>
//       {note && <p className="note">{note}</p>}
//       {data.length === 0 ? (
//         <p className="empty">No results yet. Run an evaluation.</p>
//       ) : (
//         <ResponsiveContainer width="100%" height={220}>
//           <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
//             <CartesianGrid vertical={false} stroke="#e3e6e1" />
//             <XAxis dataKey="name" tick={{ fontSize: 12 }} />
//             <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
//             <Tooltip formatter={(v, _n, p) => [`${v}% (${p.payload.correct}/${p.payload.total})`, 'Accuracy']} />
//             <Bar dataKey="accuracy" radius={[3, 3, 0, 0]}>
//               {data.map((d) => (
//                 <Cell key={d.name} fill={d.accuracy < 60 ? '#c2410c' : '#0b7285'} />
//               ))}
//             </Bar>
//           </BarChart>
//         </ResponsiveContainer>
//       )}
//     </div>
//   );
// }

// export default function Insights({ stats }) {
//   if (!stats) return <p className="empty">Loading...</p>;
//   const g = stats.generation;

//   const diff = [...stats.byDifficulty]
//     .sort((a, b) => ORDER[a.key] - ORDER[b.key])
//     .map((d) => ({ ...d, name: d.key }));
//   const type = stats.byType.map((d) => ({ ...d, name: d.key }));
//   const qtype = stats.byQtype.map((d) => ({ ...d, name: QLABEL[d.key] || d.key }));

//   return (
//     <>
//       <div className="facts">
//         <div>
//           <b>{stats.totalTasks}</b>
//           <span>verified tasks</span>
//         </div>
//         <div>
//           <b>{g.rejected}</b>
//           <span>rejected as invalid</span>
//         </div>
//         <div>
//           <b>{g.duplicates}</b>
//           <span>duplicates skipped</span>
//         </div>
//         <div>
//           <b>{stats.overallAccuracy ?? '-'}{stats.overallAccuracy != null && '%'}</b>
//           <span>Gemini accuracy ({stats.evaluated} answered)</span>
//         </div>
//       </div>

//       <div className="grid">
//         <AccuracyChart title="Accuracy by difficulty" data={diff} note="Difficulty = number of items and similar colours." />
//         <AccuracyChart title="Accuracy by chart type" data={type} />
//         <AccuracyChart title="Accuracy by question type" data={qtype} note="Red bars are below 60%." />
//       </div>
//     </>
//   );
// }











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
