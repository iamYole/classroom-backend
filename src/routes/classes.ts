import { randomBytes } from "node:crypto";
import { and, desc, eq, getTableColumns, ilike, or, sql } from "drizzle-orm";
import express from "express";
import { db } from "../db/index.js";
import { classes, departments, subjects, user } from "../db/schema/index.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { search, subject, teacher, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(1, Math.trunc(Number(page)) || 1);
    const limitPerPage = Math.min(Math.max(1, Math.trunc(Number(limit)) || 10), 50);
    const offSet = (currentPage - 1) * limitPerPage;
    const filterConditions = [];

    if (search) {
      filterConditions.push(or(ilike(classes.name, `%${search}%`), ilike(classes.inviteCode, `%${search}%`)));
    }

    if (subject) {
      filterConditions.push(ilike(subjects.name, `${subject}`));
    }

    if (teacher) {
      filterConditions.push(ilike(user.name, `${teacher}`));
    }

    const whereClause = filterConditions.length > 0 ? and(...filterConditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(classes)
      .innerJoin(subjects, eq(classes.subjectId, subjects.id))
      .innerJoin(user, eq(classes.teacherId, user.id))
      .where(whereClause);

    const totalCount = countResult[0]?.count ?? 0;

    const classesList = await db
      .select({
        ...getTableColumns(classes),
        subject: { ...getTableColumns(subjects) },
        teacher: { ...getTableColumns(user) },
      })
      .from(classes)
      .innerJoin(subjects, eq(classes.subjectId, subjects.id))
      .innerJoin(user, eq(classes.teacherId, user.id))
      .where(whereClause)
      .orderBy(desc(classes.createdAt))
      .limit(limitPerPage)
      .offset(offSet);

    res.status(200).json({
      data: classesList,
      pagination: {
        page: currentPage,
        limit: limitPerPage,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitPerPage),
      },
    });
  } catch (error) {
    console.log(`GET /classes error: ${error}`);
    res.status(500).json({ error: "Failed to get classes list" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const classId = Number(req.params.id);

    if (!Number.isInteger(classId) || classId < 1) {
      return res.status(400).json({ error: "Invalid class ID" });
    }

    const classDetails = await db
      .select({
        ...getTableColumns(classes),
        subject: { ...getTableColumns(subjects) },
        department: { ...getTableColumns(departments) },
        teacher: { ...getTableColumns(user) },
      })
      .from(classes)
      .leftJoin(subjects, eq(classes.subjectId, subjects.id))
      .leftJoin(departments, eq(subjects.departmentsId, departments.id))
      .leftJoin(user, eq(classes.teacherId, user.id))
      .where(eq(classes.id, classId));

    if (classDetails.length === 0) {
      return res.status(404).json({ error: "Class not found" });
    }

    res.status(200).json({ data: classDetails[0] });
  } catch (error) {
    console.error("GET /classes/:id error:", error);
    res.status(500).json({ error: "Failed to fetch class details" });
  }
});

router.post("/", async (req, res) => {
  try {
    // const { name, teacherId, subjectId, capacity, description, status, bannerId, bannerCldPubId } = req.body;

    const createdClass = await db
      .insert(classes)
      .values({
        ...req.body,
        inviteCode: randomBytes(6).toString("hex"),
        schedules: req.body.schedules ?? [],
      })
      .returning({ id: classes.id });

    if (!createdClass) throw new Error("Error creating class");

    return res.status(201).json({ data: createdClass });
  } catch (error) {
    console.log("POST /classes error", error);
    res.status(500).json({ error: error });
  }
});

export default router;
