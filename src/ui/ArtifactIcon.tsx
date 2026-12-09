export function ArtifactIcon({
  form,
  size = 17,
}: {
  form: 'content' | 'reference'
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {form === 'reference' ? (
        <>
          <path d="m8 12 4-4M7 13l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M13 7l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0" />
        </>
      ) : (
        <>
          <rect x="2" y="2" width="16" height="16" rx="2" />
          <circle cx="7" cy="7" r="1.5" />
          <path d="m3 16 5-5 3 3 3-5 4 7" />
        </>
      )}
    </svg>
  )
}
