// @vitest-environment node

import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";
import { describe, expect, it } from "vitest";

const appDirectory = fileURLToPath(new URL("../app/(app)/", import.meta.url));

describe("业务页面底部返回导航", () => {
  it("主导航使用共享布局，登记进场使用顶部返回，其余业务页保留底部返回", () => {
    const navigationPages = new Set([
      join("(tabs)", "(parking)", "page.tsx"),
      join("(tabs)", "settings", "page.tsx"),
      join("(tabs)", "reminders", "page.tsx"),
    ]);
    const pages = [...globSync("**/page.tsx", { cwd: appDirectory })];
    expect(pages.length).toBeGreaterThan(0);
    const mainLayout = readFileSync(
      join(appDirectory, "(tabs)", "layout.tsx"),
      "utf8",
    );
    expect(mainLayout).toContain("<HomeNavigation />");
    for (const path of navigationPages) {
      expect(pages).toContain(path);
    }

    const checkInPage = join("slots", "[code]", "check-in", "page.tsx");
    expect(pages).toContain(checkInPage);
    const missing: string[] = [];
    for (const path of pages) {
      let source = readFileSync(join(appDirectory, path), "utf8");
      if (path === checkInPage) {
        expect(source).toContain("<CheckInForm ");
        source = readFileSync(
          new URL(
            "./components/organisms/parkingSessions/CheckInForm/CheckInForm.tsx",
            import.meta.url,
          ),
          "utf8",
        );
      }
      const file = ts.createSourceFile(
        path,
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      let hasPageShell = false;
      const visit = (node: ts.Node) => {
        if (
          (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
          node.tagName.getText(file) === "PageShell"
        ) {
          hasPageShell = true;
          const hasBackHref = node.attributes.properties.some(
            (property) =>
              ts.isJsxAttribute(property) &&
              property.name.getText(file) === "backHref",
          );
          const hasHomeNavigation = node.attributes.properties.some(
            (property) =>
              ts.isJsxAttribute(property) &&
              property.name.getText(file) === "footer" &&
              property.initializer?.getText(file).includes("<HomeNavigation"),
          );
          if (navigationPages.has(path)) {
            const embedded = node.attributes.properties.some(
              (property) =>
                ts.isJsxAttribute(property) &&
                property.name.getText(file) === "embedded",
            );
            if (!embedded || hasHomeNavigation || hasBackHref) {
              missing.push(path);
            }
          } else if (path === checkInPage) {
            const hasHeader = node.attributes.properties.some(
              (property) =>
                ts.isJsxAttribute(property) &&
                property.name.getText(file) === "headerContent" &&
                property.initializer?.getText(file).includes("<CheckInHeader"),
            );
            if (!hasHeader || hasBackHref || hasHomeNavigation) {
              missing.push(path);
            }
          } else if (!hasBackHref) {
            missing.push(path);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(file);
      if (!hasPageShell) missing.push(path + "（未使用 PageShell）");
    }
    expect(missing).toEqual([]);
  });
});

describe("车位操作弹窗加载边界", () => {
  it("移除车位拦截路由，保留首页首次加载骨架", () => {
    const parking = join(appDirectory, "(tabs)", "(parking)");
    expect(existsSync(join(parking, "loading.tsx"))).toBe(true);
    expect(existsSync(join(parking, "@operation"))).toBe(false);
    const page = readFileSync(join(parking, "page.tsx"), "utf8");
    expect(page).toContain("loadSlotOperationViews(now)");
    expect(page).toContain("slotOperations={slotOperations}");
  });
});
