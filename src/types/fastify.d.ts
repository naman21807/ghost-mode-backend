import { User } from "../generated/prisma";

declare module "fastify" {
  interface FastifyRequest {
    authUser: User;
  }
}