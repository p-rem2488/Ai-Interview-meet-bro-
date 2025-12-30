import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { findUserByEmail } from "@/lib/db";

export const authOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                username: { label: "Username", type: "text", placeholder: "user@example.com" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials, req) {
                console.log("Authorizing:", credentials.username);
                const user = findUserByEmail(credentials.username);
                if (user && user.password === credentials.password) {
                    return { id: user.id, name: user.name, email: user.email };
                }
                return null;
            }
        })
    ],
    pages: {
        signIn: '/login',
    },
    session: {
        strategy: "jwt",
    },
    secret: "super-secret-secret", // In production, this should be in .env
};

export default NextAuth(authOptions);
