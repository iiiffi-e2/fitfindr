import { notFound, redirect } from "next/navigation";
import { LocationCategory } from "@prisma/client";
import Link from "next/link";

import { LocationEditForm } from "@/components/locations/location-edit-form";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

const categories = Object.values(LocationCategory);

export default async function EditLocationPage({ params }: Props) {
  const session = await getCurrentUser();
  const { id } = await params;

  if (!session?.user) {
    redirect("/auth/login");
  }

  const location = await prisma.location.findUnique({
    where: { id },
  });

  if (!location) {
    notFound();
  }

  // Verify ownership
  if (location.createdByUserId !== session.user.id) {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">
          Access Denied
        </h1>
        <p className="text-sm text-slate-500">
          You don't have permission to edit this location.
        </p>
        <Link
          href={`/locations/${id}`}
          className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white"
        >
          Back to location
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase text-slate-500">
          Edit location
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">
          {location.name}
        </h1>
        <p className="text-sm text-slate-500">
          Update the details for this location.
        </p>
      </header>

      <LocationEditForm location={location} categories={categories} />
    </div>
  );
}

