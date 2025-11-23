"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { MoreVertical, Edit, Trash2 } from "lucide-react";
import { useFormStatus } from "react-dom";

import { deleteLocationAction } from "@/actions/location-actions";
import { Button } from "@/components/ui/button";

type Props = {
  locationId: string;
  isOwner: boolean;
};

export function LocationActionsMenu({ locationId, isOwner }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (!isOwner) {
    return null;
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
        aria-label="More options"
      >
        <MoreVertical className="h-5 w-5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-10 mt-2 w-48 rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="py-1">
            <Link
              href={`/locations/${locationId}/edit`}
              className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setIsOpen(false)}
            >
              <Edit className="h-4 w-4" />
              Edit
            </Link>
            <DeleteLocationButton
              locationId={locationId}
              onDelete={() => setIsOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function DeleteLocationButton({
  locationId,
  onDelete,
}: {
  locationId: string;
  onDelete: () => void;
}) {
  const [showConfirm, setShowConfirm] = useState(false);
  const { pending } = useFormStatus();

  if (showConfirm) {
    return (
      <form
        action={deleteLocationAction}
        className="px-4 py-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          const result = await deleteLocationAction(undefined, formData);
          if (result.success) {
            window.location.href = "/locations";
          } else {
            alert(result.message || "Failed to delete location");
          }
        }}
      >
        <input type="hidden" name="id" value={locationId} />
        <div className="space-y-2">
          <p className="text-xs text-slate-600">
            Are you sure? This cannot be undone.
          </p>
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              className="flex-1 text-xs"
              isLoading={pending}
            >
              Delete
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="flex-1 text-xs"
              onClick={() => {
                setShowConfirm(false);
                onDelete();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShowConfirm(true)}
      className="flex w-full items-center gap-3 px-4 py-2 text-sm text-rose-600 hover:bg-slate-50"
    >
      <Trash2 className="h-4 w-4" />
      Delete
    </button>
  );
}

