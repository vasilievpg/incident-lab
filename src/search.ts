import { products } from "./store.ts";

export function searchProducts(params: URLSearchParams) {
  // If 'q' param missing but 'query' param present, swap key to 'q'
  if (!params.has("q") && params.has("query")) {
    const value = params.get("query");
    if (value !== null) {
      params.delete("query");
      params.set("q", value);
    }
  }

  const query = params.get("q");
  if (query === null) throw new Error("Missing required search parameter q");
  return products().filter((product) => product.name.toLowerCase().includes(query.toLowerCase()));
}
