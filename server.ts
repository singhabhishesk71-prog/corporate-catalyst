import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("skillpath.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    name TEXT,
    career_goal TEXT,
    current_skills TEXT,
    language TEXT DEFAULT 'English'
  );

  CREATE TABLE IF NOT EXISTS learning_paths (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    description TEXT,
    modules TEXT, -- JSON string of modules
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    module_id TEXT,
    status TEXT, -- 'not_started', 'in_progress', 'completed'
    feedback TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/user/onboard", (req, res) => {
    const { email, name, careerGoal, currentSkills, language } = req.body;
    try {
      const stmt = db.prepare(`
        INSERT INTO users (email, name, career_goal, current_skills, language)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(email) DO UPDATE SET
          name = excluded.name,
          career_goal = excluded.career_goal,
          current_skills = excluded.current_skills,
          language = excluded.language
      `);
      const info = stmt.run(email, name, careerGoal, JSON.stringify(currentSkills), language);
      res.json({ success: true, userId: info.lastInsertRowid || 1 });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get("/api/user/:email", (req, res) => {
    const { email } = req.params;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  app.post("/api/path/save", (req, res) => {
    const { userId, title, description, modules } = req.body;
    const stmt = db.prepare("INSERT INTO learning_paths (user_id, title, description, modules) VALUES (?, ?, ?, ?)");
    const info = stmt.run(userId, title, description, JSON.stringify(modules));
    res.json({ success: true, pathId: info.lastInsertRowid });
  });

  app.get("/api/path/:userId", (req, res) => {
    const { userId } = req.params;
    const path = db.prepare("SELECT * FROM learning_paths WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").get(userId);
    res.json(path);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
