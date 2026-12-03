// An account the server doesn't take changes from (read only on the server, e.g. when its
// subscription ended): syncing (which only reads) goes on without errors and shows what's new, a
// change made in the app says at once that it wasn't saved, and the same sync error is listed only
// once. Once the server takes changes again, saving works. It uses an account of its own, and the
// server's internal API (ETEBASE_INTERNAL_API_SECRET) to make it read only.
const { check, config, Etebase, itemsWith, open, run, unique, api } = require("../lib");

const secret = process.env.E2E_INTERNAL_SECRET || "e2e-internal-secret-of-the-test-server";
async function internal(method, path, body) {
  const res = await fetch(`${config.serverUrl}/internal/v1${path}`, {
    method,
    headers: { Authorization: `Internal ${secret}`, "Content-Type": "application/json" },
    body: (body) ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`the server's internal API (${method} ${path}) answered ${res.status}: ${await res.text()}`);
  }
  return (res.status === 204) ? undefined : res.json();
}

const vcard = (uid, name) => `BEGIN:VCARD\r\nVERSION:4.0\r\nUID:${uid}\r\nFN:${name}\r\nN:${name};;;;\r\nEND:VCARD\r\n`;

run(async () => {
  const id = unique();
  config.username = `web-ro-${id}`;
  config.password = "read-only-tester-password";
  await (await Etebase.Account.signup({ username: config.username, email: `${config.username}@example.invalid` }, config.password, config.serverUrl)).logout();
  const { user_id: userId } = await internal("GET", `/users/by-username/${config.username}/`);
  const setReadOnly = (readOnly) => internal("PUT", `/users/${userId}/limits/`, { read_only: readOnly });

  const app = await open();
  const { page } = app;
  await app.loginToPim();
  // (the browser logs the refused upload)
  app.expectConsoleError(/status of 403/);
  await api.addItem("etebase.vcard", vcard(`before-${id}`, `Before${id}`));
  await setReadOnly(true);

  // Syncing only reads, so it goes on, again and again, without errors
  await page.getByRole("tab", { name: "Address Book" }).click();
  await page.waitForURL(/\/pim\/contacts$/);
  for (let i = 0; i < 3; i++) {
    await app.sync();
  }
  check("syncing a read-only account gives no errors", (await app.syncErrors()) === "", await app.syncErrors());
  check("and shows the contacts", await page.getByText(`Before${id}`).isVisible());

  // A new contact can't be saved, and the app says so at once
  await page.locator("button[class*=Fab]").click();
  await page.waitForURL(/\/contacts\/new/);
  await page.locator("input[name=firstName]").fill("Refused");
  await page.locator("input[name=lastName]").fill(`Contact${id}`);
  await page.getByRole("button", { name: "Save" }).click();
  const message = page.getByText(/The server doesn't accept changes from this account at the moment/);
  await message.waitFor({ timeout: 10000 }).catch(() => {});
  check("saving says the server doesn't accept changes", await message.isVisible(), await page.innerText("body"));
  check("with the server's reason", (await page.innerText("body")).includes("This account can't be changed at the moment."));
  check("the contact isn't on the server", (await itemsWith("etebase.vcard", `Contact${id}`)).length === 0);
  check("and the form stays open, with what was typed", page.url().includes("/contacts/new") && (await page.locator("input[name=lastName]").inputValue()) === `Contact${id}`);

  // What's new on the server still comes
  await setReadOnly(false);
  await api.addItem("etebase.vcard", vcard(`elsewhere-${id}`, `Elsewhere${id}`));
  await setReadOnly(true);
  await page.goto(new URL("/pim/contacts", page.url()).toString());
  await app.synced();
  await app.sync();
  check("a contact added elsewhere still shows up", await page.getByText(`Elsewhere${id}`).isVisible());

  // Once the server takes changes again, saving works
  await setReadOnly(false);
  await page.locator("button[class*=Fab]").click();
  await page.waitForURL(/\/contacts\/new/);
  await page.locator("input[name=firstName]").fill("Accepted");
  await page.locator("input[name=lastName]").fill(`Contact${id}`);
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/pim\/contacts(\/[^/]+)?$/);
  await app.synced();
  check("then the contact is saved on the server", (await itemsWith("etebase.vcard", `FN:Accepted Contact${id}`)).length === 1);
  check("no sync errors", (await app.syncErrors()) === "", await app.syncErrors());
  await app.close(check);
});
