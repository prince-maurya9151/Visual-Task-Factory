import { useMemo, useState } from "react";
import { imageUrl } from "../api.js";

export default function Gallery({ tasks }) {
  const [type, setType] = useState("");
  const [onlyWrong, setOnlyWrong] = useState(false);

  const shown = useMemo(
    () =>
      tasks.filter(
        (t) => (!type || t.type === type) && (!onlyWrong || t.results.some((r) => !r.correct))
      ),
    [tasks, type, onlyWrong]
  );

  return (
    <div>
      <div className="filters">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Chart type">
          <option value="">All chart types</option>
          <option value="bar">Bar</option>
          <option value="pie">Pie</option>
          <option value="line">Line</option>
        </select>
        <label>
          <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
          Only wrong answers
        </label>
        <span className="muted">{shown.length} shown</span>
      </div>

      <div className="gallery">
        {shown.map((t) => {
          const r = t.results[0];
          return (
            <article key={t._id} className={"task " + (r ? (r.correct ? "ok" : "bad") : "")}>
              <img src={imageUrl(t.imageFile)} alt={t.question} loading="lazy" />
              <div className="tags">
                <span>{t.type}</span>
                <span>{t.difficulty}</span>
              </div>
              <p className="q">{t.question}</p>
              <dl>
                <dt>Correct answer</dt>
                <dd>{t.groundTruth}</dd>
                <dt>Gemini said</dt>
                <dd>{r ? `${r.answer} (${r.correct ? "correct" : "wrong"})` : "not asked yet"}</dd>
              </dl>
            </article>
          );
        })}
      </div>
    </div>
  );
}
