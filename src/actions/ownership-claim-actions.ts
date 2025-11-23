"use server";

import { revalidatePath } from "next/cache";
import { ClaimItemType, ClaimStatus } from "@prisma/client";

import { ActionState } from "@/actions/types";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function submitOwnershipClaimAction(
  _prevState: ActionState<{ id: string }> | undefined,
  formData: FormData,
): Promise<ActionState<{ id: string }>> {
  const session = await getCurrentUser();

  if (!session?.user?.id) {
    return {
      success: false,
      message: "Please sign in to submit an ownership claim.",
    };
  }

  const itemType = formData.get("itemType");
  const itemId = formData.get("itemId");
  const justification = formData.get("justification");
  const verificationDocuments = formData.get("verificationDocuments");

  if (!itemType || !itemId || !justification) {
    return {
      success: false,
      message: "Item type, item ID, and justification are required.",
    };
  }

  if (typeof itemType !== "string" || typeof itemId !== "string" || typeof justification !== "string") {
    return {
      success: false,
      message: "Invalid form data.",
    };
  }

  if (!Object.values(ClaimItemType).includes(itemType as ClaimItemType)) {
    return {
      success: false,
      message: "Invalid item type.",
    };
  }

  if (justification.trim().length < 20) {
    return {
      success: false,
      message: "Justification must be at least 20 characters.",
    };
  }

  // Verify the item exists
  if (itemType === ClaimItemType.LOCATION) {
    const location = await prisma.location.findUnique({
      where: { id: itemId },
      select: { createdByUserId: true },
    });

    if (!location) {
      return {
        success: false,
        message: "Location not found.",
      };
    }

    // Don't allow claiming your own items
    if (location.createdByUserId === session.user.id) {
      return {
        success: false,
        message: "You already own this location.",
      };
    }
  } else if (itemType === ClaimItemType.EVENT) {
    const event = await prisma.event.findUnique({
      where: { id: itemId },
      select: { createdByUserId: true },
    });

    if (!event) {
      return {
        success: false,
        message: "Event not found.",
      };
    }

    // Don't allow claiming your own items
    if (event.createdByUserId === session.user.id) {
      return {
        success: false,
        message: "You already own this event.",
      };
    }
  }

  // Check if user already has a pending claim for this item
  const existingClaim = await prisma.ownershipClaim.findFirst({
    where: {
      userId: session.user.id,
      itemType: itemType as ClaimItemType,
      itemId,
      status: ClaimStatus.PENDING,
    },
  });

  if (existingClaim) {
    return {
      success: false,
      message: "You already have a pending claim for this item.",
    };
  }

  // Parse verification documents (JSON array of URLs)
  let documents: string[] = [];
  if (verificationDocuments && typeof verificationDocuments === "string") {
    try {
      documents = JSON.parse(verificationDocuments);
      if (!Array.isArray(documents) || !documents.every((doc) => typeof doc === "string")) {
        documents = [];
      }
    } catch {
      documents = [];
    }
  }

  const claim = await prisma.ownershipClaim.create({
    data: {
      userId: session.user.id,
      itemType: itemType as ClaimItemType,
      itemId,
      justification: justification.trim(),
      verificationDocuments: documents.length > 0 ? documents : null,
      status: ClaimStatus.PENDING,
    },
  });

  revalidatePath(`/locations/${itemId}`);
  revalidatePath(`/events/${itemId}`);

  return {
    success: true,
    message: "Ownership claim submitted successfully. An admin will review it shortly.",
    data: { id: claim.id },
  };
}

export async function reviewOwnershipClaimAction(
  _prevState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const session = await getCurrentUser();

  if (!session?.user?.id) {
    return {
      success: false,
      message: "Please sign in.",
    };
  }

  // Verify admin status
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  if (!user?.isAdmin) {
    return {
      success: false,
      message: "You don't have permission to review claims.",
    };
  }

  const claimId = formData.get("claimId");
  const action = formData.get("action"); // "approve" or "reject"
  const adminNotes = formData.get("adminNotes");

  if (!claimId || !action) {
    return {
      success: false,
      message: "Claim ID and action are required.",
    };
  }

  if (typeof claimId !== "string" || typeof action !== "string") {
    return {
      success: false,
      message: "Invalid form data.",
    };
  }

  if (action !== "approve" && action !== "reject") {
    return {
      success: false,
      message: "Action must be 'approve' or 'reject'.",
    };
  }

  const claim = await prisma.ownershipClaim.findUnique({
    where: { id: claimId },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!claim) {
    return {
      success: false,
      message: "Claim not found.",
    };
  }

  if (claim.status !== ClaimStatus.PENDING) {
    return {
      success: false,
      message: "This claim has already been reviewed.",
    };
  }

  const newStatus = action === "approve" ? ClaimStatus.APPROVED : ClaimStatus.REJECTED;

  // Update the claim
  await prisma.ownershipClaim.update({
    where: { id: claimId },
    data: {
      status: newStatus,
      reviewedByUserId: session.user.id,
      reviewedAt: new Date(),
      adminNotes: adminNotes && typeof adminNotes === "string" ? adminNotes.trim() : null,
    },
  });

  // If approved, transfer ownership
  if (action === "approve") {
    if (claim.itemType === ClaimItemType.LOCATION) {
      // Get the original owner before transferring
      const location = await prisma.location.findUnique({
        where: { id: claim.itemId },
        select: { createdByUserId: true },
      });

      await prisma.location.update({
        where: { id: claim.itemId },
        data: {
          createdByUserId: claim.userId,
        },
      });

      // TODO: Send notification to original owner (location.createdByUserId)
      // This could be an email or in-app notification
    } else if (claim.itemType === ClaimItemType.EVENT) {
      // Get the original owner before transferring
      const event = await prisma.event.findUnique({
        where: { id: claim.itemId },
        select: { createdByUserId: true },
      });

      await prisma.event.update({
        where: { id: claim.itemId },
        data: {
          createdByUserId: claim.userId,
        },
      });

      // TODO: Send notification to original owner (event.createdByUserId)
      // This could be an email or in-app notification
    }
  }

  revalidatePath("/admin/claims");
  revalidatePath(`/locations/${claim.itemId}`);
  revalidatePath(`/events/${claim.itemId}`);

  return {
    success: true,
    message: action === "approve" 
      ? "Ownership claim approved and ownership transferred." 
      : "Ownership claim rejected.",
  };
}

export async function getOwnershipClaimsAction(): Promise<ActionState<{ claims: any[] }>> {
  const session = await getCurrentUser();

  if (!session?.user?.id) {
    return {
      success: false,
      message: "Please sign in.",
    };
  }

  // Verify admin status
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  if (!user?.isAdmin) {
    return {
      success: false,
      message: "You don't have permission to view claims.",
    };
  }

  const claims = await prisma.ownershipClaim.findMany({
    where: {
      status: ClaimStatus.PENDING,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      reviewedBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return {
    success: true,
    data: { claims },
  };
}

