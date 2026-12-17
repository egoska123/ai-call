import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
page.setDefaultTimeout(5000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
const go = async (path) =>
  page.goto((process.env.BASE_URL || "http://127.0.0.1:4173") + path);
const txt = (s) => page.getByText(s, { exact: true }).first();
const click = (s) => txt(s).click();
const data = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("agro-demo-v1")));
try {
  await go("/campaigns/new");
  await page.fill("#name", "Тест зерно");
  await click("Далее");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "test.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Название,Контакт,Телефон,Согласие\nПоле тест,Контакт тест,+70000000000,Да\nБез согласия,Тест,+70000000001,Нет",
      ),
    });
  await txt("Контакт тест").waitFor();
  await click("Далее");
  await click("Далее");
  await click("Далее");
  await click("Тестовый звонок");
  await click("Запустить кампанию");
  await txt("Тест зерно").waitFor();
  const db = await data();
  assert.equal(db.campaigns[0].name, "Тест зерно");
  assert.equal(db.campaigns[0].audience.split(",").length, 1);
  assert.equal(db.calls[0].campaign, db.campaigns[0].id);
  console.log("1 OK");
  await go("/live");
  await click("Пауза симуляции");
  await page.locator(".cards article").nth(1).getByText("Транскрипция").click();
  const dialog = page.getByRole("dialog").last();
  await dialog.getByText("Перехватить", { exact: true }).click();
  await dialog.locator("[title=Завершить]").click();
  await txt("AI-резюме").waitFor();
  await page
    .getByText(/Переведён на менеджера/)
    .first()
    .waitFor();
  console.log("2 OK");
  await go("/calls?status=" + encodeURIComponent("Заинтересован"));
  await page.locator("tbody a").first().click();
  await click("Проверить");
  await page.locator('.workspace a[href^="/companies/"]').first().click();
  await click("Задача");
  await dialog.locator("#name").fill("Проверить партию");
  await dialog.getByText("Сохранить").click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal((await data()).tasks[0].name, "Проверить партию");
  console.log("3 OK");
  await go("/analytics");
  await click("Причины отказов");
  await click("Не устраивает цена");
  await click("Сценарии и реплики");
  await click("Обсуждение условий");
  await page.locator('a[href^="/calls/"]').first().click();
  await txt("AI-резюме").waitFor();
  await page.locator('a[href^="/agents/"]').first().click();
  await txt("Сохранить изменения").waitFor();
  console.log("4 OK");
  await go("/assistant");
  await page
    .getByPlaceholder("Задайте вопрос…")
    .fill("Как идёт кампания Закупка пшеницы · Юг?");
  await page.keyboard.press("Enter");
  await txt("Подробнее →").waitFor();
  await click("Какие основные причины отказов?");
  await page.locator(".chat a.ref").last().waitFor();
  await page.waitForTimeout(2100);
  assert.equal(JSON.parse((await data()).assistant[0].messages).length, 2);
  await page.locator('.chat a[href^="/calls/"]').first().click();
  await txt("AI-резюме").waitFor();
  console.log("5 OK");
  await go("/notifications");
  await page
    .locator("article a")
    .filter({ hasText: "Новая закупочная возможность" })
    .first()
    .click();
  await click("Открыть исходный звонок");
  await txt("AI-резюме").waitFor();
  await page.goBack();
  await dialog.getByLabel("Ответственный").selectOption("Ольга Белова");
  await dialog.getByLabel("Статус").selectOption("В работе");
  await dialog.getByText("Сохранить").click();
  await dialog.waitFor({ state: "hidden" });
  await go("/opportunities?id=o0");
  await dialog.getByText("Задача", { exact: true }).click();
  await dialog.locator("#name").fill("Проверка возможности");
  await dialog.getByText("Сохранить").click();
  await txt("Проверка возможности").waitFor();
  assert.equal((await data()).tasks[0].opportunity, "o0");
  assert.equal((await data()).opportunities[0].status, "В работе");
  assert.deepEqual(errors, []);
  console.log("6 OK");
} catch (e) {
  console.log(
    page.url(),
    errors,
    (await page.locator("body").innerText()).slice(-700),
  );
  throw e;
} finally {
  await browser.close();
}
