import { errorCodes, type SignIn, type SignUp, type User } from "@auth-module/shared";
import { PasswordHasher } from "@nestjs/authentication";
import { ConflictException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { isValidObjectId, type Model } from "mongoose";
import { UserDocument } from "./schemas/user.schema.js";
import { ValidationFailedException } from "../../common/errors/validation-failed.exception.js";

/** MongoDB's code for a write that broke a unique index. */
const DUPLICATE_KEY = 11000;

/**
 * Everything that touches user documents. Passwords come in and users come out:
 * a password hash never leaves this class.
 */
@Injectable()
export class UsersService {
    constructor(
        @InjectModel(UserDocument.name) private readonly users: Model<UserDocument>,
        private readonly passwordHasher: PasswordHasher,
    ) {}

    /** Creates the user, or throws `409 email_taken`. */
    async signUp({ email, name, password }: SignUp): Promise<User> {
        const passwordHash = await this.hashNewPassword(password);
        try {
            // No lookup first: the unique index decides, so two requests racing for one email cannot both win.
            return toUser(await this.users.create({ email, name, passwordHash }));
        } catch (error) {
            if (isDuplicateKey(error)) {
                throw new ConflictException("This email already has an account", {
                    errorCode: errorCodes.emailTaken,
                });
            }
            throw error;
        }
    }

    /**
     * The schema allows 128 characters, but the hasher counts bytes after normalising, and a few
     * characters expand a lot. That case is the client's to fix, so it is a 400 like any other rule.
     */
    private async hashNewPassword(password: string): Promise<string> {
        try {
            return await this.passwordHasher.hash(password);
        } catch (error) {
            if (error instanceof RangeError) {
                throw new ValidationFailedException([
                    { path: ["password"], message: "Use a shorter password" },
                ]);
            }
            throw error;
        }
    }

    /** The user, or `null` when the email or the password is wrong. The caller cannot tell which. */
    async verifyCredentials({ email, password }: SignIn): Promise<User | null> {
        const found = await this.users.findOne({ email });
        // With no account, the hasher checks a dummy hash, so an unknown email takes as long as a wrong password.
        const valid = await this.passwordHasher.verify(password, found?.passwordHash);
        if (!found || !valid) {
            return null;
        }
        // The cost settings were raised since this hash was stored. Now is the only time the password is known.
        if (this.passwordHasher.needsRehash(found.passwordHash)) {
            await this.users.updateOne(
                { _id: found._id },
                { passwordHash: await this.passwordHasher.hash(password) },
            );
        }
        return toUser(found);
    }

    async findById(id: string): Promise<User | null> {
        if (!isValidObjectId(id)) {
            return null;
        }
        const found = await this.users.findById(id);
        return found ? toUser(found) : null;
    }
}

function toUser(document: UserDocument & { id: string }): User {
    return {
        id: document.id,
        email: document.email,
        name: document.name,
        createdAt: document.createdAt.toISOString(),
    };
}

function isDuplicateKey(error: unknown): boolean {
    return error instanceof Error && "code" in error && error.code === DUPLICATE_KEY;
}
