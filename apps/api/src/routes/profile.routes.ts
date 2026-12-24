import { Router, type RequestHandler } from "express";

export function createProfileRouter(
  controller: RequestHandler,
  refreshController: RequestHandler,
): Router {
  const router = Router();
  router.post("/profiles/refresh", refreshController);
  router.post("/profiles", controller);
  return router;
}
