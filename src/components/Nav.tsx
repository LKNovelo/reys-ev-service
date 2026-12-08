import { fetchSiteSettings } from "@/lib/siteSettings";
import NavClient from "./NavClient";

export default async function Nav() {
  const settings = await fetchSiteSettings();
  return (
    <NavClient
      phoneDisplay={settings.phoneDisplay}
      phoneHref={settings.phoneHref}
    />
  );
}
