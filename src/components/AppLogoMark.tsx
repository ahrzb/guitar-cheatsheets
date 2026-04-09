const base = import.meta.env.BASE_URL;

/** In-app mark: light vs dark assets track `html.dark` (see index.html theme script). */
export default function AppLogoMark({ className = 'h-8 w-8 shrink-0' }: { className?: string }) {
  return (
    <>
      <img
        src={`${base}logo-app-light.svg`}
        alt=""
        decoding="async"
        draggable={false}
        className={`${className} dark:hidden`}
      />
      <img
        src={`${base}logo-app-dark.svg`}
        alt=""
        decoding="async"
        draggable={false}
        className={`${className} hidden dark:block`}
      />
    </>
  );
}
