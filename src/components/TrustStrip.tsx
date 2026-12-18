const stats = [
  { value: "Tesla & EVs", label: "Model S, 3, X, Y, Cybertruck & other EV makes" },
  { value: "Same-Day", label: "Low-voltage battery service may be available" },
  { value: "Toolbox 3", label: "Licensed diagnostic access" },
  { value: "U.S. Marine", label: "Veteran-owned and operated" },
];

export default function TrustStrip() {
  return (
    <div className="bg-brand-action">
      <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4">
        {stats.map(({ value, label }, i) => (
          <div
            key={value}
            className={`px-6 py-5 text-center ${
              i < stats.length - 1 ? "border-r border-white/20" : ""
            }`}
          >
            <span className="font-display font-semibold text-white text-lg sm:text-xl tracking-wide block">
              {value}
            </span>
            <span className="font-body text-white/80 text-xs mt-1 block leading-snug">
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
