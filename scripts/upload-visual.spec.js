import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";

const screenshotDir = path.resolve(process.cwd(), "artifacts", "mobile-screenshots");
const sampleVideoPath = path.resolve(
  process.cwd(),
  "server",
  "uploads",
  "videos",
  "sample-flower.mp4"
);

function ensureScreenshotDir() {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

function createTempPng() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "tikflow-upload-"));
  const coverPath = path.join(tempDir, "cover.png");
  const pngBase64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aV7sAAAAASUVORK5CYII=";
  fs.writeFileSync(coverPath, Buffer.from(pngBase64, "base64"));
  return { tempDir, coverPath };
}

async function adminLogin(page) {
  await page.goto("/admin/login");
  const inputs = page.locator(".admin-auth__card .auth-input");
  await inputs.nth(0).fill("admin");
  await inputs.nth(1).fill("Admin123456");
  await page.locator(".admin-auth__card .primary-button").click();
  await page.waitForURL("**/admin/videos");
}

test.describe("upload visibility and mobile screenshot review", () => {
  test("admin upload is immediately visible on frontend and mobile screenshots are captured", async ({
    browser
  }) => {
    test.setTimeout(90_000);

    ensureScreenshotDir();

    const suffix = Date.now();
    const uploadTitle = `Visual Upload ${suffix}`;
    const { tempDir, coverPath } = createTempPng();
    let uploadedVideoId = null;
    let adminToken = null;

    const adminContext = await browser.newContext({
      viewport: { width: 1440, height: 960 }
    });
    const adminPage = await adminContext.newPage();

    const mobileContext = await browser.newContext({
      viewport: { width: 430, height: 900 }
    });
    const mobilePage = await mobileContext.newPage();
    let memberContext = null;

    try {
      await adminLogin(adminPage);
      await adminPage.goto("/admin/videos/new");

      const formInputs = adminPage.locator(".admin-form .auth-input");
      await formInputs.nth(0).fill(uploadTitle);
      await formInputs.nth(1).fill("Uploaded in browser e2e verification");
      await formInputs.nth(2).fill("visual, upload, e2e");
      await formInputs.nth(3).selectOption("published");
      await formInputs.nth(4).fill("88");
      await formInputs.nth(5).fill("6");

      const fileInputs = adminPage.locator(".admin-form input[type='file']");
      await fileInputs.nth(0).setInputFiles(sampleVideoPath);
      await fileInputs.nth(1).setInputFiles(coverPath);

      await adminPage.locator(".admin-form .primary-button").click();
      await adminPage.waitForURL("**/admin/videos");
      const uploadedCard = adminPage.locator(".admin-video-card").filter({ hasText: uploadTitle });
      await expect(uploadedCard).toBeVisible();
      const editHref = await uploadedCard.locator("a[href*='/admin/videos/']").first().getAttribute("href");
      const matchedId = editHref?.match(/\/admin\/videos\/(\d+)\/edit/);
      uploadedVideoId = matchedId ? Number(matchedId[1]) : null;
      adminToken = await adminPage.evaluate(() => window.localStorage.getItem("tikflow-token"));

      await mobilePage.goto(`/?refresh=${suffix}`);
      await expect(mobilePage.locator(".feed-card").first()).toBeVisible();
      await expect(mobilePage.locator(".feed-card__meta h2").first()).toContainText(uploadTitle);
      await mobilePage.screenshot({
        path: path.join(screenshotDir, "mobile-home-after-upload.png")
      });

      const actionButtons = mobilePage.locator(".feed-card").first().locator(".feed-card__side .action-pill");
      await actionButtons.nth(1).click();
      await expect(mobilePage.locator(".comments-drawer")).toBeVisible();
      await mobilePage.screenshot({
        path: path.join(screenshotDir, "mobile-comments-drawer.png")
      });

      const memberLoginResponse = await adminPage.request.post(
        "http://localhost:4000/api/auth/login",
        {
          data: {
            emailOrUsername: "demo_ava",
            password: "Demo123456"
          }
        }
      );
      const memberLoginJson = await memberLoginResponse.json();
      const memberToken = memberLoginJson.data.token;

      memberContext = await browser.newContext({
        viewport: { width: 430, height: 900 }
      });
      await memberContext.addInitScript((token) => {
        window.localStorage.setItem("tikflow-token", token);
      }, memberToken);
      const memberPage = await memberContext.newPage();

      await memberPage.goto("/favorites");
      await expect(memberPage.locator(".favorite-card").first()).toBeVisible();
      await memberPage.screenshot({
        path: path.join(screenshotDir, "mobile-favorites.png")
      });

      await memberPage.goto("/profile");
      await expect(memberPage.locator(".profile-head")).toContainText("demo_ava");
      await memberPage.screenshot({
        path: path.join(screenshotDir, "mobile-profile.png")
      });
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
      if (uploadedVideoId && adminToken) {
        try {
          await adminPage.request.fetch(
            `http://localhost:4000/api/admin/videos/${uploadedVideoId}`,
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${adminToken}`
              }
            }
          );
        } catch {
          // Best-effort cleanup. The assertion path above is the actual test target.
        }
      }
      await memberContext?.close().catch(() => undefined);
    }
  });
});
