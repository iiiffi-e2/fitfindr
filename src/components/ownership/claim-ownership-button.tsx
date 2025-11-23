"use client";

import { useState } from "react";
import { Flag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ClaimOwnershipModal } from "./claim-ownership-modal";

type Props = {
  itemType: "location" | "event";
  itemId: string;
  isOwner: boolean;
  isLoggedIn: boolean;
};

export function ClaimOwnershipButton({
  itemType,
  itemId,
  isOwner,
  isLoggedIn,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!isLoggedIn || isOwner) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setIsModalOpen(true)}
        className="flex items-center gap-2"
      >
        <Flag className="h-4 w-4" />
        Claim Ownership
      </Button>
      {isModalOpen && (
        <ClaimOwnershipModal
          itemType={itemType}
          itemId={itemId}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
}

