interface BannerArtProps {
  image: string;
  lightEdge?: boolean;
}

// Keep tall subjects inside shallow desktop banners. The edge color extends
// the scene behind the brand text on wide screens.
const sceneEdges: Record<string, string> = {
  "trade-hub": "#032c1c",
  "pineapple-stack": "#773600",
  nomad: "#0b241c",
};

export default function BannerArt({ image, lightEdge = false }: BannerArtProps) {
  const edge = sceneEdges[image];
  return (
    <div
      className="pointer-events-none absolute inset-y-0 right-0 w-[55%] [container-type:size] [mask-image:linear-gradient(to_right,transparent_1%,black_50%)] opacity-30 sm:opacity-60 lg:opacity-100"
      style={edge ? { background: "linear-gradient(to right, white 22%, " + edge + " 76%)" } : undefined}
      aria-hidden="true"
    >
      <img
        src={`/banners/${image}.webp`}
        alt=""
        className="mx-auto h-full w-full object-cover"
        style={edge ? {
          maxWidth: image === "pineapple-stack" ? "300cqh" : "390cqh",
          maskImage: "linear-gradient(to right, transparent, black 22% 77%, transparent)",
        } : undefined}
      />
      <div
        className={
          lightEdge
            ? "absolute inset-0 bg-linear-to-r from-transparent from-45% to-white/85"
            : "absolute inset-0 bg-linear-to-r from-transparent from-55% to-slate-950/70"
        }
      />
    </div>
  );
}
