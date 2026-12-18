interface AdminErrorAlertProps {
  title?: string;
  message: string;
}

/** Standard alert banner for admin server/action load errors. */
export function AdminErrorAlert({ title, message }: AdminErrorAlertProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
    >
      {title && <p className="font-semibold">{title}</p>}
      <p className={title ? "mt-1 text-xs text-red-600" : undefined}>{message}</p>
    </div>
  );
}
