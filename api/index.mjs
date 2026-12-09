// server/vercel.ts
import express from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
var MemStorage = class {
  users;
  feedbacks;
  moodEntries;
  breathingActivities;
  currentUserId;
  currentFeedbackId;
  currentMoodEntryId;
  currentBreathingActivityId;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.feedbacks = /* @__PURE__ */ new Map();
    this.moodEntries = /* @__PURE__ */ new Map();
    this.breathingActivities = /* @__PURE__ */ new Map();
    this.currentUserId = 1;
    this.currentFeedbackId = 1;
    this.currentMoodEntryId = 1;
    this.currentBreathingActivityId = 1;
  }
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async createUser(insertUser) {
    const id = this.currentUserId++;
    const user = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  async createFeedback(insertFeedback) {
    const id = this.currentFeedbackId++;
    const feedback = {
      id,
      content: insertFeedback.content ?? null,
      rating: insertFeedback.rating,
      mood: insertFeedback.mood ?? null,
      metadata: insertFeedback.metadata ?? null,
      timestamp: /* @__PURE__ */ new Date()
    };
    this.feedbacks.set(id, feedback);
    return feedback;
  }
  async getFeedbacks() {
    return Array.from(this.feedbacks.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }
  async createMoodEntry(insertMoodEntry) {
    const id = this.currentMoodEntryId++;
    const moodEntry = {
      id,
      mood: insertMoodEntry.mood,
      notes: insertMoodEntry.notes ?? null,
      timestamp: /* @__PURE__ */ new Date()
    };
    this.moodEntries.set(id, moodEntry);
    return moodEntry;
  }
  async getMoodEntries() {
    return Array.from(this.moodEntries.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }
  async createBreathingActivity(insertActivity) {
    const id = this.currentBreathingActivityId++;
    const activity = {
      id,
      duration: insertActivity.duration,
      completed: insertActivity.completed ?? 0,
      timestamp: /* @__PURE__ */ new Date()
    };
    this.breathingActivities.set(id, activity);
    return activity;
  }
  async getBreathingActivities() {
    return Array.from(this.breathingActivities.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }
};
var storage = new MemStorage();

// shared/schema.ts
import { pgTable, text, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull()
});
var feedbacks = pgTable("feedbacks", {
  id: serial("id").primaryKey(),
  content: text("content"),
  rating: integer("rating").notNull(),
  mood: text("mood"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  metadata: jsonb("metadata")
});
var moodEntries = pgTable("mood_entries", {
  id: serial("id").primaryKey(),
  mood: text("mood").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  notes: text("notes")
});
var breathingActivities = pgTable("breathing_activities", {
  id: serial("id").primaryKey(),
  duration: integer("duration").notNull(),
  // in seconds
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  completed: integer("completed").notNull().default(0)
  // boolean as integer
});
var insertFeedbackSchema = createInsertSchema(feedbacks).omit({
  id: true,
  timestamp: true
});
var insertMoodEntrySchema = createInsertSchema(moodEntries).omit({
  id: true,
  timestamp: true
});
var insertBreathingActivitySchema = createInsertSchema(breathingActivities).omit({
  id: true,
  timestamp: true
});
var insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true
});

// server/routes.ts
async function registerRoutes(app2) {
  app2.post("/api/feedback", async (req, res) => {
    try {
      const validatedData = insertFeedbackSchema.parse(req.body);
      const feedback = await storage.createFeedback(validatedData);
      res.json(feedback);
    } catch (error) {
      res.status(400).json({ error: "Invalid feedback data" });
    }
  });
  app2.get("/api/feedback", async (req, res) => {
    try {
      const feedbacks2 = await storage.getFeedbacks();
      res.json(feedbacks2);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch feedbacks" });
    }
  });
  app2.post("/api/mood", async (req, res) => {
    try {
      const validatedData = insertMoodEntrySchema.parse(req.body);
      const moodEntry = await storage.createMoodEntry(validatedData);
      res.json(moodEntry);
    } catch (error) {
      res.status(400).json({ error: "Invalid mood data" });
    }
  });
  app2.get("/api/mood", async (req, res) => {
    try {
      const moodEntries2 = await storage.getMoodEntries();
      res.json(moodEntries2);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch mood entries" });
    }
  });
  app2.post("/api/breathing", async (req, res) => {
    try {
      const validatedData = insertBreathingActivitySchema.parse(req.body);
      const activity = await storage.createBreathingActivity(validatedData);
      res.json(activity);
    } catch (error) {
      res.status(400).json({ error: "Invalid breathing activity data" });
    }
  });
  app2.get("/api/breathing", async (req, res) => {
    try {
      const activities = await storage.getBreathingActivities();
      res.json(activities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch breathing activities" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vercel.ts
var app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
var routesReady = null;
async function ensureRoutes() {
  if (!routesReady) {
    routesReady = registerRoutes(app).then(() => {
      app.use((err, _req, res, _next) => {
        const status = err.status || err.statusCode || 500;
        const message = err.message || "Internal Server Error";
        res.status(status).json({ message });
      });
    });
  }
  return routesReady;
}
async function handler(req, res) {
  await ensureRoutes();
  return app(req, res);
}
export {
  handler as default
};
