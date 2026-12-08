import { serviceSchema      } from "./service";
import { blogPostSchema     } from "./blogPost";
import { gearSchema         } from "./gear";
import { siteSettingsSchema } from "./siteSettings";

export const schemaTypes = [siteSettingsSchema, serviceSchema, blogPostSchema, gearSchema];
