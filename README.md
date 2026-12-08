# Visual Task Factory

A full-stack automated evaluation system that generates synthetic visual tasks with 100% verified ground-truth answers, validates them against ambiguity, benchmarks Google Gemini vision models, and pinpoints exactly where the AI succeeds or struggles.

**Built by Team KALAKAR** · _Priyanshi Sahu, Prince Maurya, Pawan Kumar Yadav_  
📍 **BBD NIIT, Lucknow**

## 🎯 The Problem

Modern AI models can describe images, read charts, and answer visual questions—**but how accurately do they truly understand what they see?**

To measure visual reasoning reliably, we need large datasets of visual questions with **100% certain ground-truth answers**:

- **Manual creation** by humans is slow, expensive, and prone to fatigue errors.
- **Using another AI** to label answers introduces hallucination and circular bias.

**The Challenge:** Build an automated pipeline that generates diverse visual tasks alongside independently verified ground-truth answers, then uses them to benchmark AI vision models.

> **Example:** Generate a bar chart with known data values, ask an AI model to identify the tallest bar, and programmatically verify whether its response matches the underlying data.

---

## 💡 Our Solution in One Minute

Our core philosophy is **Data-First Generation**: _we create the structured data first, compute the exact answer mathematically, and then render the image._

Because we control the underlying numbers (e.g., `A=45, B=82, C=31, D=67`), we already know with 100% certainty that **B** is the tallest bar—**zero human labeling and zero AI guessing required.**

```text
[Random Seed & Data] ──▶ [Draw Chart (Matplotlib)] ──▶ [Compute Ground Truth]
                                                               │
[Insights Dashboard] ◀── [Compare & Score] ◀── [Ask Gemini] ◀── [5-Step Validator]
```

---

## ✨ Key Features

- **Multi-Chart Generation:** Programmatically renders **Bar**, **Pie**, and **Line** charts using `matplotlib`.
- **Diverse Question Types:** Evaluates models on _finding the maximum_, _finding the minimum_, and _counting values above a red threshold line_.
- **3 Difficulty Tiers:** Scales complexity across **Easy**, **Medium**, and **Hard** (more data points + monochromatic/similar color palettes on Hard).
- **Strict 5-Step Validation:** Automatically rejects ambiguous, malformed, or non-reproducible tasks and tracks rejection metrics.
- **Deterministic Reproducibility:** Passing the same random seed guarantees byte-for-byte identical images and answers.
- **Smart Model Fallback:** Automatically switches to backup Gemini models if the primary model hits its daily free-tier quota.
- **Background Evaluation Engine:** Evaluates tasks asynchronously with live frontend progress bars and rate-limit protection.
- **Diagnostic Dashboard:** Visualizes AI accuracy broken down by difficulty, chart type, and question type (highlighting weak spots in red).
- **Interactive Task Gallery:** Inspect individual charts, ground-truth answers, and AI predictions—complete with an _"Only wrong answers"_ failure filter.
- **One-Click JSON Export:** Download the entire verified dataset and evaluation results for external benchmarking.

---

## ⚙️ How It Works

1. **Generate:** The user specifies a batch size (e.g., `30`) and clicks **Generate Task**. React sends the request to Node.js, which orchestrates the Python FastAPI service. Python cycles through chart types and difficulty levels, generates seeded random data, renders the chart, and computes the exact ground truth directly from the raw numbers.
2. **Validate:** Every generated task passes through our validation pipeline (`validators.py`). Ambiguous or invalid tasks are discarded and logged; clean tasks are returned to Node.js.
3. **Store:** Node.js saves the PNG image to `backend/uploads/` and stores metadata in MongoDB. A SHA-1 fingerprint prevents duplicate tasks from ever being saved.
4. **Ask the AI:** Clicking **Ask AI** triggers an asynchronous background job in Node.js. Unanswered tasks (image + prompt) are sent to Python, forwarded to Gemini, normalized into a clean letter/number, and graded (`correct: true/false`) against the ground truth.
5. **Analyse:** The React dashboard aggregates MongoDB statistics to display accuracy across multiple dimensions. Bars drop to **red** whenever accuracy falls below **60%**.

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite, Custom CSS
- **Backend:** Node.js, Express.js, Mongoose
- **Database:** MongoDB (MongoDB Atlas)
- **AI & Graphics Microservice:** Python 3.10+, FastAPI, Uvicorn, Matplotlib, `google-genai`
- **Vision LLM:** Google Gemini (`gemini-3.6-flash-lite`,`gemini-2.5-flash-lite`, `gemini-2.5-flash`)

