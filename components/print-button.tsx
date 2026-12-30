"use client";

export function PrintButton() {
  return <button className="admin-button" type="button" onClick={() => window.print()}>Печать или сохранить в PDF</button>;
}
