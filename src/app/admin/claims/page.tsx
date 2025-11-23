import { redirect } from "next/navigation";
import { ClaimStatus } from "@prisma/client";

import { ClaimReviewCard } from "@/components/admin/claim-review-card";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export default async function AdminClaimsPage() {
  const session = await getCurrentUser();

  if (!session?.user) {
    redirect("/auth/login");
  }

  // Verify admin status
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  if (!user?.isAdmin) {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">
          Access Denied
        </h1>
        <p className="text-sm text-slate-500">
          You don't have permission to access this page.
        </p>
      </div>
    );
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
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase text-slate-500">
          Admin Dashboard
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">
          Ownership Claims
        </h1>
        <p className="text-sm text-slate-500">
          Review and approve or reject ownership claims.
        </p>
      </header>

      {claims.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No pending ownership claims.
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => (
            <ClaimReviewCard key={claim.id} claim={claim as any} />
          ))}
        </div>
      )}
    </div>
  );
}

