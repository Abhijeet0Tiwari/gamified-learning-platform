# Hackathon Pitch Guide: Gamified Learning Platform
**(Tailored for a C++ / Console Developer)**

Don't panic! You already know programming logic (loops, functions, classes, memory). Web development just uses different syntax and tools. This guide translates web concepts into C++ terms and gives you a script to present the project confidently.

## 1. The Technology Translation Guide

### **npm (Node Package Manager)**
* **C++ Equivalent:** `vcpkg`, `Conan`, or `CMake` + downloading libraries manually.
* **What it is:** It downloads and manages all third-party libraries (dependencies) for the project. When you run `npm install`, it reads the `package.json` file (like a `CMakeLists.txt`) and downloads libraries into a folder called `node_modules` (like your `/usr/local/lib`).

### **TypeScript (TS)**
* **C++ Equivalent:** C++ (Strongly typed).
* **What it is:** JavaScript is a dynamically typed scripting language. TypeScript adds "types" (like `int`, `string`, `struct`) to JavaScript. The browser can only read JavaScript, so TypeScript code is "compiled" (transpiled) into plain JavaScript before running.

### **React**
* **C++ Equivalent:** An object-oriented GUI framework like Qt or wxWidgets.
* **What it is:** A library for building user interfaces. Instead of writing one huge HTML file, you write reusable "Components" (think of them as C++ classes that output UI). A Button is a component. A Navbar is a component. They have properties (called `props` - like constructor arguments) and internal state (like member variables).

### **Next.js**
* **C++ Equivalent:** A full engine/framework (like Unreal Engine is to C++).
* **What it is:** React only handles the UI. Next.js is a framework wrapped around React. It handles routing (which URL shows which page) and allows you to run backend code (server-side) in the same project as your frontend code.

### **Prisma**
* **C++ Equivalent:** Database abstraction libraries like `sqlpp11` or using plain SQL queries.
* **What it is:** An ORM (Object-Relational Mapper). Instead of writing raw SQL strings (`SELECT * FROM users`), you define your database structure in a file (`prisma/schema.prisma`). Prisma generates strongly-typed functions you can call in your code (e.g., `db.user.findMany()`).

### **Zustand**
* **C++ Equivalent:** Global Singletons / Shared State Pointers.
* **What it is:** A tool we use to store global state. For example, if a user earns XP, we need the Navbar and the Dashboard to both know about it instantly without reloading the page.

---

## 2. Codebase Map (Directory Structure)

If the judges ask "How is the code structured?", here is your map:

* `src/app/`: **The Router.** Next.js uses file-based routing. Every folder here corresponds to a URL. E.g., `src/app/dashboard/page.tsx` is what you see when you visit `website.com/dashboard`.
* `src/components/`: **The Legos.** Reusable UI parts like Buttons, Progress Bars, and Modals. These are placed inside the pages.
* `src/lib/`: **The Core Logic.** Shared utility functions.
  * `db.ts`: Database connection setup.
  * `store.ts`: The global state (where we handle XP tracking and sound effects).
* `prisma/`: **The Database.**
  * `schema.prisma`: Defines our database tables (Users, Courses, Lessons, Quests). We are using SQLite for the hackathon so it's easy to run.
* `package.json`: The list of dependencies and scripts to run the app.

---

## 3. How the App Works (The "Architecture")

1. **Frontend (Browser):** Built with React Components. It calls the backend when it needs data.
2. **Backend (Next.js Server API):** Connects to the database and handles business logic (like checking if an answer is correct).
3. **Database (SQLite via Prisma):** Stores Users, Courses, and XP.

**Example Flow: User finishes a lesson:**
1. User clicks "Complete" (React component).
2. Frontend sends a request to the backend.
3. Backend checks the database, marks the lesson complete, calculates XP, and saves it (Prisma).
4. Backend replies "Success! 100 XP gained."
5. Frontend shows a confetti animation and updates the user's total XP on the screen.

---

## 4. Your Pitch / Talking Script

Here is a script you can use to explain the project. You don't need to read it word-for-word, but it hits all the key technical buzzwords correctly.

**Introduction:**
> "Hi judges. Our project is a Gamified Learning Platform. The goal was to combine the deep, structured learning of a platform like Coursera with the highly engaging, addictive gamification loops of Duolingo. We want users to learn hard topics but stay motivated through XP, streaks, and level-ups."

**The Tech Stack:**
> "On the technical side, we built this as a full-stack web application.
> * We used **Next.js** using the new App Router for both our frontend UI and our backend API routes.
> * The frontend is written in **React** and styled with **Tailwind CSS**.
> * We chose **TypeScript** across the entire stack for type safety, which significantly reduced bugs during the fast-paced hackathon.
> * For state management—like tracking live XP gains and triggering sound effects across different components—we used **Zustand**."

**The Database:**
> "For our data layer, we used an SQLite database managed by the **Prisma ORM**. Our schema is heavily relational. For instance, we have tables for `Users`, `Courses`, and `Lessons`, but we also tightly link those to gamification tables like `LessonProgress`, `Quests`, and `XpTransactions`. This architecture allows us to instantly query a user's mastery level and current streak."

**If they ask: "What was the hardest part?"**
> "One interesting challenge was handling the gamification logic efficiently. When a user completes a quiz, we don't just mark it complete. Our backend has to run through several checks: update their streak, check if they completed a daily quest, calculate bonus XP for 'Boss Battles', and determine if they leveled up. Making sure the frontend UI reacts instantly to all these backend changes—triggering modals, confetti, and sound effects—required careful state synchronization using our Zustand store."

**Closing:**
> "Ultimately, we built an architecture that is highly scalable and deeply engaging. Thank you, we'd be happy to show a quick demo or answer any technical questions about our component structure or database schema."

---

## 5. Quick Commands

If you need to show the app running locally on your laptop:
1. Open the terminal.
2. Run `npm install` (if it's the first time downloading the code).
3. Run `npx prisma generate` (sets up the database bindings).
4. Run `npm run dev` (starts the local server).
5. Open your web browser and go to `http://localhost:3000`.