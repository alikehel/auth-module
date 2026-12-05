import type { User } from "@auth-module/shared";
import { CurrentUser } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
    ApiError,
    ApiRateLimited,
    SESSION_COOKIE_AUTH,
    userDoc,
} from "../../common/openapi/openapi.decorators.js";

@ApiTags("users")
@Controller("users")
export class UsersController {
    /** Protected like every route that is not marked public: the guard has already loaded the user. */
    @ApiOperation({ summary: "The signed-in user" })
    @ApiCookieAuth(SESSION_COOKIE_AUTH)
    @ApiOkResponse({ description: "The user the session belongs to.", schema: userDoc })
    @ApiError(401, "`missing_credentials`: no session, or the session has ended.")
    @ApiRateLimited()
    @Get("me")
    me(@CurrentUser() user: User): User {
        return user;
    }
}
