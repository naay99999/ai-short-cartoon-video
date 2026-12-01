import { t } from "elysia";
import { SEGMENT } from "../fs/paths";

const seg = t.String({ pattern: SEGMENT.source });
export const accountParams = t.Object({ account: seg });
export const videoParams = t.Object({ account: seg, slug: seg });
export const langQuery = t.Object({ lang: t.Optional(seg) });
