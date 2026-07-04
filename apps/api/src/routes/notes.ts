import { Hono } from "hono";

interface NoteRow {
  id: number;
  body: string;
  created_at: string;
}

export const notes = new Hono<{ Bindings: Env }>();

notes.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, body, created_at FROM notes ORDER BY id DESC LIMIT 20",
  ).all<NoteRow>();
  return c.json({ notes: results });
});

notes.post("/", async (c) => {
  const body = await c.req
    .json<{ body?: string }>()
    .catch(() => ({}) as { body?: string });
  if (!body.body || typeof body.body !== "string") {
    return c.json(
      { error: "Expected JSON body with a non-empty 'body' string" },
      400,
    );
  }

  const inserted = await c.env.DB.prepare(
    "INSERT INTO notes (body) VALUES (?) RETURNING *",
  )
    .bind(body.body)
    .first<NoteRow>();

  return c.json({ note: inserted }, 201);
});
