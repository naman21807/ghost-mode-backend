import "dotenv/config";
import { userRoutes } from "./routes/users";
import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";

const app = Fastify({
  logger: true,
});

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await app.register(cors);

    await app.register(jwt, {
      secret: process.env.JWT_SECRET || "development-secret",
    });
    await app.register(healthRoutes);
    await app.register(authRoutes, {
          prefix: "/auth",
            });
    await app.register(userRoutes);
    await app.listen({
      port: PORT,
      host: "0.0.0.0",
    });

    console.log(`Ghost Mode backend running on port ${PORT}`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

startServer();