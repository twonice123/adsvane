"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET, focusText, parseFocus } from "@/lib/data";
import { getMe } from "@/lib/auth";
import { managed } from "@/lib/access";

export type PhotoState = { error?: string; ok?: string; id?: string };

// What the New post page sends with a post: title, location, link, who can view, and
// whether people can comment or repost. Every photo in a post gets the same values.
function postFields(fd: FormData) {
  const str = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  let link = str("link_url", 500);
  if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;
  try {
    if (link) new URL(link);
  } catch {
    link = null;
  }
  return {
    post_text: str("caption", 2200),
    title: str("title", 100),
    place: str("place", 160),
    link_url: link,
    audience: fd.get("audience") === "only_me" ? "only_me" : "everyone",
    allow_comments: fd.get("allow_comments") !== "0",
    allow_reposts: fd.get("allow_reposts") !== "0",
  };
}

// The song a video was made with, for "Use this sound".
function soundFields(fd: FormData) {
  const id = String(fd.get("sound_id") ?? "");
  const title = String(fd.get("sound_title") ?? "").trim().slice(0, 100);
  // The cover picture must be one of our own stored pictures.
  const pic = String(fd.get("sound_pic") ?? "");
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const okPic = pic.length <= 500 && pic.startsWith(base) && /\/sound-[0-9a-f-]{36}\.jpg$/i.test(pic) && !pic.includes("..");
  return { sound_id: /^[0-9a-f-]{36}$/i.test(id) ? id : null, sound_title: title || null, sound_pic: okPic ? pic : null };
}

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const KINDS = ["logo", "cover", "gallery"] as const;
type Kind = (typeof KINDS)[number];

async function ownBusiness(businessId: string) {
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) redirect("/login");
  // The owner, or someone they shared access with for posts.
  const data = await managed<{ id: string; slug: string; logo_url: string | null; cover_url: string | null; owner_id: string }>(supabase, businessId, user.id, "posts", "id, slug, logo_url, cover_url");
  return { supabase, biz: data };
}

// The storage path of one of our own uploaded files, or null for any other link.
function ownPath(url: string | null, businessId: string) {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return null;
  const path = decodeURIComponent(url.slice(i + marker.length));
  return path.startsWith(businessId + "/") ? path : null;
}

function refresh(id: string, slug: string) {
  revalidatePath(`/dashboard/${id}`);
  revalidatePath(`/b/${slug}`);
  revalidatePath("/find");
}

// A new profile picture also shows as a post on the page (its own copy, so changing
// the picture later never breaks the post). Several tries within a few minutes,
// like during sign-up, update that one post instead of adding more.
async function postProfilePic(supabase: Awaited<ReturnType<typeof ownBusiness>>["supabase"], businessId: string, file: File, ext: string) {
  const path = `${businessId}/profile-${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, await file.arrayBuffer(), { contentType: file.type, cacheControl: "31536000" });
  if (upErr) return;
  const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: recent } = await supabase
    .from("business_photos")
    .select("id, path")
    .eq("business_id", businessId)
    .like("path", `${businessId}/profile-%`)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (recent) {
    const { error } = await supabase.from("business_photos").update({ path, url }).eq("id", recent.id);
    if (!error) {
      await supabase.storage.from(PHOTO_BUCKET).remove([recent.path]);
      return;
    }
  }
  const { error } = await supabase.from("business_photos").insert({ business_id: businessId, path, url });
  if (error) await supabase.storage.from(PHOTO_BUCKET).remove([path]);
}

export async function uploadPhoto(_prev: PhotoState, fd: FormData): Promise<PhotoState> {
  const businessId = String(fd.get("business_id") ?? "");
  const kind = String(fd.get("kind") ?? "") as Kind;
  if (!KINDS.includes(kind)) return { error: "Something went wrong. Please try again." };
  const files = fd.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "Choose a photo first." };

  const { supabase, biz } = await ownBusiness(businessId);
  if (!biz) return { error: "Business not found." };


  let added = 0;
  let firstId = "";
  for (const file of (kind === "gallery" ? files : files.slice(0, 1))) {
    const ext = TYPES[file.type];
    if (!ext) return { error: "Please use a JPG, PNG or WebP photo." };
    if (file.size > 4 * 1024 * 1024) return { error: "That photo is too big. Please use one under 4 MB." };
    const path = `${biz.id}/${kind}-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, await file.arrayBuffer(), { contentType: file.type, cacheControl: "31536000" });
    if (upErr) return { error: "Couldn't upload the photo. Please try again." };
    const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;

    if (kind === "gallery") {
      const postId = String(fd.get("post_id") ?? "");
      const pos = Number(fd.get("start") ?? 0) + added;
      const { data: row, error } = await supabase
        .from("business_photos")
        .insert({
          business_id: biz.id,
          path,
          url,
          ...postFields(fd),
          ...(/^[0-9a-f-]{36}$/i.test(postId) ? { post_id: postId, position: Math.min(Math.max(pos, 0), 999) } : {}),
        })
        .select("id")
        .single();
      if (!firstId && row) firstId = row.id;
      if (error) {
        await supabase.storage.from(PHOTO_BUCKET).remove([path]);
        return { error: "Couldn't save the photo. Please try again." };
      }
    } else {
      const col = kind === "logo" ? "logo_url" : "cover_url";
      const { error } = await supabase.from("businesses").update({ [col]: url, [kind === "logo" ? "logo_focus" : "cover_focus"]: null }).eq("id", biz.id);
      if (error) {
        await supabase.storage.from(PHOTO_BUCKET).remove([path]);
        return { error: "Couldn't save the photo. Please try again." };
      }
      const old = ownPath(biz[col], biz.id);
      if (old) await supabase.storage.from(PHOTO_BUCKET).remove([old]);
      if (kind === "logo") await postProfilePic(supabase, biz.id, file, ext);
    }
    added++;
  }

  refresh(biz.id, biz.slug);
  if (kind === "logo") return { ok: "Profile picture updated." };
  if (kind === "cover") return { ok: "Cover photo updated." };
  return { ok: `${added} photo${added === 1 ? "" : "s"} posted.`, id: firstId };
}

