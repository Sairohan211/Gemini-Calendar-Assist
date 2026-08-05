import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, calendarsTable } from "@workspace/db";
import {
  CreateCalendarBody,
  UpdateCalendarBody,
  GetCalendarParams,
  UpdateCalendarParams,
  DeleteCalendarParams,
  GetCalendarResponse,
  ListCalendarsResponse,
  UpdateCalendarResponse,
  CreateCalendarResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/calendars", async (req, res): Promise<void> => {
  const calendars = await db
    .select()
    .from(calendarsTable)
    .orderBy(calendarsTable.createdAt);
  res.json(ListCalendarsResponse.parse(calendars));
});

router.post("/calendars", async (req, res): Promise<void> => {
  const parsed = CreateCalendarBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [calendar] = await db
    .insert(calendarsTable)
    .values(parsed.data)
    .returning();
  res.status(201).json(CreateCalendarResponse.parse(calendar));
});

router.get("/calendars/:id", async (req, res): Promise<void> => {
  const params = GetCalendarParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [calendar] = await db
    .select()
    .from(calendarsTable)
    .where(eq(calendarsTable.id, params.data.id));
  if (!calendar) {
    res.status(404).json({ error: "Calendar not found" });
    return;
  }
  res.json(GetCalendarResponse.parse(calendar));
});

router.patch("/calendars/:id", async (req, res): Promise<void> => {
  const params = UpdateCalendarParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCalendarBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [calendar] = await db
    .update(calendarsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(calendarsTable.id, params.data.id))
    .returning();
  if (!calendar) {
    res.status(404).json({ error: "Calendar not found" });
    return;
  }
  res.json(UpdateCalendarResponse.parse(calendar));
});

router.delete("/calendars/:id", async (req, res): Promise<void> => {
  const params = DeleteCalendarParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [calendar] = await db
    .delete(calendarsTable)
    .where(eq(calendarsTable.id, params.data.id))
    .returning();
  if (!calendar) {
    res.status(404).json({ error: "Calendar not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
