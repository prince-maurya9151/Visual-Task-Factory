const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Task = require('../models/Task');
const Run = require('../models/Run');
const py = require('../services/pythonClient');
const evalJob = require('../services/evalJob');

const router = express.Router();
const UPLOADS = path.join(__dirname, '..', 'uploads');


router.post('/tasks/generate', async (req, res) => {
  try {
    const count = Math.min(Number(req.body.count) || 30, 200);
    const { tasks, stats } = await py.generate(count);

    let saved = 0;
    let dbDuplicates = 0;
    for (const t of tasks) {
      const imageFile = `${crypto.randomUUID()}.png`;
      try {
        await Task.create({
          type: t.type,
          difficulty: t.difficulty,
          qtype: t.qtype,
          params: t.params,
          question: t.question,
          groundTruth: t.groundTruth,
          imageFile,
          imageSha: t.imageSha,
          fingerprint: t.fingerprint,
          verified: t.verified,
        });
        fs.writeFileSync(path.join(UPLOADS, imageFile), Buffer.from(t.image_b64, 'base64'));
        saved += 1;
      } catch (e) {
        if (e.code === 11000) dbDuplicates += 1; // same task already in DB
        else throw e;
      }
    }

    const run = await Run.create({
      requested: stats.requested,
      generated: saved,
      rejected: stats.rejected,
      duplicates: stats.duplicates + dbDuplicates,
      rejectReasons: stats.rejectReasons,
    });
    res.json(run);
  } catch (e) {
    res.status(500).json({ error: e.response?.data?.detail || e.message });
  }
});

// ---------- List tasks ----------
router.get('/tasks', async (req, res) => {
  const { type, difficulty, qtype } = req.query;
  const filter = {};
  if (type) filter.type = type;
  if (difficulty) filter.difficulty = difficulty;
  if (qtype) filter.qtype = qtype;
  const tasks = await Task.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json(tasks);
});

router.delete('/tasks', async (_req, res) => {
  await Task.deleteMany({});
  await Run.deleteMany({});
  for (const f of fs.readdirSync(UPLOADS)) if (f.endsWith('.png')) fs.unlinkSync(path.join(UPLOADS, f));
  res.json({ ok: true });
});

// ---------- Evaluation (runs in background, frontend polls) ----------
router.post('/eval/run', async (_req, res) => {
  const started = await evalJob.start();
  res.json({ started, state: evalJob.state });
});
router.get('/eval/status', (_req, res) => res.json(evalJob.state));

// ---------- 4. Stats ----------
const accuracyBy = (field) =>
  Task.aggregate([
    { $unwind: '$results' },
    {
      $group: {
        _id: '$' + field,
        total: { $sum: 1 },
        correct: { $sum: { $cond: ['$results.correct', 1, 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        key: '$_id',
        total: 1,
        correct: 1,
        accuracy: { $round: [{ $multiply: [{ $divide: ['$correct', '$total'] }, 100] }, 1] },
      },
    },
    { $sort: { key: 1 } },
  ]);

router.get('/stats', async (_req, res) => {
  const [byDifficulty, byType, byQtype, runs, totalTasks] = await Promise.all([
    accuracyBy('difficulty'),
    accuracyBy('type'),
    accuracyBy('qtype'),
    Run.aggregate([
      {
        $group: {
          _id: null,
          requested: { $sum: '$requested' },
          generated: { $sum: '$generated' },
          rejected: { $sum: '$rejected' },
          duplicates: { $sum: '$duplicates' },
        },
      },
    ]),
    Task.countDocuments(),
  ]);
  const evaluated = byType.reduce((a, b) => a + b.total, 0);
  const correct = byType.reduce((a, b) => a + b.correct, 0);
  res.json({
    totalTasks,
    evaluated,
    overallAccuracy: evaluated ? Math.round((correct / evaluated) * 1000) / 10 : null,
    generation: runs[0] || { requested: 0, generated: 0, rejected: 0, duplicates: 0 },
    byDifficulty,
    byType,
    byQtype,
  });
});

// ---------- Export dataset ----------
router.get('/export', async (_req, res) => {
  const tasks = await Task.find().lean();
  res.setHeader('Content-Disposition', 'attachment; filename=visual-tasks-dataset.json');
  res.json(tasks);
});

module.exports = router;
