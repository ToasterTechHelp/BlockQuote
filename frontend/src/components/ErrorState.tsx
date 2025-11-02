type Props = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = 'Something went wrong.',
  description = 'Please try again.',
  onRetry,
}: Props) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-700">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-rose-600">{description}</p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-3 rounded-md bg-rose-600 px-3 py-1 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
