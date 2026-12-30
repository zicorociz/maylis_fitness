import { must, PHOTO_BUCKET, type Photo } from "./api";
import type { ISODate } from "./dates";
import { supabase } from "./supabase";

const MAX_SIDE = 1600;

/**
 * Memperkecil foto dan menggambar ulang di kanvas. Efek sampingnya disengaja:
 * metadata EXIF, termasuk lokasi GPS, tidak ikut terunggah.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("Format foto tidak didukung browser ini. Gunakan JPEG, PNG, atau WebP.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw new PhotoError("Foto gagal diproses. Coba foto lain.");
  return blob;
}

export class PhotoError extends Error {}

export async function uploadPhoto(v: { file: File; date: ISODate; pose: string }) {
  const blob = await preparePhoto(v.file);
  const { data } = await supabase.auth.getSession();
  const path = `${data.session!.user.id}/${v.date}-${crypto.randomUUID()}.jpg`;
  await must(
    supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, blob, { contentType: "image/jpeg", upsert: false }),
  );
  try {
    await must(
      supabase
        .from("progress_photos")
        .insert({ log_date: v.date, pose: v.pose, storage_path: path }),
    );
  } catch (error) {
    // Jangan tinggalkan foto tanpa catatan: pengguna tidak akan pernah bisa melihat atau menghapusnya.
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    throw error;
  }
}

export async function deletePhoto(photo: Photo) {
  await must(supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path]));
  await must(supabase.from("progress_photos").delete().eq("id", photo.id));
}
