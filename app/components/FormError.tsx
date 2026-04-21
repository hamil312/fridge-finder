// Small reusable inline error banner for auth forms

interface FormErrorProps {
  message: string | null;
}

export default function FormError({ message }: FormErrorProps) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="form-error"
    >
      <span className="form-error-icon">⚠️</span>
      {message}
    </div>
  );
}
