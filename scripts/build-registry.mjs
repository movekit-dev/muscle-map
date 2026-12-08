import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const componentPath = "registry/movekit/muscle-map/muscle-map.tsx";
const componentSource = readFileSync(componentPath, "utf8");

const item = {
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name: "muscle-map",
  type: "registry:ui",
  title: "MoveKit Muscle Map",
  description:
    "Interactive front and back anatomical SVG muscle map aligned 1:1 with MoveKit's 16 canonical exercise muscles, including view toggle, selection state, and accessible controls.",
  author: "MoveKit <https://movekit.com>",
  dependencies: [`${pkg.name}@^${pkg.version}`],
  files: [
    {
      path: componentPath,
      type: "registry:ui",
      target: "components/ui/muscle-map.tsx",
      content: componentSource,
    },
  ],
};

const catalog = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "movekit",
  homepage: "https://github.com/movekit-dev/muscle-map",
  items: [
    {
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      author: item.author,
      dependencies: item.dependencies,
      files: [
        {
          path: componentPath,
          type: "registry:ui",
          target: "components/ui/muscle-map.tsx",
        },
      ],
    },
  ],
};

writeFileSync(join("registry", "muscle-map.json"), JSON.stringify(item, null, 2) + "\n");
writeFileSync("registry.json", JSON.stringify(catalog, null, 2) + "\n");
console.log("Built registry.json and registry/muscle-map.json");
