import { isProductExperienceAvailable } from "./productExperience";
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
