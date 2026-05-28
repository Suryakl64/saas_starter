import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const STORAGE_BUCKETS = {
  avatars: "avatars",
  documents: "documents",
  assets: "workspace-assets",
} as const;

export type StorageBucket = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export function getStoragePath(organizationId: string, fileName: string): string {
  const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${organizationId}/${Date.now()}-${safe}`;
}

export async function uploadToStorage(params: {
  bucket: StorageBucket;
  path: string;
  file: Buffer | ArrayBuffer;
  contentType: string;
}): Promise<string> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.storage.from(params.bucket).upload(params.path, params.file, {
    contentType: params.contentType,
    upsert: false,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(params.bucket).getPublicUrl(params.path);
  return data.publicUrl;
}

export async function downloadFromStorage(bucket: StorageBucket, path: string): Promise<Buffer> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase.storage.from(bucket).download(path);
  if (error || !data) {
    throw new Error(error?.message ?? "Download failed");
  }
  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function deleteFromStorage(bucket: StorageBucket, path: string): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw new Error(error.message);
}
