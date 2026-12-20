# 👑 CodeThrone - Your Coder Army

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen.svg?style=for-the-badge&logo=render)](https://codestar-fullstack.onrender.com/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-blue.svg?style=for-the-badge&logo=github)](https://github.com/aakashc23/LeetcodeClone)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2.svg?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/aakash-chaurasia-95)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

Welcome to **CodeThrone**, a comprehensive full-stack competitive programming platform designed to enhance coding skills, collaboration, and learning through interactive contests, discussions, and real-time chat features. Built with modern web technologies, CodeThrone follows industry best practices for scalability, maintainability, and exceptional user experience.

---

## 🔗 Links
- **Live Application:** [https://codestar-fullstack.onrender.com/](https://codestar-fullstack.onrender.com/)
- **Repository:** [https://github.com/aakashc23/LeetcodeClone](https://github.com/aakashc23/LeetcodeClone)
- **Developer LinkedIn:** [Aakash Chaurasia](https://www.linkedin.com/in/aakash-chaurasia-95)

---

## 📖 Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Technologies Used](#technologies-used)
- [Setup & Installation](#setup--installation)
- [Usage Guide](#usage-guide)
- [System Architecture](#system-architecture)
- [Contributing](#contributing)
- [License](#license)

---

## 🎯 Overview
**CodeThrone** is a full-stack web application that brings together competitive programming, collaborative problem-solving, and social interaction. Users can participate in coding contests, discuss optimal solutions, chat in real-time, and track their algorithmic progress. The platform is ideal for students, professionals, and coding enthusiasts looking to improve their problem-solving skills and connect with a global community.

---

## ✨ Features
- **💻 Problem Playground:** Practice problems with a built-in code editor supporting C, C++, Java, and Python.
- **🏆 Coding Contests:** Participate in timed contests, solve algorithmic problems, and climb the global leaderboards.
- **🤖 AI Analysis & Auto-Heal:** Integrated AI features to assist in learning, including an automated Problem of the Day (POTD) system.
- **💡 Guarded Smart Hints:** While you code, an AI mentor reads your *current* code and gives tailored hints (Nudge → Technique → Idea). The model never sees the reference solution or hidden tests, and replies containing code are rejected server-side. Needs `GEMINI_API_KEY` on the backend (falls back to built-in code analysis without it).
- **📹 Live Meet (WebRTC):** `/meet` offers (1) **Random Match** – Omegle-style pairing with a random coder, camera + screen sharing, a random problem, shared scratchpad and chat; (2) **Interview Room** – an interviewer creates a room code and sees every candidate's shared screen live. Optional `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` env vars on the backend improve connectivity behind strict NATs.
- **💬 Discussion Forums:** Engage in topic-based discussions, share insights, and ask architectural questions.
- **⚡ Real-Time Chat:** Communicate instantly with other users in chat rooms and via direct messages.
- **📈 User Profiles:** Track achievements, submission history, and personal growth metrics.
- **🛡️ Admin Dashboard:** Comprehensive dashboard to manage contests, users, problems, and platform content.
- **🧑‍💻 Pro workspace:** code drafts autosave per problem and language, a **custom test input** that shows your output next to the expected output (computed from the reference solution, hidden tests are never used), private Markdown **notes** per problem, a favorite star, "Save to list", an optional solve timer, Prev/Next problem, and shortcuts (`Ctrl/Cmd + '` run, `Ctrl/Cmd + Enter` submit).
- **🗂️ Lists & study plans:** personal problem lists (private or shareable, "Save a copy" for others' public lists), Favorites, and curated study plans built from the problems in your database, with progress and "Day X of Y" when you enroll.
- **🧠 Review queue (spaced repetition):** solved problems come back after 1 → 3 → 7 → 16 → 35 → 90 → 180 days depending on how the re-solve went (Again / Hard / Good / Easy). Existing backlogs are spread so at most 5 new reviews become due per day.
- **🔔 Notifications, follows & feed:** in-app notifications for comments, `@mentions`, upvotes (grouped), new followers, contest rating changes and report outcomes; follow other coders and see their solves, posts, contest results and battle wins in a following feed.
- **🚩 Moderation:** report posts, comments or users; admins work through a Reports queue (dismiss, resolve, delete content, lock a thread) and reporters are notified.
- **⚙️ Settings & your data:** edit your profile, change username (once per 30 days) or password, set default language, editor font size, theme and notification preference, **download all your data** as JSON, or **delete your account** (personal content is removed and the record is anonymised so old games and contests stay intact).
- **🪪 Shareable stats card:** `GET /api/card/<username>.svg?theme=dark|light` renders an SVG you can embed in a GitHub README; the Share button on every profile gives you the Markdown/HTML snippet.

---

## 🛠️ Technologies Used

### Frontend
- **React.js (TypeScript)** - UI Library
- **Tailwind CSS** - Utility-first styling
- **Vite** - Lightning-fast build tool
- **Socket.io-client** - Real-time communication

### Backend
- **Node.js & Express.js** - Server framework
- **MongoDB & Mongoose** - NoSQL Database
- **Socket.io** - WebSocket implementation
- **Passport.js** - Authentication strategy
- **Judge0 API** - Secure code execution engine
- **Google Gemini API** - AI features integration

---

## 🏗️ Project Structure
\`\`\`text
root/
├── backend/         # Node.js Express backend, models, routes, services
├── client/          # Frontend source (React)
├── public/          # Static assets
├── server/          # Server entry point
├── src/             # Main frontend app (TypeScript, React)
│   ├── components/  # Reusable UI components
│   ├── config/      # API configuration
│   ├── contexts/    # React context providers
│   ├── pages/       # Application pages (Home, Contest, Chat, etc.)
│   └── utils/       # Utility functions
├── build.sh         # CI/CD Build script
├── start.sh         # Production start script
├── package.json     # Project dependencies
└── vite.config.ts   # Vite configuration
\`\`\`

---

## 🚀 Setup & Installation

### 1. Clone the Repository
\`\`\`bash
git clone https://github.com/aakashc23/LeetcodeClone.git
cd LeetcodeClone
\`\`\`

### 2. Install Dependencies
Install dependencies for both the backend and frontend:
\`\`\`bash
# Backend
cd backend
npm install

# Frontend
cd ../
npm install
\`\`\`

### 3. Environment Variables
Create a \`.env\` file in the root directory (\`/LeetcodeClone\`) and populate it with the required keys:

\`\`\`env
# Database
MONGODB_URI=your_mongodb_connection_string

# Authentication
JWT_SECRET=your_jwt_secret
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# AI & Code Execution APIs
GEMINI_API_KEY=your_gemini_api_key
VITE_GEMINI_API_KEY=your_gemini_api_key
JUDGE0_API_KEY_1=your_judge0_key_1
JUDGE0_API_KEY=your_judge0_key

# Server Config
PORT=5000
NODE_ENV=development
\`\`\`

### 4. Run the Application locally
You can start both servers simultaneously in development mode:
\`\`\`bash
# Start backend
cd backend
npm run dev

# Start frontend (in a new terminal)
cd ..
npm run dev
\`\`\`

---

## 📚 Usage Guide
- **Contests:** Navigate to the Contest page to join ongoing or upcoming contests. Problems are displayed with a timer and a live leaderboard.
- **Playground:** Use the Playground for practicing problems, testing code against sample inputs, and submitting solutions for verification.
- **Chat:** Access chat rooms for real-time communication with the community.
- **Admin:** Admins have exclusive access to a robust dashboard for managing platform content (e.g., creating new problems, setting up contests).

---

## 🏛️ System Architecture
![System Architecture](./system-architecture.png)

---

## 🤝 Contributing
Contributions are highly appreciated! Whether it's reporting a bug, proposing a feature, or submitting a pull request, your help makes CodeThrone better.
- Please read the [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md) for contribution guidelines.
- **Architecture Documentation:** [Overleaf Document](https://www.overleaf.com/project/6887866a503f301b8803b6ff)

---

## 📄 License
This project is licensed under the MIT License.

---

## 📬 Contact & Support
Developed by **[Aakash Chaurasia](https://www.linkedin.com/in/aakash-chaurasia-95)**.  
For questions, suggestions, or support, please open an issue in the GitHub repository or reach out via LinkedIn.

---
*Thank you for being a part of Building Wonders!*

## 🧪 Demo data

**Easiest way on a deployed site:** sign in as an admin and open the Admin Dashboard, Overview tab, **Demo data** card. "Load demo data" seeds everything through the running server and shows the demo logins and problem links; "Remove demo data" deletes only the demo records again. This web path does **not** create the `demo_admin` account: demo problems, announcements, contests and discussion threads are owned by the admin who clicked the button. Demo accounts use the public password `Demo@123`, so remove the demo data after testing.

From the command line you can also populate a database with a full demo community: 59 demo users plus a demo admin (beginners to grandmasters, ~7,900 submissions spread over six months so profile heatmaps and rating graphs look real), 40 problems (code templates in 4 languages, hidden tests and editorials), "Approaches & Insights" threads for every problem plus 56 community posts (interview experiences, roadmaps, questions, bug reports and feedback; ~500 comments in all), 12 past rated contests with full standings, 1 live and 2 upcoming contests, ~270 finished 1v1 games and ~170 Rapid Fire games, 5 chat rooms with ~180 messages, 12 public and private problem lists, follows and notifications, 6 announcements, a week of Problem of the Day history and a Redeem store:

```bash
cd backend
npm run seed             # create/update demo data (idempotent, safe to re-run)
node seed.js --reset     # remove only the demo records, then re-seed
```

Uses `MONGODB_URI` (default `mongodb://localhost:27017/codearena`). It never drops collections, and refuses to run when `NODE_ENV=production` unless `--force` is passed. Everything is flagged (`@demo.codethrone.dev` emails, problems 9001-9020, `isDemo: true`), so removing demo data deletes only demo records. The generator is deterministic, so re-running does not duplicate anything.

Logins: `admin@demo.codethrone.dev` / `Admin@123` (admin, CLI only) and, with password `Demo@123`, any demo user, for example `ananya_gm@demo.codethrone.dev` (top rated), `vikram_cp@`, `aakash@`, `priya@`, `rahul@`, `sneha@`, `meera_nair@` (beginner) `@demo.codethrone.dev`. The seed script prints the full list.
