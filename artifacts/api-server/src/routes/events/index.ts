import { Router, type IRouter } from "express";
import { eq, and, gte, lte, ilike, or } from "drizzle-orm";
import { db, eventsTable } from "@workspace/db";
import {
  CreateEventBody,
  UpdateEventBody,
  GetEventParams,
  UpdateEventParams,
  DeleteEventParams,
  ListEventsQueryParams,
  SearchEventsQueryParams,
  GetEventResponse,
  ListEventsResponse,
  UpdateEventResponse,
  CreateEventResponse,
  GetUpcomingEventsResponse,
  GetTodayEventsResponse,
  SearchEventsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/events/upcoming", async (req, res): Promise<void> => {
  const now = new Date();
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const events = await db
    .select()
    .from(eventsTable)
    .where(
      and(
        gte(eventsTable.startTime, now),
        lte(eventsTable.startTime, sevenDaysLater)
      )
    )
    .orderBy(eventsTable.startTime);
  res.json(GetUpcomingEventsResponse.parse(events));
});

router.get("/events/today", async (req, res): Promise<void> => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);
  const events = await db
    .select()
    .from(eventsTable)
    .where(
      and(
        gte(eventsTable.startTime, startOfDay),
        lte(eventsTable.startTime, endOfDay)
      )
    )
    .orderBy(eventsTable.startTime);
  res.json(GetTodayEventsResponse.parse(events));
});

router.get("/events/search", async (req, res): Promise<void> => {
  const query = SearchEventsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const events = await db
    .select()
    .from(eventsTable)
    .where(
      or(
        ilike(eventsTable.title, `%${query.data.q}%`),
        ilike(eventsTable.description ?? eventsTable.title, `%${query.data.q}%`)
      )
    )
    .orderBy(eventsTable.startTime)
    .limit(50);
  res.json(SearchEventsResponse.parse(events));
});

router.get("/events", async (req, res): Promise<void> => {
  const query = ListEventsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [];
  if (query.data.start) {
    conditions.push(gte(eventsTable.startTime, new Date(query.data.start)));
  }
  if (query.data.end) {
    conditions.push(lte(eventsTable.endTime, new Date(query.data.end)));
  }
  if (query.data.calendarId) {
    conditions.push(eq(eventsTable.calendarId, query.data.calendarId));
  }

  const events = await db
    .select()
    .from(eventsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(eventsTable.startTime);

  res.json(ListEventsResponse.parse(events));
});

router.post("/events", async (req, res): Promise<void> => {
  const parsed = CreateEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = {
    ...parsed.data,
    startTime: new Date(parsed.data.startTime as unknown as string),
    endTime: new Date(parsed.data.endTime as unknown as string),
  };
  const [event] = await db.insert(eventsTable).values(data).returning();
  res.status(201).json(CreateEventResponse.parse(event));
});

router.get("/events/:id", async (req, res): Promise<void> => {
  const params = GetEventParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [event] = await db
    .select()
    .from(eventsTable)
    .where(eq(eventsTable.id, params.data.id));
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(GetEventResponse.parse(event));
});

router.patch("/events/:id", async (req, res): Promise<void> => {
  const params = UpdateEventParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
  if (parsed.data.startTime) {
    updateData.startTime = new Date(parsed.data.startTime as unknown as string);
  }
  if (parsed.data.endTime) {
    updateData.endTime = new Date(parsed.data.endTime as unknown as string);
  }
  const [event] = await db
    .update(eventsTable)
    .set(updateData)
    .where(eq(eventsTable.id, params.data.id))
    .returning();
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(UpdateEventResponse.parse(event));
});

router.delete("/events/:id", async (req, res): Promise<void> => {
  const params = DeleteEventParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [event] = await db
    .delete(eventsTable)
    .where(eq(eventsTable.id, params.data.id))
    .returning();
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
