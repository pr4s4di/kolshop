import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cloneElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { XIcon } from "@/components/icons";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "soft";
  size?: "lg" | "md" | "sm";
};

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return <button className={cn("btn", `btn-${variant}`, `btn-${size}`, className)} {...props} />;
}

export function Card({ className, ...props }: { className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("card", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const errorId = error && htmlFor ? `${htmlFor}-error` : undefined;
  // Keep the error message programmatically tied to its control, and expose the
  // invalid state so assistive tech hears it when the field receives focus.
  const control = isValidElement(children)
    ? cloneElement(
        children as ReactElement<{ "aria-invalid"?: boolean; "aria-describedby"?: string }>,
        {
          "aria-invalid": error ? true : undefined,
          "aria-describedby": errorId,
        },
      )
    : children;

  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">
        {label}
      </label>
      {control}
      {error ? (
        <p className="field-error" id={errorId}>
          <XIcon className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

export function Input({ invalid, className, ...props }: InputProps) {
  return <input className={cn("input", invalid && "input-error", className)} {...props} />;
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };

export function Textarea({ invalid, className, ...props }: TextareaProps) {
  return <textarea className={cn("input resize-none", invalid && "input-error", className)} {...props} />;
}

export function Chip({
  active,
  className,
  ...props
}: { active?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn("chip", active ? "chip-active" : "chip-idle", className)} {...props} />;
}

export function SectionHeading({
  kicker,
  title,
  description,
}: {
  kicker?: string;
  title: string;
  description?: string;
}) {
  return (
    <div>
      {kicker && <p className="section-kicker">{kicker}</p>}
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-espresso-900 sm:text-4xl">
        {title}
      </h1>
      {description && <p className="mt-2 max-w-xl text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  headingLevel = 2,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
      <div className="grid h-20 w-20 place-items-center rounded-full bg-cream-100 text-espresso-500">
        {icon}
      </div>
      <Heading className="mt-5 font-display text-2xl font-semibold text-espresso-900">{title}</Heading>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