export async function removePhoto(fd: FormData) {
  const businessId = String(fd.get("business_id") ?? "");
  const what = String(fd.get("what") ?? "");
  const { supabase, biz } = await ownBusiness(businessId);
  if (!biz) return;

  if (what === "logo" || what === "cover") {
    const col = what === "logo" ? "logo_url" : "cover_url";
    await supabase.from("businesses").update({ [col]: null, [what === "logo" ? "logo_focus" : "cover_focus"]: null }).eq("id", biz.id);
    const old = ownPath(biz[col], biz.id);
    if (old) await supabase.storage.from(PHOTO_BUCKET).remove([old]);
  } else {
    const photoId = String(fd.get("photo_id") ?? "");
    const { data } = await supabase.from("business_photos").select("path").eq("id", photoId).eq("business_id", biz.id).maybeSingle();
    if (data) {
      await supabase.from("business_photos").delete().eq("id", photoId).eq("business_id", biz.id);
      await supabase.storage.from(PHOTO_BUCKET).remove([data.path]);
    }
  }
  refresh(biz.id, biz.slug);
}

export async function saveFocus(businessId: string, what: "logo" | "cover", focus: string): Promise<{ error?: string }> {
  if (what !== "logo" && what !== "cover") return { error: "Something went wrong." };
  const f = parseFocus(focus);
  const { supabase, biz } = await ownBusiness(businessId);
  if (!biz) return { error: "Business not found." };
  const { error } = await supabase.from("businesses").update({ [what === "logo" ? "logo_focus" : "cover_focus"]: focusText(f) }).eq("id", biz.id);
  if (error) return { error: "Couldn't save. Please try again." };
  refresh(biz.id, biz.slug);
  return {};
}

// A video the owner's phone already put in storage (videos are too big to
// pass through our server). We check the files are theirs, then post it.
export async function addVideo(fd: FormData): Promise<PhotoState> {
  const businessId = String(fd.get("business_id") ?? "");
  const path = String(fd.get("path") ?? "");
  const poster = String(fd.get("poster") ?? "");
  const { supabase, biz } = await ownBusiness(businessId);
  if (!biz) return { error: "Business not found." };
  const okPath = (p: string, ext: RegExp) => p.startsWith(`${biz.id}/gallery-`) && ext.test(p) && !p.includes("..");
  if (!okPath(path, /\.(mp4|mov|webm)$/) || (poster && !okPath(poster, /\.jpg$/))) return { error: "Couldn't post the video. Please try again." };
  const name = path.slice(biz.id.length + 1);
  const { data: found } = await supabase.storage.from(PHOTO_BUCKET).list(biz.id, { search: name, limit: 1 });
  if (!found?.length) return { error: "The video didn't finish uploading. Please try again." };

  const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  const poster_url = poster ? supabase.storage.from(PHOTO_BUCKET).getPublicUrl(poster).data.publicUrl : null;
  const postId = String(fd.get("post_id") ?? "");
  const pos = Number(fd.get("start") ?? 0);
  const { data: row, error } = await supabase
    .from("business_photos")
    .insert({
      business_id: biz.id,
      path,
      url,
      poster_url,
      ...postFields(fd),
      ...soundFields(fd),
      ...(/^[0-9a-f-]{36}$/i.test(postId) ? { post_id: postId, position: Math.min(Math.max(pos, 0), 999) } : {}),
    })
    .select("id")
    .single();
  if (error) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path, ...(poster ? [poster] : [])]);
    return { error: "Couldn't save the video. Please try again." };
  }
  refresh(biz.id, biz.slug);
  return { ok: "Posted.", id: row?.id };
}
