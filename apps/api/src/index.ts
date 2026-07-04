import { Hono } from "hono";
import { cors } from "hono/cors";
import { health } from "./routes/health.js";
import { notes } from "./routes/notes.js";
import { cache } from "./routes/cache.js";
import { uploads } from "./routes/uploads.js";

const app = new Hono<{ Bindings: Env }>();

app.use(
  "*",
  cors({
    origin: (origin, c) =>
      origin === c.env.ALLOWED_ORIGIN ? origin : c.env.ALLOWED_ORIGIN,
  }),
);

app.route("/health", health);
app.route("/notes", notes);
app.route("/cache", cache);
app.route("/uploads", uploads);

export default app;
