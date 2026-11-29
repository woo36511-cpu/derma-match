import { fireEvent, render, screen } from "@testing-library/react";
import { ProductPhoto } from "./ProductPhoto";

test("a corrected photo falls back to the original and hides the browser's broken image on failure", () => {
  render(<ProductPhoto product={{ id: 91, name: "인요에 토너", image: "https://example.test/original.jpg" }} />);
  expect(screen.getByRole("img", { name: "인요에 토너" })).toHaveAttribute("src", expect.stringContaining("25521d"));
  fireEvent.error(screen.getByRole("img", { name: "인요에 토너" }));
  expect(screen.getByRole("img", { name: "인요에 토너" })).toHaveAttribute("src", "https://example.test/original.jpg");
  fireEvent.error(screen.getByRole("img", { name: "인요에 토너" }));
  expect(screen.queryByRole("img", { name: "인요에 토너" })).not.toBeInTheDocument();
  expect(screen.getByText("사진 없음")).toBeVisible();
});

test("a store placeholder is never rendered as a product image", () => {
  render(<ProductPhoto product={{ name: "크림", image: "https://example.test/moa/img/default/empty_thumb.png" }} />);
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});

test("bundled product photos load first, then try the alternate source before showing a fallback", () => {
  render(<ProductPhoto product={{ id: 82, name: "테스트 제품", image: "/products/catalog-81.webp" }} />);
  const photo = () => screen.getByRole("img", { name: "테스트 제품" });
  expect(photo()).toHaveAttribute("src", "/products/catalog-81.webp");
  fireEvent.error(photo());
  expect(photo()).toHaveAttribute("src", expect.stringMatching(/^https:/));
  fireEvent.error(photo());
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(screen.getByText("사진 없음")).toBeVisible();
});

test("a catalog image mirrored on the site keeps the original address as a fallback", () => {
  const source = "https://www.skin1004korea.com/web/product/big/202604/fa267cb1f4f228ec6316c6030d8df19b.png";
  render(<ProductPhoto product={{ name: "히알루-시카 워터핏 선 세럼", image: source }} />);
  const photo = () => screen.getByRole("img", { name: "히알루-시카 워터핏 선 세럼" });
  expect(photo()).toHaveAttribute("src", "/products/skin1004-sunscreen.webp");
  fireEvent.error(photo());
  expect(photo()).toHaveAttribute("src", source);
});
