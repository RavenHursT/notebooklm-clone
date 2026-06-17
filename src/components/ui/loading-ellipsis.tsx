export const LoadingEllipsis = () => (
  <span
    className="
      inline-flex
      w-[1.25rem]
      justify-start
    "
    aria-hidden
  >
    {[0, 1, 2].map((index) => (
      <span
        key={index}
        className="
          animate-ellipsis-dot
          opacity-0
        "
        style={{ animationDelay: `${index * 200}ms` }}
      >
        .
      </span>
    ))}
  </span>
)
