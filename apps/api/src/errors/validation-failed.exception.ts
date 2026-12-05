import { BadRequestException } from "@nestjs/common";
import type { StandardSchemaV1 } from "@standard-schema/spec";

export interface Issue {
    /** The field the rule belongs to, with dots for nested fields: `size.width`. */
    path: string;
    message: string;
}

/** A request that broke one or more field rules. The filter adds `issues` to the error body. */
export class ValidationFailedException extends BadRequestException {
    readonly issues: Issue[];

    constructor(issues: readonly StandardSchemaV1.Issue[]) {
        super("Validation failed", { errorCode: "validation_failed" });
        this.issues = issues.map((issue) => ({ path: pathOf(issue), message: issue.message }));
    }
}

function pathOf(issue: StandardSchemaV1.Issue): string {
    // A path segment is a key, or an object that holds the key.
    return (issue.path ?? [])
        .map((segment) => String(typeof segment === "object" ? segment.key : segment))
        .join(".");
}
