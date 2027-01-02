"use client";

// Last resort when even the root layout fails: no providers, so the text is static and bilingual.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ru">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "3rem 1.5rem", maxWidth: 640, margin: "0 auto" }}>
        <h1>Что-то пошло не так / Something went wrong</h1>
        <p>Попробуйте ещё раз. / Please try again.</p>
        <button type="button" onClick={() => reset()}>Попробовать снова / Try again</button>
      </body>
    </html>
  );
}
