# 💚 WellnessTracker — HC-E01 Personal Health Habit Tracker

> **Hackathon Submission · Group of Institutions, Indore**
> Problem Statement HC-E01 · Healthcare Track

A mobile-first personal health habit tracker that helps students and young adults build consistent daily wellness habits. No login. No backend. Data persists in your browser.

---

## 🚀 Live Demo

> **Deployed on Vercel:** https://your-app.vercel.app  *(replace after deployment)*

---

## 📸 Screenshots

| Check-in Screen | Streak Calendar | Weekly Chart | Weekly Tip |
|---|---|---|---|
| *(add screenshot)* | *(add screenshot)* | *(add screenshot)* | *(add screenshot)* |

---

## ✨ Features

| Feature | Details |
|---|---|
| **6 Habit Categories** | Hydration, Sleep, Activity, Meals, Screen Break, Stress Relief |
| **Personalised Targets** | Set your own daily goal for each numeric habit |
| **Daily Wellness Score** | 0–100 calculated per formula below |
| **Score Ring** | Animated circular progress ring on the main screen |
| **7-Day Streak Calendar** | Colour-coded: 🟢 ≥75% · 🟡 40–74% · 🔴 <40% · ⬜ No data |
| **Weekly Trend Charts** | Overall score line chart + per-habit bar + individual line charts |
| **Personalised Tip** | Rule-based lookup identifies your weakest habit and shows a targeted tip |
| **LocalStorage Persistence** | All data persists in the browser — no account needed |
| **Mobile-First Design** | Built and optimised for 375–430 px viewports |

---

## 🧮 Wellness Score Calculation

Each of the **6 habits contributes equally** (100 ÷ 6 ≈ 16.67 points max).

```
// Documented in App.jsx: calcScore()

function calcScore(habits, targets) {
  const weight = 100 / HABITS.length;   // 16.67 per habit
  return Math.round(
    HABITS.reduce((sum, { key, type }) => {
      if (type === "boolean")
        return sum + (habits[key] ? weight : 0);          // Done = full, else 0

      const ratio = Math.min(1, (habits[key] || 0) / (targets[key] || 1));
      return sum + ratio * weight;                         // Capped at 100%
    }, 0)
  );
}
```

**Score bands:**
- 🟢 **≥ 75** — Great Day
- 🟡 **40–74** — Keep Going
- 🔴 **< 40** — Needs Work

---

## 💾 LocalStorage Data Structure

```json
{
  "key": "wellnesstracker_v2",
  "value": {
    "targets": {
      "hydration": 8,
      "sleep": 8,
      "activity": 30,
      "meals": 3,
      "screenBreak": 1,
      "stress": 1
    },
    "todayHabits": {
      "hydration": 5,
      "sleep": 7,
      "activity": 20,
      "meals": 2,
      "screenBreak": true,
      "stress": false
    },
    "lastDate": "2025-01-15",
    "history": {
      "2025-01-14": {
        "habits": { "hydration": 6, "sleep": 7.5, "activity": 30, "meals": 3, "screenBreak": true, "stress": true },
        "targets": { "hydration": 8, "sleep": 8, "activity": 30, "meals": 3 },
        "score": 87
      }
    }
  }
}
```

---

## 🛠 Setup & Installation

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Steps

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/wellness-tracker.git
cd wellness-tracker

# 2. Install dependencies
npm install

# 3. Start development server
npm start          # or: npm run dev

# 4. Open in browser
# → http://localhost:5173
```

### Production Build

```bash
npm run build      # Creates /dist folder
npm run preview    # Preview production build locally
```

---

## 🌐 Deployment on Vercel

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Deploy
vercel

# Follow the prompts:
# Framework: Vite
# Build command: npm run build
# Output directory: dist
```

Or connect your GitHub repo directly at [vercel.com](https://vercel.com) for auto-deploy on every push.

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite |
| Charts | Recharts |
| Persistence | Browser LocalStorage (no backend) |
| Styling | Inline CSS + CSS-in-JS (no external CSS framework) |
| Fonts | DM Serif Display + DM Sans (Google Fonts) |
| Deployment | Vercel / Netlify / GitHub Pages |

---

## 📂 Project Structure

```
wellness-tracker/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.jsx      ← ReactDOM entry
    └── App.jsx       ← Entire app (single-file architecture)
```

---

## 📊 Data Sources Referenced

- WHO Physical Activity Guidelines — who.int
- ICMR Dietary Guidelines for Indians — icmr.gov.in
- National Health Programme stats — nhp.gov.in
- Default targets: 8 glasses water, 8 hrs sleep, 30 min activity, 3 healthy meals/day

---

## 👨‍💻 Team

Built for the Healthcare track (HC-E01) at Group of Institutions Hackathon, Indore.
