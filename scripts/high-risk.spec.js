import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const sampleVideoPath = path.resolve(
  process.cwd(),
  "server",
  "uploads",
  "videos",
  "sample-flower.mp4"
);

const sampleVideoBuffer = fs.readFileSync(sampleVideoPath);

async function loginAdminUI(page) {
  await page.goto("/admin/login");
  const inputs = page.locator(".admin-auth__card .auth-input");
  await inputs.nth(0).fill("admin");
  await inputs.nth(1).fill("Admin123456");
  await page.locator(".admin-auth__card .primary-button").click();
  await page.waitForURL("**/admin/videos");
}

async function registerUserUI(page, suffix) {
  const username = `risk_${suffix}`;
  const email = `${username}@example.com`;
  const password = "Smoke123456";

  await page.goto("/register");
  const inputs = page.locator(".auth-form .auth-input");
  await inputs.nth(0).fill(username);
  await inputs.nth(1).fill(email);
  await inputs.nth(2).fill(password);
  await page.locator(".auth-form .primary-button").click();
  await page.waitForURL("**/");

  return { username, email, password };
}

async function apiLogin(requestContext, username, password) {
  const response = await requestContext.post("http://localhost:4000/api/auth/login", {
    data: {
      emailOrUsername: username,
      password
    }
  });
  const json = await response.json();
  return json.data.token;
}

