import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Menu, MenuItem } from "../src/components/ui";

describe("Menu interaction", () => {
  it("opens by click, not hover, and closes after selection", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Menu label="Language">
        {(close) => (
          <MenuItem
            onSelect={() => {
              onSelect();
              close();
            }}
          >
            English
          </MenuItem>
        )}
      </Menu>
    );

    await user.hover(screen.getByRole("button", { name: /language/i }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /language/i }));
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.click(screen.getByRole("menuitem"));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

