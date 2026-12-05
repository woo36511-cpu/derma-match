import { render, fireEvent, screen } from "@testing-library/react";
import { ProductPhoto } from "./ProductPhoto";

test("photo card renders a valid source and falls back on image error", () => {
  render(<ProductPhoto product={{id:"photo-audit-fixture", name:"Audit fixture", image:"https://example.org/fixture.jpg"}} />);
  const image=screen.getByRole("img",{name:"Audit fixture"});
  expect(image.getAttribute("src")).toBe("https://example.org/fixture.jpg");
  fireEvent.error(image);
  expect(screen.getByText("사진 없음")).toBeTruthy();
});
test("missing image uses a placeholder and does not request a fake asset", () => {
  render(<ProductPhoto product={{id:"photo-audit-missing",name:"Missing fixture"}} />);
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText("사진 없음")).toBeTruthy();
});
