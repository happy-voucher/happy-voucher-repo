// Blueprint grid behind a section, with blue "crossings": two accent lines
// meeting at a pulsing point, snapped to the grid. The cursor spotlight
// (effects.jsx) lights the grid up inside any .u-gridzone-host.
export function GridZone({
  variant = "",
  crosses = [],
}: {
  variant?: string;
  crosses?: [number, number][];
}) {
  return (
    <div className={`u-gridzone u-gridzone-${variant}`} aria-hidden="true">
      <div className="u-grid-base" />
      <div className="u-grid-spot" />
      {crosses.map(([x, y], index) => (
        <span
          key={index}
          className="u-cross"
          style={{ "--x": `${x}%`, "--y": `${y}%`, "--d": `${index * -1.7}s` }}
        >
          <i className="u-cross-h" />
          <i className="u-cross-v" />
          <b />
        </span>
      ))}
    </div>
  );
}
