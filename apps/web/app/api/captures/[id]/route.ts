import { currentUserId } from "@project/auth";
import {
  CaptureReadError,
  captureReadParamsSchema,
  deleteCapture,
  getCapture,
  getCaptureByIdAndUser,
  renameCaptureSchema,
  updateCaptureBlobName,
} from "@project/domain";
import { deleteAttachment, renameAttachment, safeBlobName } from "@project/services";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  let userId: string;
  try {
    userId = await currentUserId();
  } catch {
    return Response.json({ error: { code: "unauthorized", message: "A signed-in user is required" } }, { status: 401 });
  }
  try {
    const parsed = captureReadParamsSchema.safeParse(await context.params);
    if (!parsed.success) {
      return Response.json({ error: { code: "validation_error", message: "Invalid capture id" } }, { status: 400 });
    }
    return Response.json(await getCapture(userId, parsed.data.id));
  } catch (error) {
    if (error instanceof CaptureReadError) {
      return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    }
    return Response.json({ error: { code: "internal", message: "Internal error" } }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  let userId: string;
  try {
    userId = await currentUserId();
  } catch {
    return Response.json(
      { error: { code: "unauthorized", message: "A signed-in user is required" } },
      { status: 401 },
    );
  }

  const parsed = captureReadParamsSchema.safeParse(await context.params);
  if (!parsed.success) {
    return Response.json(
      { error: { code: "validation_error", message: "Invalid capture id" } },
      { status: 400 },
    );
  }

  const capture = await getCaptureByIdAndUser(userId, parsed.data.id);
  if (!capture) {
    return Response.json(
      { error: { code: "not_found", message: "Capture not found" } },
      { status: 404 },
    );
  }

  if (capture.blobName) {
    await deleteAttachment(capture.blobName).catch(() => {});
  }

  await deleteCapture(userId, parsed.data.id);
  return new Response(null, { status: 204 });
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  let userId: string;
  try {
    userId = await currentUserId();
  } catch {
    return Response.json(
      { error: { code: "unauthorized", message: "A signed-in user is required" } },
      { status: 401 },
    );
  }

  const parsed = captureReadParamsSchema.safeParse(await context.params);
  if (!parsed.success) {
    return Response.json(
      { error: { code: "validation_error", message: "Invalid capture id" } },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: { code: "validation_error", message: "Invalid JSON body" } },
      { status: 400 },
    );
  }

  const bodyParsed = renameCaptureSchema.safeParse(body);
  if (!bodyParsed.success) {
    return Response.json(
      { error: { code: "validation_error", message: "Name must be between 1 and 100 characters" } },
      { status: 400 },
    );
  }

  const capture = await getCaptureByIdAndUser(userId, parsed.data.id);
  if (!capture) {
    return Response.json(
      { error: { code: "not_found", message: "Capture not found" } },
      { status: 404 },
    );
  }

  let newBlobName = capture.blobName;
  if (capture.blobName) {
    // Preserve extension if input doesn't supply one
    let targetName = bodyParsed.data.name;
    const oldExt = capture.blobName.includes(".") ? capture.blobName.split(".").pop() : "";
    if (oldExt && !targetName.includes(".")) {
      targetName = `${targetName}.${oldExt}`;
    }

    newBlobName = safeBlobName(capture.id, targetName);
    if (newBlobName !== capture.blobName) {
      const renamed = await renameAttachment(capture.blobName, newBlobName);
      if (!renamed) {
        return Response.json(
          { error: { code: "storage_error", message: "Failed to rename photo attachment" } },
          { status: 500 },
        );
      }
    }
  }

  const updated = await updateCaptureBlobName(userId, capture.id, newBlobName);
  return Response.json({ capture: updated }, { status: 200 });
}
