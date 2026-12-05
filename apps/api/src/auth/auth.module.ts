import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { UsersModule } from "../users/users.module.js";
import { AuthController } from "./auth.controller.js";
import { MongoSessionStore } from "./mongo-session.store.js";
import { SessionAuth } from "./session-auth.provider.js";
import { SessionDocument, SessionSchema } from "./schemas/session.schema.js";

@Module({
    imports: [
        UsersModule,
        MongooseModule.forFeature([{ name: SessionDocument.name, schema: SessionSchema }]),
    ],
    controllers: [AuthController],
    providers: [SessionAuth, MongoSessionStore],
})
export class AuthModule {}
