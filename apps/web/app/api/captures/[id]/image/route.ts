import { currentUserId } from "@project/auth";
import { getCapture } from "@project/domain";
import { downloadAttachment } from "@project/services";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  let userId: string;
  try {
    userId = await currentUserId();
  } catch {
    return Response.json(
      { error: { code: "unauthorized", message: "A signed-in user is required" } },
      { status: 401 },
    );
  }

  try {
    const { id } = await context.params;
    const capture = await getCapture(userId, id);
    if (!capture.blobName) {
      return Response.json(
        { error: { code: "not_found", message: "Image not found" } },
        { status: 404 },
      );
    }

    const file = await downloadAttachment(capture.blobName);
    if (!file) {
      return Response.json(
        { error: { code: "not_found", message: "Image blob not found" } },
        { status: 404 },
      );
    }

    return new Response(Buffer.from(file.data), {
      headers: {
        "Content-Type": file.contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return Response.json(
      { error: { code: "not_found", message: "Capture not found" } },
      { status: 404 },
    );
  }
}
