import { Hono } from "hono";

export const uploads = new Hono<{ Bindings: Env }>();

// Demo upload: PUT raw bytes to /uploads/:key, read them back with GET.
uploads.put("/:key", async (c) => {
  const key = c.req.param("key");
  const body = await c.req.arrayBuffer();
  await c.env.UPLOADS.put(key, body, {
    httpMetadata: {
      contentType: c.req.header("content-type") ?? "application/octet-stream",
    },
  });
  return c.json({ key, size: body.byteLength }, 201);
});

uploads.get("/:key", async (c) => {
  const key = c.req.param("key");
  const object = await c.env.UPLOADS.get(key);
  if (!object) {
    return c.json({ error: `No object found for key '${key}'` }, 404);
  }
  return new Response(object.body, {
    headers: {
      "content-type":
        object.httpMetadata?.contentType ?? "application/octet-stream",
      "content-length": object.size.toString(),
    },
  });
});
