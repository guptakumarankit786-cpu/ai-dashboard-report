"use client";

import { useFormStatus } from "react-dom";

type Props = React.ComponentProps<"button"> & {
  /** Label shown while the form's action runs. */
  pendingText?: string;
  /** When set, asks this question first and cancels the submit unless confirmed. */
  confirm?: string;
};

/** Submit button for server-action forms: disables itself and shows progress while pending. */
export function SubmitButton({ pendingText, confirm, className = "btn-primary", children, disabled, onClick, ...rest }: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      {...rest}
      className={className}
      disabled={pending || disabled}
      aria-busy={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
        onClick?.(e);
      }}
    >
      {pending ? (pendingText ?? children) : children}
    </button>
  );
}
