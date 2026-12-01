import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Input, Select, Textarea } from "./form-controls";

describe("form controls", () => {
  it("accepts text, textarea, and select input", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <label>
          Title
          <Input aria-label="Title" />
        </label>
        <label>
          Description
          <Textarea aria-label="Description" />
        </label>
        <label>
          Category
          <Select aria-label="Category">
            <option value="technology">Technology</option>
          </Select>
        </label>
      </form>,
    );

    await user.type(screen.getByRole("textbox", { name: "Title" }), "Launch campaign");
    await user.type(screen.getByRole("textbox", { name: "Description" }), "A detailed offer");
    await user.selectOptions(screen.getByRole("combobox", { name: "Category" }), "technology");

    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Launch campaign");
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue("A detailed offer");
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveValue("technology");
  });
});
