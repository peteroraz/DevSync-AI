import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("devsync.db");

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'active',
    sdlc_phase TEXT DEFAULT 'requirements',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo',
    priority TEXT DEFAULT 'medium',
    sdlc_phase TEXT DEFAULT 'requirements',
    assignee TEXT,
    due_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER,
    title TEXT NOT NULL,
    content TEXT,
    type TEXT, -- 'PRD', 'TechSpec', 'API', 'MeetingNotes'
    version INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
  );

  CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER,
    title TEXT NOT NULL,
    due_date DATE,
    completed BOOLEAN DEFAULT 0,
    FOREIGN KEY (project_id) REFERENCES projects(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Projects
  app.get("/api/projects", (req, res) => {
    const projects = db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
    res.json(projects);
  });

  app.post("/api/projects", (req, res) => {
    const { name, description, sdlc_phase } = req.body;
    const result = db.prepare("INSERT INTO projects (name, description, sdlc_phase) VALUES (?, ?, ?)").run(name, description, sdlc_phase || 'requirements');
    res.json({ id: result.lastInsertRowid });
  });

  app.patch("/api/projects/:id", (req, res) => {
    const { name, description, status, sdlc_phase } = req.body;
    const updates = [];
    const params = [];
    if (name) { updates.push("name = ?"); params.push(name); }
    if (description) { updates.push("description = ?"); params.push(description); }
    if (status) { updates.push("status = ?"); params.push(status); }
    if (sdlc_phase) { updates.push("sdlc_phase = ?"); params.push(sdlc_phase); }
    
    if (updates.length > 0) {
      params.push(req.params.id);
      db.prepare(`UPDATE projects SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    }
    res.json({ success: true });
  });

  app.get("/api/projects/:id", (req, res) => {
    const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(req.params.id);
    const tasks = db.prepare("SELECT * FROM tasks WHERE project_id = ?").all(req.params.id);
    const documents = db.prepare("SELECT * FROM documents WHERE project_id = ?").all(req.params.id);
    const milestones = db.prepare("SELECT * FROM milestones WHERE project_id = ?").all(req.params.id);
    res.json({ ...project, tasks, documents, milestones });
  });

  // Tasks
  app.get("/api/tasks", (req, res) => {
    const tasks = db.prepare("SELECT * FROM tasks").all();
    res.json(tasks);
  });

  app.post("/api/tasks", (req, res) => {
    const { project_id, title, description, status, priority, assignee, due_date, sdlc_phase } = req.body;
    const result = db.prepare(`
      INSERT INTO tasks (project_id, title, description, status, priority, assignee, due_date, sdlc_phase)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(project_id, title, description, status || 'todo', priority || 'medium', assignee, due_date, sdlc_phase || 'requirements');
    res.json({ id: result.lastInsertRowid });
  });

  app.patch("/api/tasks/:id", (req, res) => {
    const { status, title, description, priority, assignee, due_date, sdlc_phase } = req.body;
    const updates = [];
    const params = [];
    if (status) { updates.push("status = ?"); params.push(status); }
    if (title) { updates.push("title = ?"); params.push(title); }
    if (description) { updates.push("description = ?"); params.push(description); }
    if (priority) { updates.push("priority = ?"); params.push(priority); }
    if (assignee) { updates.push("assignee = ?"); params.push(assignee); }
    if (due_date) { updates.push("due_date = ?"); params.push(due_date); }
    if (sdlc_phase) { updates.push("sdlc_phase = ?"); params.push(sdlc_phase); }
    
    if (updates.length > 0) {
      params.push(req.params.id);
      db.prepare(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    }
    res.json({ success: true });
  });

  // Documents
  app.get("/api/documents", (req, res) => {
    const docs = db.prepare("SELECT * FROM documents").all();
    res.json(docs);
  });

  app.post("/api/documents", (req, res) => {
    const { project_id, title, content, type } = req.body;
    const result = db.prepare(`
      INSERT INTO documents (project_id, title, content, type)
      VALUES (?, ?, ?, ?)
    `).run(project_id, title, content, type);
    res.json({ id: result.lastInsertRowid });
  });

  app.patch("/api/documents/:id", (req, res) => {
    const { title, content } = req.body;
    db.prepare("UPDATE documents SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(title, content, req.params.id);
    res.json({ success: true });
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
