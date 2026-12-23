import { Router, type RequestHandler } from "express";

export function createProfileRouter(controller: RequestHandler): Router {
  const router = Router();
  router.post("/profiles", controller);
  return router;
}
