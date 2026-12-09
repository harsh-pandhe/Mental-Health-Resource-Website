import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "../server/routes";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

let routesReady: Promise<unknown> | null = null;

async function ensureRoutes() {
  if (!routesReady) {
    routesReady = registerRoutes(app).then(() => {
      app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
        const status = err.status || err.statusCode || 500;
        const message = err.message || "Internal Server Error";
        res.status(status).json({ message });
      });
    });
  }
  return routesReady;
}

export default async function handler(req: Request, res: Response) {
  await ensureRoutes();
  return app(req, res);
}