test.describe("high-risk browser regression", () => {
  test("expired token redirects protected page to login and clears local storage", async ({
    browser
  }) => {
    const context = await browser.newContext({
      viewport: { width: 430, height: 900 }
    });
    await context.addInitScript(() => {
      window.localStorage.setItem("tikflow-token", "invalid.expired.token");
    });

    const page = await context.newPage();
    await page.goto("/favorites");
    await page.waitForURL("**/login");
    await expect(page.locator(".auth-card")).toBeVisible();

    const storedToken = await page.evaluate(() => window.localStorage.getItem("tikflow-token"));
    expect(storedToken).toBeNull();
  });

  test("scrolling feed advances active video and pauses previous one", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 430, height: 900 }
    });
    const page = await context.newPage();

    await page.goto("/");
    await expect(page.locator(".feed-card")).toHaveCount(5);

    const videos = page.locator(".feed-card video");
    await expect
      .poll(async () => videos.nth(0).evaluate((node) => !node.paused), {
        timeout: 10_000
      })
      .toBe(true);

    await page.locator(".feed-shell").evaluate((element) => {
      element.scrollTop = element.clientHeight;
      element.dispatchEvent(new Event("scroll"));
    });

    await expect
      .poll(async () => ({
        firstPaused: await videos.nth(0).evaluate((node) => node.paused),
        secondPlaying: await videos.nth(1).evaluate((node) => !node.paused)
      }))
      .toEqual({
        firstPaused: true,
        secondPlaying: true
      });
  });

  test("admin edit flow works and upload failure returns validation error", async ({
    browser
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 960 }
    });
    const page = await context.newPage();

    let originalVideo = null;
    let editedTitle = null;
    let firstVideoId = null;
    let adminToken = null;

    try {
      await loginAdminUI(page);
      adminToken = await page.evaluate(() => window.localStorage.getItem("tikflow-token"));

      const adminVideosResponse = await page.request.get("http://localhost:4000/api/admin/videos", {
        headers: {
          Authorization: `Bearer ${adminToken}`
        }
      });
      const adminVideosJson = await adminVideosResponse.json();
      originalVideo = adminVideosJson.data[0];

      const firstCard = page.locator(".admin-video-card").first();
      const originalTitle = originalVideo.title;
      const editHref = await firstCard.locator("a[href*='/admin/videos/']").getAttribute("href");
      const match = editHref?.match(/\/admin\/videos\/(\d+)\/edit/);
      firstVideoId = match ? Number(match[1]) : null;
      editedTitle = `${originalTitle} [edit-check]`;

      await firstCard.locator("a[href*='/admin/videos/']").click();
      await page.waitForURL("**/admin/videos/*/edit");
      await page.locator(".admin-form .auth-input").nth(0).fill(editedTitle);
      await page.locator(".admin-form .primary-button").click();
      await page.waitForURL("**/admin/videos");
      await expect(page.locator(".admin-video-card").first().locator("h3")).toContainText(editedTitle);

      const missingCoverResponse = await page.request.post("http://localhost:4000/api/admin/videos", {
        headers: {
          Authorization: `Bearer ${adminToken}`
        },
        multipart: {
          title: `Invalid Upload ${Date.now()}`,
          description: "missing cover",
          tags: "invalid,upload",
          status: "published",
          sortWeight: "10",
          duration: "6",
          videoFile: {
            name: "sample.mp4",
            mimeType: "video/mp4",
            buffer: sampleVideoBuffer
          }
        }
      });

      expect(missingCoverResponse.status()).toBe(400);
    } finally {
      if (adminToken && firstVideoId && originalVideo) {
        await page.request
          .put(`http://localhost:4000/api/admin/videos/${firstVideoId}`, {
            headers: {
              Authorization: `Bearer ${adminToken}`
            },
            multipart: {
              title: originalVideo.title,
              description: originalVideo.description,
              tags: originalVideo.tags.join(","),
              status: originalVideo.status,
              sortWeight: String(originalVideo.sortWeight),
              duration: String(originalVideo.duration)
            }
          })
          .catch(() => undefined);
      }
    }
  });

  test("comment moderation, profile consistency, and failed like rollback all behave correctly", async ({
    browser
  }) => {
    const suffix = Date.now();
    const commentText = `Moderation comment ${suffix}`;

    const userContext = await browser.newContext({
      viewport: { width: 430, height: 900 }
    });
    const userPage = await userContext.newPage();

    const { username, password } = await registerUserUI(userPage, suffix);

    const actionButtons = userPage.locator(".feed-card").first().locator(".feed-card__side .action-pill");
    await actionButtons.nth(1).click();
    await expect(userPage.locator(".comments-drawer")).toBeVisible();
    await userPage.locator(".comments-drawer .inline-input").fill(commentText);
    await userPage.locator(".comments-drawer .primary-button").click();
    await expect(userPage.locator(".comment-item").filter({ hasText: commentText })).toBeVisible();

    const userToken = await apiLogin(userPage.request, username, password);
    const adminToken = await apiLogin(userPage.request, "admin", "Admin123456");
    const adminCommentsResponse = await userPage.request.get("http://localhost:4000/api/admin/comments", {
      headers: {
        Authorization: `Bearer ${adminToken}`
      }
    });
    const adminComments = await adminCommentsResponse.json();
    const createdComment = adminComments.data.find((item) => item.content === commentText);
    expect(createdComment).toBeTruthy();

    await userPage.reload();
    const favoriteButton = userPage
      .locator(".feed-card")
      .first()
      .locator(".feed-card__side .action-pill")
      .nth(2);
    await favoriteButton.click();
    await userPage.goto("/favorites");
    await expect(userPage.locator(".favorite-card")).toHaveCount(1);

    await userPage.goto("/profile");
    const stats = await userPage.locator(".stats-card strong").allTextContents();
    expect(stats[0]).toBe("1");
    expect(stats[1]).toBe("1");

    await userPage.request.delete(
      `http://localhost:4000/api/admin/comments/${createdComment.id}`,
      {
        headers: {
          Authorization: `Bearer ${adminToken}`
        }
      }
    );

    await userPage.goto("/");
    await userPage.locator(".feed-card").first().locator(".feed-card__side .action-pill").nth(1).click();
    await expect(userPage.locator(".comments-drawer")).toBeVisible();
    await expect(userPage.locator(".comment-item").filter({ hasText: commentText })).toHaveCount(0);

    await userPage.goto(`/?rollback=${suffix}`);
    await expect(userPage.locator(".feed-card").first()).toBeVisible();

    const likeButton = userPage
      .locator(".feed-card")
      .first()
      .locator(".feed-card__side .action-pill")
      .nth(0);
    const beforeLikeText = await likeButton.textContent();
    let blocked = false;
    await userPage.route("**/api/videos/*/like", (route) => {
      if (!blocked) {
        blocked = true;
        route.abort("failed");
        return;
      }
      route.continue();
    });

    await likeButton.click();
    await expect
      .poll(async () => likeButton.textContent(), {
        timeout: 10_000
      })
      .toBe(beforeLikeText);

    await userPage.unroute("**/api/videos/*/like");
    await expect(userPage.locator(".toast")).toBeVisible();
  });
});
