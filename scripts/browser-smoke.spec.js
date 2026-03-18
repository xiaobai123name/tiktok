import { expect, test } from "@playwright/test";

test.describe("browser smoke", () => {
  test("user-facing flow and admin overview", async ({ browser }) => {
    const suffix = Date.now();
    const username = `ui_smoke_${suffix}`;
    const email = `${username}@example.com`;
    const password = "Smoke123456";
    const commentText = `Browser smoke comment ${suffix}`;

    const userContext = await browser.newContext({
      viewport: { width: 430, height: 900 }
    });
    const userPage = await userContext.newPage();

    await userPage.goto("/");
    await expect(userPage.locator(".feed-card").first()).toBeVisible();
    await expect(userPage.locator(".bottom-nav")).toBeVisible();

    await userPage.goto("/register");
    await userPage.getByPlaceholder("用户名").fill(username);
    await userPage.getByPlaceholder("邮箱").fill(email);
    await userPage.getByPlaceholder("密码，至少 6 位").fill(password);
    await userPage.getByRole("button", { name: "注册" }).click();

    await userPage.waitForURL("**/");
    await expect(userPage.locator(".feed-card").first()).toBeVisible();

    const firstCard = userPage.locator(".feed-card").first();
    const actionButtons = firstCard.locator(".feed-card__side .action-pill");
    await expect(actionButtons).toHaveCount(3);

    await actionButtons.nth(1).click();
    await expect(userPage.locator(".comments-drawer")).toBeVisible();
    await userPage.getByPlaceholder("说点什么...").fill(commentText);
    await userPage.getByRole("button", { name: "发送" }).click();
    await expect(
      userPage.locator(".comment-item").filter({ hasText: commentText })
    ).toBeVisible();
    await userPage.getByRole("button", { name: "关闭" }).click();
    await expect(userPage.locator(".comments-drawer")).toHaveCount(0);

    await actionButtons.nth(2).click();
    await userPage.goto("/favorites");
    await expect(userPage.locator(".favorite-card").first()).toBeVisible();

    await userPage.goto("/profile");
    await expect(userPage.locator(".profile-head")).toContainText(username);

    await userContext.close();

    const adminContext = await browser.newContext({
      viewport: { width: 1440, height: 960 }
    });
    const adminPage = await adminContext.newPage();

    await adminPage.goto("/admin/login");
    await adminPage.getByPlaceholder("用户名或邮箱").fill("admin");
    await adminPage.getByPlaceholder("密码").fill("Admin123456");
    await adminPage.getByRole("button", { name: "进入后台" }).click();

    await adminPage.waitForURL("**/admin/videos");
    await expect(adminPage.locator(".admin-video-card").first()).toBeVisible();
    await expect(adminPage.locator(".admin-shell h1")).toContainText("视频管理");

    await adminPage.getByRole("link", { name: "评论管理" }).click();
    await adminPage.waitForURL("**/admin/comments");
    await expect(adminPage.locator(".comment-table__row").first()).toBeVisible();
    await expect(adminPage.locator(".admin-shell h1")).toContainText("评论管理");

    await adminContext.close();
  });
});
