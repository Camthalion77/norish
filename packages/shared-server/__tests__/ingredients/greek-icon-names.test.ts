// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { IconNode } from "@norish/db/repositories/ingredient-icons";
import { GREEK_ICON_NAMES, greekIconOffId } from "@norish/shared-server/ingredients/greek-icon-names";
import { chooseIcon, shippedIconSet } from "@norish/shared-server/ingredients/icons";

const cases = [
  ["καρότο τριμμένο", "en:carrot"],
  ["ζουμερό πορτοκάλι", "en:orange"],
  ["0,3 κ.γ. αλάτι", "en:salt"],
  ["αλεύρι που φουσκώνει μόνο του", "en:flour"],
  ["8× κ.σ. ελαιόλαδο", "en:olive-oil"],
  ["κ.σ. ρίγανη", "en:oregano"],
  ["4 κ.σ. νερό", "en:water"],
  ["ΝΤΟΜΆΤΕΣ", "en:tomato"],
  ["ΜΑΪΝΤΑΝΌΣ", "en:parsley"],
  ["χυμός πορτοκαλιού", "en:orange-juice"],
  ["σκελίδες σκόρδου", "en:garlic-clove"],
] as const;

const node = (name: string, extra: Partial<IconNode> = {}): IconNode => ({
  id: "food",
  name,
  parentId: null,
  offId: null,
  icon: null,
  householdId: "household",
  ...extra,
});

describe("Greek ingredient icon fallback", () => {
  it.each(cases)("recognises %s as %s", (name, offId) => {
    expect(greekIconOffId(name)).toBe(offId);
    const set = shippedIconSet();

    expect(chooseIcon("food", new Map([["food", node(name)]]), set)).toBe(set.icons[offId]);
  });

  it("uses only IDs from the existing shipped icon set", () => {
    const { icons } = shippedIconSet();

    for (const [offId, names] of Object.entries(GREEK_ICON_NAMES)) {
      expect(icons[offId]).toBeDefined();
      for (const name of names) expect(greekIconOffId(name)).toBe(offId);
    }
  });

  it.each(["onion", "άγνωστο υλικό", "σούπα με καρότο", "γάλα καρύδας"])(
    "does not guess at %s",
    (name) => {
      expect(greekIconOffId(name)).toBeUndefined();
      expect(chooseIcon("food", new Map([["food", node(name)]]), shippedIconSet())).toBeNull();
    }
  );

  it("never replaces an own, shipped, or inherited icon", () => {
    const set = shippedIconSet();
    const own = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.webp";
    const nodes = new Map<string, IconNode>([
      ["parent", node("onion", { id: "parent", offId: "en:onion" })],
      ["food", node("καρότο", { parentId: "parent", offId: "en:tomato", icon: own })],
    ]);

    expect(chooseIcon("food", nodes, set)).toBe(own);
    nodes.set("food", node("καρότο", { parentId: "parent", offId: "en:tomato" }));
    expect(chooseIcon("food", nodes, set)).toBe(set.icons["en:tomato"]);
    nodes.set("food", node("καρότο", { parentId: "parent" }));
    expect(chooseIcon("food", nodes, set)).toBe(set.icons["en:onion"]);
    nodes.set("food", node("καρότο"));
    expect(chooseIcon("food", nodes, set)).toBe(set.icons["en:carrot"]);
    expect(chooseIcon("missing", nodes, set)).toBeNull();
  });
});
