# 🎮 SPCA TechQuiz — Retro Arcade Quiz Arena

[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![React](https://img.shields.io/badge/React-19.x-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescript.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-4.x-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**SPCA TechQuiz** is a premium, retro-futuristic arcade-themed technical quiz application. It features a fully-interactive terminal experience for participants and a real-time "Operator Mission Control" dashboard for administrators to orchestrate the quiz stages.

The app uses classic CRT scanlines, neon glowing aesthetics, nostalgic audio sound effects, and robust real-time synchronizations to simulate a retro mainframe environment.

---

## 🕹️ Key Features

### 1. Retro CRT Nostalgia & Theme
* **Scanline Overlay:** Toggleable CRT arcade monitor scanline animations and vignetting.
* **8-Bit Sound Engine:** Immersive audio feedback for UI selections, stage unlocks, answers, errors, and wins.
* **Cyberpunk UI Components:** Glow effects, neon borders, retro status pills, and geometric arcade-styled layout elements.

### 2. Multi-Stage Quiz Progression
The quiz structure consists of three challenging stages, configured to filter participants progressively:
* **Stage 1: System Boot (Core Architecture)**
  * *Rules:* Standard quiz mode. Top 30 operators advance.
  * *Points:* +1 per correct answer, 0 negative marks.
* **Stage 2: Speed Run (Time-Attack Matrix)**
  * *Rules:* Time-attack mode (20.0 seconds limit per question). Top 15 operators advance.
  * *Points:* +1 per correct answer, 0 negative marks.
* **Stage 3: Final Boss (Mainframe Overload)**
  * *Rules:* Final boss arena. Top 3 podium victors crowned.
  * *Points:* +2 per correct answer, **-1** per incorrect answer.

### 3. Operator Mission Control (Admin Dashboard)
* **Live Controller:** Manage room status (open/locked), transition through quiz stages (Lobby ➡️ Stage 1 ➡️ Stage 2 ➡️ Stage 3 ➡️ Winners Podium).
* **Participant Monitor:** Real-time visibility into operator connection states, live quiz progress, scores, and active strike violations.
* **Database Editor:** Customize stage configurations, edit questions/options/explanations, and manage participant entries.
* **Interactive Leaderboard:** Instantaneous ranking recalculations and a dedicated retro Arcade Podium for the top 3 winners.

### 4. Anti-Cheat / Proctoring Guard
* **Fullscreen Enforcement:** Prompts users to return to fullscreen if they exit the window.
* **Tab Switch & Window Blur Detection:** Automatically logs security violations if a participant navigates away from the quiz page.
* **Violation Strikes System:** Displays warning screens upon violations, accumulating strikes up to a configurable maximum limit.
* **Question Randomization:** Scrambles questions dynamically to ensure uniqueness across adjacent terminals.

### 5. Realtime Local Synchronization
* Powered by the **HTML5 `BroadcastChannel` API**, allowing seamless, instant synchronization between participant tabs and the operator control board running on the same local environment.

---

## 🛠️ Technology Stack

* **Frontend Framework:** React 19
* **Language:** TypeScript
* **Styling:** Tailwind CSS v4
* **Icons:** Lucide React
* **Motion & Animations:** Motion (Framer Motion)
* **Realtime Sync:** Supabase Realtime (with local `BroadcastChannel` fallback)
* **Development Server:** Vite

---

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation
1. Clone the repository or navigate to the folder.
2. Install the package dependencies:
   ```bash
   npm install
   # or
   bun install
   ```

### Running Locally
To launch the developer server locally:
```bash
npm run dev
# or
bun run dev
```
Once started, the application will be hosted at `http://localhost:3000`.

### Operator authentication

The operator console uses Supabase Auth (`signInWithPassword`). Create the admin user in your Supabase project; no admin password is hard-coded in the frontend.

---

## 📁 Project Structure

```text
├── assets/                  # Public asset vectors & files
├── src/
│   ├── components/          # Reusable UI widgets (NeonTimer, HudBar, ProctoringGuard)
│   ├── lib/                 # Core utilities (Audio engine, State stores, Route guards)
│   ├── routes/              # Client routes
│   │   ├── admin/           # Operator screens (Dashboard, Live view, Winners)
│   │   └── (participants)   # Participant views (Join, Stage1, Stage2, Stage3)
│   ├── types.ts             # TypeScript definitions
│   ├── main.tsx             # Entrypoint
│   └── App.tsx              # Shell component and router
├── package.json             # Build configurations & dependencies
├── vite.config.ts           # Vite compile parameters
└── tsconfig.json            # TypeScript setup
```

---

## 🛡️ License

Private template application built for retro technical presentations.
"# working_TQ" 
