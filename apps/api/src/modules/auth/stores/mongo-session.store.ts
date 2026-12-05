import {
    AuthenticationStorage,
    type SessionRecord,
    type SessionStore,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { SessionDocument } from "../schemas/session.schema.js";

/**
 * Keeps sessions in MongoDB. The authentication package ships no MongoDB store, only the contract
 * one must keep, and tests for it (`test/session-store.e2e-spec.ts`).
 */
@Injectable()
export class MongoSessionStore implements SessionStore {
    constructor(
        @InjectModel(SessionDocument.name) private readonly sessions: Model<SessionDocument>,
        storage: AuthenticationStorage,
    ) {
        storage.registerSource({ sessions: this });
    }

    async getSession(id: string): Promise<SessionRecord | undefined> {
        const found = await this.sessions.findById(id).lean();
        return found ? toRecord(found) : undefined;
    }

    async createSession({
        id,
        userId,
        createdAt,
        expiresAt,
        lastActiveAt,
        mfa,
        metadata,
    }: SessionRecord) {
        await this.sessions.create({
            _id: id,
            userId,
            createdAt,
            expiresAt,
            lastActiveAt,
            mfa,
            metadata,
        });
    }

    async touchSession(id: string, lastActiveAt: Date): Promise<void> {
        // One conditional write, never a read and then a write: a request that races a sign-out
        // finds no document to update, so it cannot bring the session back.
        await this.sessions.updateOne(
            { _id: id, lastActiveAt: { $lt: lastActiveAt } },
            { $set: { lastActiveAt } },
        );
    }

    async deleteSession(id: string): Promise<boolean> {
        // Whether this call deleted it. Of two requests ending one session, exactly one gets `true`.
        const { deletedCount } = await this.sessions.deleteOne({ _id: id });
        return deletedCount === 1;
    }

    async listUserSessions(userId: string): Promise<SessionRecord[]> {
        const found = await this.sessions.find({ userId }).lean();
        return found.map(toRecord);
    }

    async deleteUserSessions(userId: string): Promise<void> {
        await this.sessions.deleteMany({ userId });
    }
}

function toRecord({
    _id,
    userId,
    createdAt,
    expiresAt,
    lastActiveAt,
    mfa,
    metadata,
}: SessionDocument): SessionRecord {
    return {
        id: _id,
        userId,
        createdAt,
        expiresAt,
        lastActiveAt,
        // The contract wants an optional field absent, never null or undefined.
        ...(mfa && { mfa }),
        ...(metadata && { metadata }),
    };
}
