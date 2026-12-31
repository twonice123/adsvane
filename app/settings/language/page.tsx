import { cookies } from "next/headers";
import Picker from "./Picker";

export const metadata = { title: "App language", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LanguagePage() {
  const jar = await cookies();
  return <Picker start={jar.get("gz_lang")?.value || "en"} />;
}
