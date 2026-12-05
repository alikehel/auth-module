import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const WELL_FORMED = /^[\w.-]{1,64}$/;

/**
 * Gives every request an id, written to its log event and returned in `X-Request-Id`, so a user's
 * report can be matched to a log line. An id sent by a proxy is kept when it is short and plain;
 * anything else is replaced, because the value ends up in the logs.
 */
export function requestId(request: Request, response: Response, next: NextFunction): void {
    const given = request.headers["x-request-id"];
    const id = typeof given === "string" && WELL_FORMED.test(given) ? given : randomUUID();
    // The logger reads the id from this header.
    request.headers["x-request-id"] = id;
    response.setHeader("X-Request-Id", id);
    next();
}
