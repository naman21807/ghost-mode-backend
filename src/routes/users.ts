import { FastifyInstance } from "fastify";
import { authenticate } from "../middleware/auth";

export async function userRoutes(app: FastifyInstance) {
  app.get(
    "/me",
    {
      preHandler: authenticate,
    },
    async (request) => {
      return {
        user: {
          id: request.authUser.id,
          email: request.authUser.email,
          emailVerified: request.authUser.emailVerified,
          createdAt: request.authUser.createdAt,
        },
      };
    }
  );
}