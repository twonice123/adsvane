// Explore order, like a social app's "algorithm":
// - about 2 of every 3 posts come from the kinds of businesses you open most,
//   the rest are a mix of everything else;
// - the same business doesn't show twice in a row when anything else is left;
// - posts you've already opened move to the end, so you see new ones first;
// - when we know where you are, posts from businesses close to you come first
//   (ring 0 = closest), so shops get seen by people around them.
export type Item = { id: string; business: string; category: string };

export function rankExplore<T extends Item>(posts: T[], likes: Map<string, number>, seen: Set<string>, ring: (business: string) => number = () => 0): T[] {
  const fresh = posts.filter((p) => !seen.has(p.id));
  const old = posts.filter((p) => seen.has(p.id));
  const rings = [...new Set(posts.map((p) => ring(p.business)))].sort((a, b) => a - b);
  const pools = [fresh, old].flatMap((g) => rings.map((r) => g.filter((p) => ring(p.business) === r)));
  const out: T[] = [];
  for (const pool of pools) {
    // Favourite kinds first, ordered by how much you open them, newest first inside.
    const fav = pool.filter((p) => (likes.get(p.category) || 0) > 0).sort((a, b) => (likes.get(b.category) || 0) - (likes.get(a.category) || 0));
    const rest = pool.filter((p) => !(likes.get(p.category) || 0));
    let slot = 0;
    while (fav.length || rest.length) {
      const want = slot++ % 3 === 2 ? rest : fav;
      const from = want.length ? want : want === fav ? rest : fav;
      const recent = out.slice(-2).map((p) => p.business);
      let k = from.findIndex((p) => !recent.includes(p.business));
      if (k < 0) k = 0;
      out.push(from.splice(k, 1)[0]);
    }
  }
  return out;
}
