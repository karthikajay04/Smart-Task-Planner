# Smart Task Planner 📅

**Smart Task Planner** is an elegant, highly secure, and straightforward Windows desktop companion designed to make managing your daily workflow effortlessly minimal. Built natively with **Electron.js**, Vanilla Javascript, and pure CSS without bloat or external framework distractions.

---

## ✨ Features

- **Intuitive Timelines:** Tasks automatically group intelligently into **Due Today**, **Due Tomorrow**, and **Upcoming** depending on your set deadlines.
- **Interactive Calendar View:** A high-fidelity grid calendar allows you to seamlessly navigate and manage your tasks across specific dates.
- **Recurring & Daily Tasks:** Set up repeating tasks (every day, this week, etc.) and track your habits with the built-in Daily Progress Tracker.
- **System Tray Integration:** The app minimizes to the system tray, running quietly in the background for uninterrupted notifications. Includes a global `Ctrl+Shift+A` quick-add shortcut!
- **Morning Review Rollover:** Start your day right with an automated prompt to seamlessly roll over or manage uncompleted overdue tasks.
- **Analytics Dashboard:** Visualize your productivity with interactive charts detailing your task completion metrics and progress.
- **Always on Time:** Overdue tasks boldy highlight in red. Native Windows OS desktop notifications ensure you never miss a deadline.
- **Zero-Cloud, 100% Local:** All information saves instantly and securely exclusively onto your local hard drive (`tasks.json` in your AppData directory). No accounts, no subscriptions, no tracking.
- **Clean UI & Ergonomics:** A fast, responsive card-based layout featuring smooth micro-animations and a clutter-free sidebar navigation.
- **Enterprise-Grade Security:** Hardened with stringent Content Security Policies (CSP), `nodeIntegration` lockdowns, strict Context Isolation bridged IPCs, and completely sanitized HTML parsing against injection vulnerability vectors.

## 🚀 Getting Started

Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 1. Installation

Clone or download the project directory, then from the integrated terminal execute:

```bash
npm install
```

### 2. Development Mode

To run the application locally in development mode:

```bash
npm start
```

### 3. Packaging and Installing as a Native Windows App

To convert your project into a standard Windows application setup, follow these steps:

**Step A: Package the App**
Open your terminal inside the project directory and execute:
```bash
npm run build
```
*(Note: If you encounter a permission error on Windows, simply run your terminal as Administrator and try again.)*

**Step B: Permanent Setup on Windows**
1. Navigate to the newly created `dist/` folder in your project.
2. Locate the native application installer named `Smart Task Planner Setup 1.0.1.exe`.
3. Double-click the installer to automatically set up the application on your computer.

Now you can launch **Smart Task Planner** instantly from your Desktop, Taskbar, or Start Menu just like any other standard program on your computer! No terminals required.

## 📂 Project Structure

- `main.js`: The Electron Main Process. Governs OS notifications, System Tray, hidden window configurations, local filesystem manipulation (JSON), and application lifecycle.
- `preload.js`: Secure bridge. Funnels precisely specified commands between the visible window application and the native Node.js core.
- `index.html`: The markup scaffolding forming the App UI and handling the strict CSP header.
- `css/styles.css`: Complete styling variables for cards, dashboard, typography, and states. 
- `js/renderer.js`: Dynamic Front-End logic. Renders UI buckets conditionally, generates calendars and charts, handles interactive Modals, binds event listeners, and escapes HTML strings proactively.

## 📜 License

This project is licensed under the MIT License. Feel free to fork, adapt, use, and learn!
