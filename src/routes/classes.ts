import { randomBytes } from "node:crypto";
import express from "express";
import { db } from "../db/index.js";
import { classes } from "../db/schema/index.js";

const router = express.Router();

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
