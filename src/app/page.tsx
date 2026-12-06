import { getSessionUser } from "@/lib/auth";
import LandingPageClient from "@/components/LandingPageClient";

export default async function HomePage() {
  const user = await getSessionUser();
  return <LandingPageClient isAuthenticated={Boolean(user)} />;
}
