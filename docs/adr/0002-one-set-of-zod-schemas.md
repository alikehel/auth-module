# One set of Zod schemas for the web app and the API

The rules for a valid email, name and password are written once, as Zod schemas in a shared package, and used in three places: the web forms, the API's validation pipe and the OpenAPI document. NestJS projects usually describe request bodies with class-validator classes, which only the API can use, so the browser ends up with a second copy of the rules that drifts. Nest 12.1 validates any Standard Schema object, which made the shared schemas a supported path, not a workaround.

## Consequences

- The shared package must be built before the API or the web app can be type-checked, tested or built.
- A rule changes in one file and both sides follow, including the API documentation.
