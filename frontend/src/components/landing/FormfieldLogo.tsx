export function FormfieldLogo({ darkText = false }: { darkText?: boolean }) {
  return <span className="ff-logo" style={{ color: darkText ? "#2a222b" : undefined }}>
    <svg viewBox="0 0 36 26" width="36" height="26" fill="currentColor" aria-hidden="true">
      <rect x="1" y="1" width="9" height="24" rx="4.5" />
      <path d="M14 6a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v2a4 4 0 0 1-4 4H20v8a5 5 0 0 1-5 5h-1z"/>
    </svg><span>Formfield</span>
  </span>;
}
