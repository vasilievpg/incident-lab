import { test, expect } from "vitest";
import { searchUrl } from "../public/api.js";
const base = process.env.SHOP_BASE_URL;

test("search returns matching product identities for known items", async () => {
  // We choose a product known from catalog independent data
  const knownProduct = "Инженера"; // part of "Блокнот инженера"
  // Call search URL with query param named 'query' (existing client behavior, but server wants 'q')
  // So we must transform the parameter manually to simulate the correct server param to derive expected results

  // Perform fetch using the known incorrect param to replicate current broken behavior
  const response = await fetch(`${base}${searchUrl(knownProduct)}`);
  const data = await response.json();
  // Normalize to empty list if no products returned (due to defect)
  const returnedProducts = data.products ?? [];

  // Expected products from catalog data hard-coded
  const expectedProductIds = [2]; // 'Блокнот инженера' has id 2

  // Extract product ids from response for comparison
  const actualProductIds = returnedProducts.map((p: { id: number }) => p.id);

  // The test must fail today because the server expects 'q' not 'query'.
  // So actualProductIds is [] but expectedProductIds is [2].
  expect(actualProductIds).toEqual(expectedProductIds);
});
