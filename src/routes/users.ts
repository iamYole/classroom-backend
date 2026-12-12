import { and, desc, eq, getTableColumns, ilike, or, sql } from "drizzle-orm";
import express from "express";
import { user } from "../db/schema";
import { db } from "../db/index.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { search, role, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(1, Math.trunc(Number(page)) || 1);
    const limitPerPage = Math.min(Math.max(1, Math.trunc(Number(limit)) || 10), 50);
    const offSet = (currentPage - 1) * limitPerPage;
    const filterConditions = [];

    if (search) {
      filterConditions.push(or(ilike(user.name, `%${search}%`), ilike(user.email, `%${search}%`)));
    }

    if (role) {
      filterConditions.push(eq(user.role, role as "student" | "teacher" | "admin"));
    }

    const whereClause = filterConditions.length > 0 ? and(...filterConditions) : undefined;

    const countResult = await db.select({ count: sql<number>`count(*)::int` }).from(user).where(whereClause);

    const totalCount = countResult[0]?.count ?? 0;

    const usersList = await db
      .select({ ...getTableColumns(user) })
      .from(user)
      .where(whereClause)
      .orderBy(desc(user.createdAt))
      .limit(limitPerPage)
      .offset(offSet);

    res.status(200).json({
      data: usersList,
      pagination: {
        page: currentPage,
        limit: limitPerPage,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitPerPage),
      },
    });
  } catch (error) {
    console.log(`GET /users error: ${error}`);
    res.status(500).json({ error: "Failed to get users list" });
  }
});

export default router;
