// Yöneticinin açtığı hesap: bağlantı tek kullanımlık, süreli; şifre belirlenmeden giriş yapılamaz.

import { afterAll, expect, it } from "vitest";
import { cleanupUsers, createUser, db, describeDb } from "./helpers";

const users: string[] = [];
const emails: string[] = [];
afterAll(async () => {
  if (!users.length) return;
  await (await db()).emailMessage.deleteMany({ where: { to: { in: emails } } });
  await cleanupUsers(users);
});

const APP_URL = "http://test.local";
const PASSWORD = "Yeni-Juri-Sifresi-1";

async function setup() {
  const prisma = await db();
  const service = await import("@/modules/accounts/invite");
  const admin = await createUser({ isSystemAdmin: true });
  const email = `juri-${admin.id.slice(-8)}@disaridan.example`;
  users.push(admin.id);
  emails.push(email);
  const id = await service.createUserByAdmin(admin.id, { name: "Dış Jüri", email }, APP_URL);
  users.push(id);
  const lastToken = async () => {
    const mail = await prisma.emailMessage.findFirstOrThrow({ where: { to: email }, orderBy: { createdAt: "desc" } });
    return decodeURIComponent(/token=([^\s"&]+)/.exec(mail.text)![1]!);
  };
  return { prisma, service, admin, email, id, lastToken };
}

describeDb("Yöneticinin hesap açması", () => {
  it("bağlantıyla şifre belirlenir, e-posta doğrulanır, bağlantı ikinci kez çalışmaz", async () => {
    const { prisma, service, admin, email, id, lastToken } = await setup();
    expect((await prisma.user.findUniqueOrThrow({ where: { id } })).passwordHash).toBeNull();
    await expect(service.createUserByAdmin(admin.id, { name: "Aynı Kişi", email }, APP_URL)).rejects.toThrow(/zaten/);
    const token = await lastToken();
    await service.activateAccount(token, PASSWORD);
    const after = await prisma.user.findUniqueOrThrow({ where: { id } });
    expect(after.passwordHash).toMatch(/^\$argon2id/);
    expect(after.emailVerifiedAt).not.toBeNull();
    await expect(service.activateAccount(token, "Baska-Bir-Sifre-2")).rejects.toThrow(service.INVALID_ACTIVATION_LINK);
    await expect(service.resendActivation(admin.id, id, APP_URL)).rejects.toThrow(/etkinleştirilmiş/);
  });

  it("yeni bağlantı eskisini geçersiz kılar; süresi dolan ve pasif hesabın bağlantısı çalışmaz", async () => {
    const { prisma, service, admin, id, lastToken } = await setup();
    const first = await lastToken();
    await service.resendActivation(admin.id, id, APP_URL);
    await expect(service.activateAccount(first, PASSWORD)).rejects.toThrow(/geçersiz/);
    const second = await lastToken();
    await prisma.user.update({ where: { id }, data: { isActive: false } });
    await expect(service.activateAccount(second, PASSWORD)).rejects.toThrow(/geçersiz/);
    await prisma.user.update({ where: { id }, data: { isActive: true } });
    await prisma.authToken.updateMany({ where: { userId: id, usedAt: null }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(service.activateAccount(second, PASSWORD)).rejects.toThrow(/geçersiz/);
  });
});
