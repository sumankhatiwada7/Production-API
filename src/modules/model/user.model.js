import { pgTable, serial, varchar, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users",{
    id: serial("id").primaryKey(),
    name:varchar("name",{length:255}).notNull(),
    email:varchar("email",{length:255}).notNull(),
    password:varchar("password",{length:255}).notNull(),
    role:varchar("role",{length:255}).notNull().default("user"),
    refresh_token:varchar("refresh_token",{length:255}),
    created_at:timestamp("created_at",{mode:"string"}).notNull().defaultNow(),
    updated_at:timestamp("updated_at",{mode:"string"}).notNull().defaultNow()
});