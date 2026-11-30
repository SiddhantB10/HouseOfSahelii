// Product photo uploads to Cloudflare R2 (S3-compatible API).
import { AwsClient } from "aws4fetch";

export async function uploadToR2(key: string, body: ArrayBuffer, contentType: string): Promise<string> {
  const client = new AwsClient({
    accessKeyId: process.env.R2_ACCESS_KEY_ID as string,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY as string,
    service: "s3",
    region: "auto",
  });
  const endpoint = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}/${key}`;
  const res = await client.fetch(endpoint, {
    method: "PUT",
    body,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
  if (!res.ok) throw new Error(`R2 upload failed (${res.status}): ${await res.text()}`);
  return `${(process.env.R2_PUBLIC_URL as string).replace(/\/$/, "")}/${key}`;
}
