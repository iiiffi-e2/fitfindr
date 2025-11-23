"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Check, X, FileText, User } from "lucide-react";
import { useFormStatus } from "react-dom";

import { reviewOwnershipClaimAction } from "@/actions/ownership-claim-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ClaimItemType } from "@prisma/client";

type OwnershipClaim = {
  id: string;
  userId: string;
  itemType: ClaimItemType;
  itemId: string;
  status: string;
  justification: string;
  verificationDocuments: string[] | null;
  createdAt: Date;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
};

type Props = {
  claim: OwnershipClaim;
};

export function ClaimReviewCard({ claim }: Props) {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);

  const itemLink =
    claim.itemType === "LOCATION"
      ? `/locations/${claim.itemId}`
      : `/events/${claim.itemId}`;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                PENDING
              </span>
              <span className="text-xs text-slate-500">
                {format(new Date(claim.createdAt), "MMM d, yyyy 'at' h:mm a")}
              </span>
            </div>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">
              {claim.itemType === "LOCATION" ? "Location" : "Event"} Ownership
              Claim
            </h3>
            <Link
              href={itemLink}
              className="mt-1 text-sm text-brand hover:underline"
            >
              View {claim.itemType === "LOCATION" ? "Location" : "Event"}
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-slate-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">
                {claim.user.name || "Anonymous"}
              </p>
              <p className="text-xs text-slate-500">{claim.user.email}</p>
            </div>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-slate-700">Justification</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
            {claim.justification}
          </p>
        </div>

        {claim.verificationDocuments &&
          claim.verificationDocuments.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700">
                Verification Documents
              </p>
              <div className="mt-2 space-y-2">
                {claim.verificationDocuments.map((doc, index) => (
                  <a
                    key={index}
                    href={doc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <FileText className="h-4 w-4" />
                    Document {index + 1}
                  </a>
                ))}
              </div>
            </div>
          )}

        {!showRejectForm && !showApproveConfirm && (
          <div className="flex gap-3 pt-2">
            <form
              action={reviewOwnershipClaimAction}
              onSubmit={(e) => {
                e.preventDefault();
                setShowApproveConfirm(true);
              }}
              className="flex-1"
            >
              <input type="hidden" name="claimId" value={claim.id} />
              <input type="hidden" name="action" value="approve" />
              <Button
                type="submit"
                variant="primary"
                className="w-full flex items-center justify-center gap-2"
              >
                <Check className="h-4 w-4" />
                Approve
              </Button>
            </form>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowRejectForm(true)}
              className="flex-1 flex items-center justify-center gap-2"
            >
              <X className="h-4 w-4" />
              Reject
            </Button>
          </div>
        )}

        {showApproveConfirm && (
          <form
            action={reviewOwnershipClaimAction}
            className="space-y-3 rounded-xl border border-brand/20 bg-brand/5 p-4"
          >
            <input type="hidden" name="claimId" value={claim.id} />
            <input type="hidden" name="action" value="approve" />
            <p className="text-sm font-medium text-slate-900">
              Approve this claim?
            </p>
            <p className="text-xs text-slate-600">
              Ownership will be transferred to {claim.user.name || claim.user.email}. The original owner will lose all edit access.
            </p>
            <div className="flex gap-3">
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
              >
                Confirm Approval
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowApproveConfirm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {showRejectForm && (
          <form
            action={reviewOwnershipClaimAction}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <input type="hidden" name="claimId" value={claim.id} />
            <input type="hidden" name="action" value="reject" />
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Rejection Notes (Optional)
              </label>
              <Textarea
                name="adminNotes"
                rows={3}
                placeholder="Explain why this claim is being rejected..."
                className="mt-1 w-full"
              />
            </div>
            <div className="flex gap-3">
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
              >
                Confirm Rejection
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowRejectForm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

