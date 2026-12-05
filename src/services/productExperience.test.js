import { isProductExperienceAvailable, loadProductExperienceFit } from "./productExperience";
import { getSupabaseClient } from "./supabaseClient";

jest.mock("./supabaseClient");

test.each([[204, false], [200, true], [206, true]])("only an accessible experience table enables collection (%s)", async (status, available) => {
  const limit = jest.fn().mockResolvedValue({ error: null, status });
  const select = jest.fn().mockReturnValue({ limit });
  const from = jest.fn().mockReturnValue({ select });
  getSupabaseClient.mockReturnValue({ from });
  expect(await isProductExperienceAvailable()).toBe(available);
  expect(from).toHaveBeenCalledWith("recheck_product_experiences");
  expect(select).toHaveBeenCalledWith("product_id", { head: true });
  expect(limit).toHaveBeenCalledWith(1);
});

test("listed and lookup IDs share the existing fit query without duplicates", async () => {
  const lookup = "lookup:cosrx:674", listed = "listed:4a1746fcbf0c2a0dbbe98e18";
  const limit = jest.fn().mockResolvedValue({data:[],error:null});
  const inFilter = jest.fn().mockReturnValue({limit});
  const select = jest.fn().mockReturnValue({in:inFilter});
  getSupabaseClient.mockReturnValue({from:jest.fn().mockReturnValue({select})});
  await loadProductExperienceFit([lookup,listed,listed,"listed:invalid","manual:test","56"]);
  expect(inFilter).toHaveBeenCalledWith("product_id",[lookup,listed]);
});