## 🎲 Task Variation Matrix

To ensure a rigorous benchmark, tasks are evenly cycled across combinations of chart types, difficulties, and visual styles:

| Dimension          | Variations                                                                               |
| :----------------- | :--------------------------------------------------------------------------------------- |
| **Chart Type**     | `bar`, `pie`, `line`                                                                     |
| **Difficulty**     | `easy`, `medium`, `hard`                                                                 |
| **Question Type**  | `max` (highest value), `min` (lowest value), `count_above` (items above red dashed line) |
| **Data Values**    | Randomized unique integers generated per task                                            |
| **Visual Styling** | Dynamic color palettes, toggled gridlines, randomized titles, rotated pie start angles   |
| **Seed**           | Unique integer seed per task ensuring 100% deterministic reproduction                    |

### Item Density by Difficulty

| Chart Type     |   Easy   |  Medium  |   Hard    |
| :------------- | :------: | :------: | :-------: |
| **Bar Chart**  |  4 bars  |  7 bars  |  12 bars  |
| **Pie Chart**  | 4 slices | 6 slices | 9 slices  |
| **Line Chart** | 5 points | 8 points | 12 points |

> **Hard Mode Visual Trap:** At `hard` difficulty, charts use monochromatic shades of a single hue, testing whether the AI can accurately trace labels and heights without relying on high-contrast color cues.

---

## 🛡️ Validation & Reliability

Every generated task must pass **5 strict validation gates** in `python-services/validators.py` before entering the database:

1. **Image Sanity:** Confirms the rendered output is a non-corrupted PNG file within expected byte size bounds.
2. **Structural Integrity:** Verifies that all category labels are unique and match the exact length of the data array.
3. **Zero-Ambiguity Margin:**
   - For **Highest (`max`)**: Top two values must differ by at least `3` units.
   - For **Lowest (`min`)**: Bottom two values must differ by at least `3` units.
   - For **Count Above (`count_above`)**: No data value may lie within `±3` units of the red threshold line (preventing borderline visual guesses).
4. **Independent Re-Derivation:** Re-calculates the answer from the raw parameter array and asserts an exact match with the stored `groundTruth`.
5. **Byte-Level Repeatability:** Re-renders the chart using the same seed and verifies that the resulting image bytes and answer are 100% identical.

- **Duplicate Prevention:** A `SHA-1` fingerprint (hashed from chart type, question type, values, and threshold) blocks duplicates both within the active batch and via a unique index in MongoDB. Rejected tasks are tracked and displayed on the dashboard.

---

## 🤖 Evaluation with Gemini

- **Deterministic Prompting:** Images and questions are sent to Gemini with `temperature = 0` and strict instructions to reply with _only_ a single letter or number.
- **Response Normalization:** A regex cleaner strips whitespace, punctuation, or conversational filler to extract the core prediction.
- **Quota & Rate-Limit Resilience:**
  - Automatic backoff/retry on per-minute rate limits (`429`).
  - Automatic fallback to the next model in `GEMINI_MODELS` if daily quota is exhausted.
- **Resumable Background Queue:** Node.js processes tasks asynchronously with a configurable delay (`EVAL_DELAY_MS`). Only unevaluated tasks are queued, meaning interrupted runs can be safely resumed anytime.

---

### `runs` Collection

Tracks batch generation health (`requested`, `generated`, `rejected`, `duplicates`, `rejectReasons`) to power rejection analytics.

---

## 🔌 API Reference

### Node.js Backend (`https://visual-task-factory-1.onrender.com/api`)

| Method   | Endpoint          | Description                                                                      |
| :------- | :---------------- | :------------------------------------------------------------------------------- |
| `POST`   | `/tasks/generate` | Body: `{ "count": 10 }`. Generates, validates, and stores a batch of tasks.      |
| `GET`    | `/tasks`          | Lists stored tasks. Supports query filters: `?type=`, `?difficulty=`, `?qtype=`. |
| `DELETE` | `/tasks`          | Wipes all tasks, run logs, and uploaded chart images.                            |
| `POST`   | `/eval/run`       | Starts the background Gemini evaluation job.                                     |
| `GET`    | `/eval/status`    | Returns live progress: `{ running, done, total, failed, lastError }`.            |
| `GET`    | `/stats`          | Returns overall accuracy, rejection counts, and dimensional breakdowns.          |
| `GET`    | `/export`         | Downloads the complete dataset and AI responses as a `.json` file.               |

