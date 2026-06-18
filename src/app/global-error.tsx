"use client";

type GlobalErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

const GlobalErrorPage = ({ reset }: GlobalErrorPageProps) => (
  <html lang="en">
    <body
      className="
        flex
        min-h-screen
        items-center
        justify-center
        p-6
        font-sans
      "
    >
      <div
        className="
          flex
          w-full
          max-w-md
          flex-col
          gap-4
          rounded-xl
          border
          p-6
        "
      >
        <h1 className="text-xl font-semibold">Application error</h1>
        <p className="text-sm opacity-80">
          A critical error occurred. Try reloading the page.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="
            rounded-md
            bg-black
            px-4
            py-2
            text-sm
            text-white
          "
        >
          Try again
        </button>
      </div>
    </body>
  </html>
);

export default GlobalErrorPage;
