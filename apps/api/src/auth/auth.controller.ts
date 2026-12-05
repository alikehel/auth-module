import { type SignUp, signUpSchema, type User } from "@auth-module/shared";
import { Public, SignInService } from "@nestjs/authentication";
import { Body, Controller, Post } from "@nestjs/common";
import { UsersService } from "../users/users.service.js";

@Public()
@Controller("auth")
export class AuthController {
    constructor(
        private readonly users: UsersService,
        private readonly signInService: SignInService,
    ) {}

    @Post("sign-up")
    async signUp(@Body({ schema: signUpSchema }) body: SignUp): Promise<User> {
        const user = await this.users.register(body);
        // Creates the session and sets the cookie on the response.
        await this.signInService.signIn(user.id, { method: "password" });
        return user;
    }
}
