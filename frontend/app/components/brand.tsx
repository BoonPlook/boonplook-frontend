export function Brand() {
  return (
    <div className="brand-lockup" aria-label="บุญปลูก Boon Plook">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M25.5 6.5C16 6.6 8.6 9.6 7.2 17c-.7 3.8 1.8 6.4 5 6.1 7.4-.7 10.2-8.6 13.3-16.6Z" fill="currentColor" />
          <path d="M7.2 26c2.4-6.2 6.5-10.2 12.4-13.6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        </svg>
      </span>
      <span className="brand-copy">
        <strong>บุญปลูก</strong>
        <span>Boon Plook</span>
      </span>
    </div>
  );
}
