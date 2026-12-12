import express from "express";
import cors from "cors";
import subjectsRouter from "./routes/subjects.js";
import usersRouter from "./routes/users.js";
import classesRouter from "./routes/classes.js";
import securityMiddleware from "./middleware/security.js";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";

const app = express();
const port = 8000;

if (!process.env.FRONTEND_URL) throw new Error("FRONTEND_URL is not set");

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }),
);
app.all("/api/v1/auth/{*splat}", toNodeHandler(auth));

app.use(express.json());
app.use(securityMiddleware);

app.use("/api/v1/subjects", subjectsRouter);
app.use("/api/v1/users", usersRouter);
app.use("/api/v1/classes", classesRouter);

app.get("/", (_request, response) => {
  response.json({ message: "Hello from the classroom API!" });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
