import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const faculties: Record<string, string[]> = {
  "Mühendislik Fakültesi": [
    "Bilgisayar Mühendisliği",
    "Elektrik-Elektronik Mühendisliği",
    "Endüstri Mühendisliği",
  ],
  "Fen-Edebiyat Fakültesi": ["Matematik", "Fizik"],
  "Mimarlık Fakültesi": ["Mimarlık"],
};

async function main() {
  for (const [facultyName, departments] of Object.entries(faculties)) {
    const faculty = await prisma.faculty.upsert({
      where: { name: facultyName },
      update: {},
      create: { name: facultyName },
    });
    for (const name of departments) {
      await prisma.department.upsert({
        where: { facultyId_name: { facultyId: faculty.id, name } },
        update: {},
        create: { name, facultyId: faculty.id },
      });
    }
  }
  const counts = {
    faculties: await prisma.faculty.count(),
    departments: await prisma.department.count(),
  };
  console.log("Seed tamam:", counts);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
