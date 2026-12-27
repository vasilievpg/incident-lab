import { products } from "./store.ts";

export function searchProducts(params: URLSearchParams) {
  // Support both 'q' and 'query' parameters for search
  const query = params.get("q") ?? params.get("query");
  if (query === null) throw new Error("Missing required search parameter q or query");
  return products().filter((product) => product.name.toLowerCase().includes(query.toLowerCase()));
}
