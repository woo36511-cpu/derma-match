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

test("listed and lookup IDs share the existing fit query across live 20-24 character IDs", async () => {
  const lookup = "lookup:cosrx:674";
  const listed21 = "listed:9e13d6da74dff6f5742df";
  const listed22 = "listed:c54981afd420071bee0600";
  const listed23 = "listed:ce225982091ecb2e6dcf765";
  const listed24 = "listed:4a1746fcbf0c2a0dbbe98e18";
  const limit = jest.fn().mockResolvedValue({data:[],error:null});
  const inFilter = jest.fn().mockReturnValue({limit});
  const select = jest.fn().mockReturnValue({in:inFilter});
  getSupabaseClient.mockReturnValue({from:jest.fn().mockReturnValue({select})});
  await loadProductExperienceFit([
    lookup,
    listed21,
    listed22,
    listed23,
    listed24,
    listed21,
    "listed:1234567890123456789",
    "listed:1234567890123456789012345",
    "listed:12345678901234567890gg",
    "manual:test",
    "56",
  ]);
  expect(inFilter).toHaveBeenCalledWith("product_id",[
    lookup,
    listed21,
    listed22,
    listed23,
    listed24,
  ]);
});