### Python Microservice (`https://visual-task-factory-lirk.onrender.com`)

| Method | Endpoint    | Description                                                           |
| :----- | :---------- | :-------------------------------------------------------------------- |
| `GET`  | `/health`   | Service health check.                                                 |
| `POST` | `/generate` | Generates and validates visual tasks from seeds.                      |
| `POST` | `/evaluate` | Sends a single image + question to Gemini and returns cleaned output. |

---

## 🚀 Setup & Run Guide

### Prerequisites

- **Node.js** `v18+`
- **Python** `v3.10+`
- **MongoDB** (Local instance or free MongoDB Atlas cluster)
- **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)

> **Recommended Startup Order:** `MongoDB` ➔ `Python Service` ➔ `Node Backend` ➔ `React Frontend`

### 1. Start the Python Service (Port `8000`)

```bash
cd python-services
python -m venv venv

# Activate virtual environment:
venv\Scripts\activate          # Windows

pip install -r requirements.txt

```

Configure `python-services/.env`:

Run the server:

```bash
uvicorn main:app --port 8000 --reload
```

### 2. Start the Node.js Backend (Port `5000`)

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb:mongodb+srv://princemaurya9123_db_user:6W7GEo6yQ1zi9L5t@cluster0.pkrfr7p.mongodb.net/
PYTHON_URL=https://visual-task-factory-lirk.onrender.com
EVAL_DELAY_MS=4000
```

Run the server:

```bash
npm run dev
```

### 3. Start the React Frontend (Port `5173`)

```bash
cd frontend
npm install
npm run dev
```

**[http://localhost:5173](http://localhost:5173)**
\*\* Live Link: https://visual-task-factory-eta.vercel.app/

---

## 🖥️ How to Use the Dashboard

1. **Generate Tasks:** Enter a task count (`1` to `50`—start with `10` to conserve free-tier API quota) and click **Generate Task**. Check the status bar to see saved vs. rejected counts.
2. **Run AI Evaluation:** Click **Ask AI** to start benchmarking Gemini. Watch the live progress bar as answers stream in.
3. **Analyze Weaknesses:** Switch to the **Insights** tab to inspect accuracy across difficulty tiers, chart types, and question types.
4. **Inspect Failures:** Open the **Tasks** gallery tab to view every chart side-by-side with the Ground Truth and Gemini's prediction. Toggle **Only wrong answers** to debug AI mistakes.
5. **Export or Reset:** Click **Download Data** to export the JSON dataset, or **Reset** to clear the database for a fresh run.

---

## 🏆 Mapping to Judging Criteria

| Judging Criteria               | Weight  | How Visual Task Factory Delivers                                                                                                |
| :----------------------------- | :-----: | :------------------------------------------------------------------------------------------------------------------------------ |
| **Working Implementation**     | **25%** | Complete end-to-end pipeline: generation, validation, persistence, async AI evaluation, analytics, and JSON export.             |
| **Accuracy & Validation**      | **25%** | 5-gate validation engine, SHA-1 deduplication, mathematical ground truth from raw data, and transparent rejection tracking.     |
| **Meaningful Variation**       | **20%** | 3 chart types × 3 difficulty tiers × 3 question types, randomized data, dynamic styling, and monochromatic hard modes.          |
| **Originality & Engineering**  | **15%** | Data-first synthesis, byte-level seed reproducibility checks, multi-model quota fallback, and decoupled 3-service architecture. |
| **Practical Impact & Clarity** | **15%** | Diagnostic dashboard pinpoints exact AI failure modes, paired with reusable JSON exports and clear documentation.               |

---

## 🔮 Limitations & Future Work

- **Expanding Visual Domains:** Currently supports bar, pie, and line charts. Modular architecture allows easily adding scatter plots, data tables, shape counting, analog clocks, and maps inside `python-services/generators/`.
- **Multi-Model Benchmarking:** Currently wired to Google Gemini; `evaluator.py` can be extended to benchmark OpenAI GPT-4o, Claude 3.5 Sonnet, and open-source VLMs side-by-side.
- **Free-Tier Rate Limits:** Large evaluation batches require a paid API tier or multiple fallback keys due to daily free quota caps.
- **Richer Answer Formats:** Currently evaluates exact single-letter or numeric responses; adding LLM-as-a-judge or tolerance matching would enable open-ended visual reasoning tasks.
- **Access Controls:** Adding authentication and role-based access before public deployment so the **Reset** button cannot wipe shared datasets.

---
