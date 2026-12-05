import { errorCodes, type Issue } from "@auth-module/shared";
import { BadRequestException } from "@nestjs/common";
import type { StandardSchemaV1 } from "@standard-schema/spec";

/** A request that broke one or more field rules. The filter adds `issues` to the error body. */
export class ValidationFailedException extends BadRequestException {
    readonly issues: Issue[];

    constructor(issues: readonly StandardSchemaV1.Issue[]) {
        super("Validation failed", { errorCode: errorCodes.validationFailed });
        this.issues = issues.map((issue) => ({ path: pathOf(issue), message: issue.message }));
    }
}

function pathOf(issue: StandardSchemaV1.Issue): string {
    // A path segment is a key, or an object that holds the key.
    return (issue.path ?? [])
        .map((segment) => String(typeof segment === "object" ? segment.key : segment))
        .join(".");
}
