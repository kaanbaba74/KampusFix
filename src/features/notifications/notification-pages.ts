import { z } from "zod";
import { pageParam } from "@/lib/page-param";
import { notificationsPath } from "./notifications-path";

const searchParamsSchema = z.object({ sayfa: pageParam });
export const parseNotificationPage = (searchParams: unknown) => searchParamsSchema.parse(searchParams).sayfa;
export const notificationsHref = (page = 1) => `${notificationsPath}${page > 1 ? `?sayfa=${page}` : ""}`;
