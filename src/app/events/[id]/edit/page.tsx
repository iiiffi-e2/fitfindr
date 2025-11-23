import { notFound, redirect } from "next/navigation";
import Link from "next/link";

import { EventEditForm } from "@/components/events/event-edit-form";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditEventPage({ params }: Props) {
  const session = await getCurrentUser();
  const { id } = await params;

  if (!session?.user) {
    redirect("/auth/login");
  }

  const event = await prisma.event.findUnique({
    where: { id },
  });

  if (!event) {
    notFound();
  }

  // Verify ownership
  if (event.createdByUserId !== session.user.id) {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">
          Access Denied
        </h1>
        <p className="text-sm text-slate-500">
          You don't have permission to edit this event.
        </p>
        <Link
          href={`/events/${id}`}
          className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white"
        >
          Back to event
        </Link>
      </div>
    );
  }

  const locations = await prisma.location.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase text-slate-500">
          Edit event
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">
          {event.title}
        </h1>
        <p className="text-sm text-slate-500">
          Update the details for this event.
        </p>
      </header>

      <EventEditForm event={event} locations={locations} />
    </div>
  );
}

