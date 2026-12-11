import type { Request, Response, NextFunction } from "express";
import aj from "../config/arcjet.js";
import { ArcjetNodeRequest, slidingWindow } from "@arcjet/node";

const securityMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV === "test") return next();

  try {
    const role: RateLimitRole = req.user?.role ?? "guest";

    let limit: number;
    let message: string;

    switch (role) {
      case "admin":
        limit = 20;
        message = "Admin request limit exceeded (20) per second";
        break;
      case "teacher":
      // limit = 20;
      // message = "Admin request limit exceeded (20) per second";
      // break;
      case "student":
        limit = 10;
        message = "Student request limit exceeded (10) per second";
        break;

      default:
        limit = 5;
        message = "Guest request limit exceeded. Please sign up for more requests";
    }

    const client = aj.withRule(
      slidingWindow({
        mode: "LIVE",
        interval: "1m",
        max: limit,
      }),
    );

    const arcjetRequest: ArcjetNodeRequest = {
      headers: req.headers,
      method: req.method,
      url: req.originalUrl ?? req.url,
      socket: { remoteAddress: req.socket.remoteAddress ?? req.ip ?? "0.0.0.0" },
    };

    const decision = await client.protect(arcjetRequest);

    if (decision.isDenied() && decision.reason.isBot()) {
      return res.status(403).json({ error: "Forbidden", message: "Automated requests are not allowed" });
    }
    if (decision.isDenied() && decision.reason.isShield()) {
      //   next();
      return res.status(403).json({ error: "Forbidden", message: "Request blocked by security policy" });
    }
    if (decision.isDenied() && decision.reason.isRateLimit()) {
      return res.status(429).json({ error: "Too many requests", message: message });
    }
    next();
  } catch (error) {
    console.log("Arcjet Middleware error", error);
    res.status(500).json({ error: "Internal Error:", message: "Something went wrong in the securoty middleware" });
  }
};

export default securityMiddleware;
