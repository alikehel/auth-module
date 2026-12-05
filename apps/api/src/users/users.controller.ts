import type { User } from "@auth-module/shared";
import { CurrentUser } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";

@Controller("users")
export class UsersController {
    /** Protected like every route that is not marked public: the guard has already loaded the user. */
    @Get("me")
    me(@CurrentUser() user: User): User {
        return user;
    }
}
