"use client";

import type { ReactNode } from "react";
import { EventType, type Event, type Location } from "@prisma/client";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";

import { updateEventAction } from "@/actions/event-actions";
import type { ActionState } from "@/actions/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  event: Event;
  locations: Location[];
};

const defaultState: ActionState<{ id: string }> = {
  success: false,
};

export function EventEditForm({ event, locations }: Props) {
  const router = useRouter();
  const [state, action] = useActionState(updateEventAction, defaultState);
  const errorFor = (field: string) => state.errors?.[field]?.[0];

  // Redirect to the event page on success
  useEffect(() => {
    if (state.success && state.data?.id) {
      router.push(`/events/${state.data.id}`);
    }
  }, [state.success, state.data?.id, router]);

  // Format datetime-local value from Date
  const formatDateTimeLocal = (date: Date | null) => {
    if (!date) return "";
    const d = new Date(date);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };

  return (
    <form
      action={action}
      className="space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
    >
      <input type="hidden" name="id" value={event.id} />
      <Field label="Title" error={errorFor("title")}>
        <Input
          name="title"
          placeholder="Sunrise Social Run"
          required
          defaultValue={event.title}
        />
      </Field>
      <Field label="Description" error={errorFor("description")}>
        <Textarea
          name="description"
          placeholder="What should people know before they show up?"
          rows={4}
          required
          defaultValue={event.description}
        />
      </Field>
      <Field label="Event type" error={errorFor("eventType")}>
        <Select name="eventType" required defaultValue={event.eventType}>
          {Object.values(EventType).map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Location" error={errorFor("locationId")}>
        <Select name="locationId" required defaultValue={event.locationId}>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name} · {location.city}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date & time" error={errorFor("startDateTime")}>
          <Input
            name="startDateTime"
            type="datetime-local"
            required
            defaultValue={formatDateTimeLocal(event.startDateTime)}
          />
        </Field>
        <Field label="End date & time" error={errorFor("endDateTime")}>
          <Input
            name="endDateTime"
            type="datetime-local"
            defaultValue={formatDateTimeLocal(event.endDateTime)}
          />
        </Field>
      </div>
      <Field label="Recurring rule">
        <Input
          name="recurringRule"
          placeholder="Every Tuesday at 7pm"
          autoComplete="off"
          defaultValue={event.recurringRule || ""}
        />
      </Field>

      {state.message && (
        <p
          className={
            state.success
              ? "text-sm font-semibold text-brand"
              : "text-sm font-semibold text-rose-600"
          }
        >
          {state.message}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" isLoading={pending}>
      Update event
    </Button>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="space-y-1 text-sm font-medium text-slate-700">
      <span>{label}</span>
      {children}
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
    </label>
  );
}

