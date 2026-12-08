import { and, desc, eq, getTableColumns, ilike, or, sql } from "drizzle-orm";
import express from "express";
import { departments, subjects } from "../db/schema";
import { db } from "../db/index.js";

const router = express.Router();

// gets all subjects with optional search, filtering and pagination
router.get("/", async (req, res) => {
  try {
    const { search, department, page = 1, limit = 10 } = req.query;
    // const currentPage = Math.max(1, +page);
    const currentPage = Math.max(1, Math.trunc(Number(page)) || 1);

    // sets a min and max value
    const limitPerPage = Math.min(Math.max(1, Math.trunc(Number(limit)) || 10), 50);
    const offSet = (currentPage - 1) * limitPerPage;
    const filterConditions = [];

    // if search query exists, filter by subject name or subect code
    if (search) {
      filterConditions.push(or(ilike(subjects.name, `%${search}%`), ilike(subjects.code, `%${search}%`)));
    }

    // if department filter exits, filter by department name
    if (department) {
      filterConditions.push(ilike(departments.name, `${department}`));
    }

    // combine all the filters useing AND
    const whereClause = filterConditions.length > 0 ? and(...filterConditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(subjects)
      .leftJoin(departments, eq(subjects.departmentsId, departments.id))
      .where(whereClause);

    const totalCount = countResult[0]?.count ?? 0;

    const subjectsList = await db
      .select({
        ...getTableColumns(subjects),
        department: { ...getTableColumns(departments) },
      })
      .from(subjects)
      .leftJoin(departments, eq(subjects.departmentsId, departments.id))
      .where(whereClause)
      .orderBy(desc(subjects.createdAt), desc(subjects.id))
      .limit(limitPerPage)
      .offset(offSet);

    res.status(200).json({
      data: subjectsList,
      pagination: {
        page: currentPage,
        limit: limitPerPage,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitPerPage),
      },
    });
  } catch (error) {
    console.log(`GET /subjests error: ${error}`);
    res.status(500).json({ errpr: "Failed to get subjects list" });
  }
});

export default router;
