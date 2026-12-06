const fs = require('fs');
const path = require('path');
const Task = require('../models/Task');
const py = require('./pythonClient');

const UPLOADS = path.join(__dirname, '..', 'uploads');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


const state = { running: false, done: 0, total: 0, failed: 0, lastError: null };
exports.state = state;

exports.start = async (limit = 1000) => {
  if (state.running) return false;
  const tasks = await Task.find({ 'results.0': { $exists: false } }).limit(limit);
  Object.assign(state, { running: true, done: 0, total: tasks.length, failed: 0, lastError: null });

  (async () => {
    for (const t of tasks) {
      try {
        const img = fs.readFileSync(path.join(UPLOADS, t.imageFile)).toString('base64');
        const out = await py.evaluate(img, t.question, t.qtype);
        t.results.push({
          model: out.model,
          raw: out.raw,
          answer: out.answer,
          correct: out.answer === t.groundTruth,
        });
        await t.save();
      } catch (e) {
        const msg = String(e.response?.data?.detail || e.message);
        state.failed += 1;
        state.lastError = msg.slice(0, 250);
        if (msg.includes('PerDay')) {
          state.done += 1;
          break; 
        }
      }
      state.done += 1;
      await sleep(Number(process.env.EVAL_DELAY_MS || 4000));
    }
    state.running = false;
  })();
  return true;
};
