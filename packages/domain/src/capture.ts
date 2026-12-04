import { CaptureSource, CaptureStatus, prisma } from "@project/db";
import { z } from "zod";

export const renameCaptureSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export async function getUserById(userId: string): Promise<{ id: string } | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
}

export async function createCapture(
  userId: string,
  source: CaptureSource,
) {
  return prisma.capture.create({
    data: {
      userId,
      source,
      status: CaptureStatus.uploaded,
    },
    select: {
      id: true,
      source: true,
      status: true,
    },
  });
}

export async function updateCapture(
  captureId: string,
  userId: string,
  blobName: string | null,
  status: CaptureStatus,
) {
  return prisma.capture.update({
    where: { id_userId: { id: captureId, userId } },
    data: { blobName, status },
    select: {
      id: true,
      source: true,
      status: true,
    },
  });
}

export async function getCaptureByIdAndUser(userId: string, captureId: string) {
  return prisma.capture.findUnique({
    where: { id_userId: { id: captureId, userId } },
    select: {
      id: true,
      userId: true,
      source: true,
      status: true,
      blobName: true,
      rawText: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function deleteCapture(userId: string, captureId: string): Promise<boolean> {
  const existing = await prisma.capture.findUnique({
    where: { id_userId: { id: captureId, userId } },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.capture.delete({
    where: { id_userId: { id: captureId, userId } },
  });
  return true;
}

export async function updateCaptureBlobName(
  userId: string,
  captureId: string,
  blobName: string | null,
) {
  return prisma.capture.update({
    where: { id_userId: { id: captureId, userId } },
    data: { blobName },
    select: {
      id: true,
      source: true,
      status: true,
      blobName: true,
      rawText: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
