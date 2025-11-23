"use client";

import { useState, useRef, useEffect } from "react";
import { X, Upload, File } from "lucide-react";
import { useFormStatus } from "react-dom";

import { submitOwnershipClaimAction } from "@/actions/ownership-claim-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/actions/types";

type Props = {
  itemType: "location" | "event";
  itemId: string;
  onClose: () => void;
};

export function ClaimOwnershipModal({
  itemType,
  itemId,
  onClose,
}: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [state, setState] = useState<ActionState<{ id: string }>>({
    success: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const errorFor = (field: string) => state.errors?.[field]?.[0];

  useEffect(() => {
    if (state.success) {
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  }, [state.success, onClose]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setState({ success: false });

    const formData = new FormData(e.currentTarget);
    formData.append("itemType", itemType.toUpperCase());
    formData.append("itemId", itemId);

    // Convert files to data URLs (in production, upload to storage service first)
    const documentUrls: string[] = [];
    for (const file of files) {
      const reader = new FileReader();
      const promise = new Promise<string>((resolve) => {
        reader.onload = (e) => {
          resolve(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      });
      const dataUrl = await promise;
      documentUrls.push(dataUrl);
    }

    if (documentUrls.length > 0) {
      formData.append("verificationDocuments", JSON.stringify(documentUrls));
    }

    const result = await submitOwnershipClaimAction(undefined, formData);
    setState(result);
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 p-6">
          <h2 className="text-2xl font-semibold text-slate-900">
            Claim Ownership
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="p-6">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Justification <span className="text-rose-600">*</span>
              </label>
              <p className="mb-2 text-xs text-slate-500">
                Please explain why you should own this {itemType}. Include
                details about your relationship to the business or event.
              </p>
              <Textarea
                name="justification"
                placeholder="I am the owner/manager of this location and would like to manage the page..."
                rows={6}
                required
                className="w-full"
              />
              {errorFor("justification") && (
                <p className="mt-1 text-xs font-semibold text-rose-600">
                  {errorFor("justification")}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Verification Documents (Optional)
              </label>
              <p className="mb-2 text-xs text-slate-500">
                Upload documents that verify your ownership (e.g., business
                license, email from business domain, official documentation).
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm font-medium text-slate-700 hover:border-brand hover:bg-brand/5"
              >
                <Upload className="h-5 w-5" />
                Upload Files
              </button>

              {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div className="flex items-center gap-3">
                        <File className="h-4 w-4 text-slate-400" />
                        <span className="text-sm text-slate-700">
                          {file.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({(file.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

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

            <div className="flex gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                className="flex-1"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                isLoading={isSubmitting}
              >
                Submit Claim
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
