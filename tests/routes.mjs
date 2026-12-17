import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log("error", m.text().slice(0, 150));
  });
  page.setDefaultTimeout(10000);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 980 });
    for (const path of [
      "dashboard",
      "live",
      "calls",
      "calls/z12",
      "campaigns",
      "campaigns/k0",
      "campaigns/new",
      "companies",
      "companies/b0",
      "contacts",
      "opportunities",
      "tasks",
      "agents",
      "agents/a1",
      "assistant",
      "analytics",
      "analytics?tab=1",
      "analytics?tab=2",
      "analytics?tab=3",
      "analytics?tab=4",
      "notifications",
      "settings",
      "telephony",
    ]) {
      await page.goto(
        (process.env.BASE_URL || "http://127.0.0.1:4173") + "/" + path,
      );
      await page.waitForSelector(".workspace", { timeout: 8000 });
      const heading = page.locator("header.top h1");
      if (
        (await page.locator("h1").count()) !== 1 ||
        !(await heading.innerText()).trim()
      )
        errors.push("page heading " + path);
      if (path === "companies") {
        if (width === 390) {
          const details = page
            .getByRole("button", { name: "Подробности" })
            .first();
          await details.click();
          await page.locator(".row-fields").waitFor();
          await details.click();
        }
        await page.screenshot({ path: ".tmp-companies-" + width + ".png" });
      }
      if (path === "calls") {
        await page.locator(".filters summary").click();
        await page.locator(".filters select").first().waitFor();
        await page.locator(".filters summary").click();
      }
      if (path === "dashboard") {
        await page.waitForTimeout(400);
        await page.screenshot({ path: ".tmp-" + width + ".png" });
      }
      const size = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      if (size > width)
        errors.push("overflow " + width + " " + path + " " + size);
    }
    await page.locator("[data-sidebar=trigger]").click();
    const nav = page.locator('[data-sidebar="sidebar"]:visible').first();
    const menuLabels = await nav
      .locator('[data-sidebar="menu-button"]')
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-label")),
      );
    const expectedLabels = ["CRM", "Звонки", "Чат с нейронкой", "Настройки"];
    if (JSON.stringify(menuLabels) !== JSON.stringify(expectedLabels))
      errors.push("unexpected sidebar items at width " + width);
    await nav.getByRole("button", { name: "CRM", exact: true }).click();
    await nav.locator('a[href="/companies"]').click();
    await page.waitForURL("**/companies");
    if (width === 390) {
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      await page.locator("[data-sidebar=trigger]").click();
    }
    await nav.getByRole("link", { name: "Звонки", exact: true }).click();
    await page.waitForURL("**/calls");
    if (width === 1440) {
      await nav.getByRole("link", { name: "Кампании", exact: true }).click();
      await page.waitForURL("**/campaigns");
    }
    if (width === 390) {
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      await page.locator("[data-sidebar=trigger]").click();
    }
    await nav
      .getByRole("link", { name: "Чат с нейронкой", exact: true })
      .click();
    await page.waitForURL("**/assistant");
    if (width === 390)
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    console.log(width, "ok");
  }
  await page.locator("[data-sidebar=trigger]").click();
  await page.getByRole("dialog").locator('a[href="/settings"]').first().click();
  await page.locator("#name").fill("Демо Профиль");
  await page.locator(".workspace form button").click();
  await page.waitForTimeout(350);
  await page.reload();
  await page.waitForSelector("#name");
  if ((await page.inputValue("#name")) !== "Демо Профиль")
    errors.push("persistence");
  page.on("dialog", (d) => d.accept());
  await page.getByText("Сбросить демоданные").click();
  await page.waitForURL("**/dashboard");
  if (
    !(await page.getByText("Алексей Смирнов").count()) &&
    (await page.evaluate(() =>
      localStorage.getItem("agro-demo-v1")?.includes("Демо Профиль"),
    ))
  )
    errors.push("reset");
  if (errors.length) throw Error(errors.join(", "));
  console.log("Mobile menu, persistence and reset OK");
} finally {
  await browser.close();
}
