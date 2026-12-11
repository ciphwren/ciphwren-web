// The links to other sites on the login and signup pages and in the side menu: only to this fork's
// repository and the Ciphwren website, none to EteSync's services and none to pages that don't exist
const { check, open, run } = require("../lib");

const repo = "https://github.com/ciphwren/ciphwren-web";
const website = "https://www.ciphwren.com/";
const faq = website + "faq";
// The website's pages and FAQ entries that exist
const allowed = [repo, repo + "/issues", website, faq, faq + "#forgot-password", faq + "#web-client"];

// The links of the page that go to another site
async function externalLinks(page) {
  return page.evaluate(() => [...document.querySelectorAll("a[href]")]
    .map((a) => a.href)
    .filter((href) => new URL(href).origin !== location.origin));
}

function checkLinks(where, links) {
  check(`${where}: no links to EteSync's sites`, !links.some((l) => /etesync\.com|etebase\.com/.test(l)), links);
  check(`${where}: only links to the repository and the website's pages`, links.every((l) => allowed.includes(l)), links);
}

run(async () => {
  const app = await open();
  const { page } = app;

  await page.getByRole("button", { name: "Log In" }).waitFor();
  const login = await externalLinks(page);
  checkLinks("login page", login);
  check("login page: the source code link is kept", login.includes(repo), login);
  check("login page: links to the website", login.includes(website), login);
  check("login page: forgot password goes to its FAQ entry",
    await page.getByRole("link", { name: "Forgot password?" }).getAttribute("href") === faq + "#forgot-password");
  check("login page: links to the FAQ about the web client",
    await page.getByRole("link", { name: "Is the web client safe to use?" }).getAttribute("href") === faq + "#web-client");

  await page.getByRole("link", { name: "create an account" }).click();
  await page.getByRole("heading", { name: "Create your account" }).waitFor();
  checkLinks("signup page", await externalLinks(page));
  check("signup page: no free trial notice", await page.getByText(/free trial/i).count() === 0);
  check("signup page: no terms of service", await page.getByText(/terms of service/i).count() === 0);
  check("signup page: still warns that the password can't be recovered",
    await page.getByText(/remember your password/).isVisible());

  await page.getByRole("link", { name: "log in to your account" }).click();
  await app.loginToPim();
  await page.locator("header button").first().click();
  await page.getByText("External Links").waitFor();
  const menu = await externalLinks(page);
  checkLinks("side menu", menu);
  check("side menu: links to the website, FAQ, source code and to report an issue",
    [website, faq, repo, repo + "/issues"].every((l) => menu.includes(l)), menu);

  await app.close(check);
});
