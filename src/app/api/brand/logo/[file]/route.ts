import { readLogo } from "@/server/brand/logo";

// GET /api/brand/logo/<file>: a sender's logo for their Safe Send page. Public, like the page.
// File names are random and never reused, so the image can be cached for good.
type Props = { params: Promise<{ file: string }> };

export async function GET(_request: Request, { params }: Props) {
  const logo = await readLogo((await params).file);
  if (!logo) return new Response(null, { status: 404 });
  return new Response(logo.bytes, {
    headers: {
      "Content-Type": logo.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // An image, never a page: nothing in it may run or load anything.
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
