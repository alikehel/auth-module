import type { User } from "@auth-module/shared";
import {
    AuthenticationRegistry,
    SessionCookieProvider,
    type SessionRecord,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { useLogger } from "evlog/nestjs";
import { UsersService } from "../../users/users.service.js";

// Tells the authentication package what a user is here, so its decorators and services are typed.
declare module "@nestjs/authentication" {
    interface AuthenticationTypes {
        user: User;
    }
}

/** Turns a session cookie into a user. The package reads the cookie and loads the session. */
@Injectable()
export class SessionAuth extends SessionCookieProvider<User> {
    constructor(
        private readonly users: UsersService,
        registry: AuthenticationRegistry,
    ) {
        super();
        registry.registerProvider(this);
    }

    /** Runs on every request with a live session, so a user removed from the database loses access at once. */
    async validate(session: SessionRecord): Promise<User | null> {
        const user = await this.users.findById(session.userId);
        if (user) {
            useLogger().set({ user: { id: user.id } });
        }
        return user;
    }
}
