import { Router, type IRouter } from "express";
import healthRouter from "./health";
import robotsRouter from "./robots";
import htaccessRouter from "./htaccess";
import sitemapRouter from "./sitemap";
import hreflangRouter from "./hreflang";
import serpRouter from "./serp";
import schemaRouter from "./schema";
import blogRouter from "./blog";

const router: IRouter = Router();

router.use(healthRouter);
router.use(robotsRouter);
router.use(htaccessRouter);
router.use(sitemapRouter);
router.use(hreflangRouter);
router.use(serpRouter);
router.use(schemaRouter);
router.use(blogRouter);

export default router;
