import { prisma } from "./db.js";
import { hashPassword } from "./security/password.js";
import { loadDotenv } from "./loadDotenv.js";
import { loadEnv } from "./env.js";

export async function seedUsers() {
  loadDotenv();
  loadEnv();
  const adminHash = await hashPassword("Admin#2026");
  const operatorHash = await hashPassword("Susun#2026");
  await prisma.user.upsert({
    where: { email: "admin@disdik.local" },
    update: {},
    create: { email: "admin@disdik.local", nama: "Admin Aplikasi", passwordHash: adminHash, role: "ADMIN", subKegiatanScopes: ["*"], mfaRequired: true }
  });
  await prisma.user.upsert({
    where: { email: "operator@disdik.local" },
    update: {},
    create: { email: "operator@disdik.local", nama: "Staf Operator", passwordHash: operatorHash, role: "OPERATOR", subKegiatanScopes: ["*"], mfaRequired: false }
  });
  await prisma.appSetting.upsert({
    where: { key: "auditThreshold" },
    update: {},
    create: { key: "auditThreshold", value: "2000000000" }
  });
  const pagu = await prisma.masterPaguRekening.findFirst({ where: { tahunAnggaran: 2026, kodeRekening: "5.1.02.03.002.00035" } });
  if (!pagu) {
    await prisma.masterPaguRekening.create({
      data: {
        tahunAnggaran: 2026,
        kodeRekening: "5.1.02.03.002.00035",
        kegiatan: "Pemeliharaan Barang Milik Daerah Penunjang Urusan Pemerintahan Daerah",
        subKegiatan: "Penyediaan Jasa Pemeliharaan, Biaya Pemeliharaan, Pajak dan Perizinan Kendaraan Dinas Operasional atau Lapangan",
        paguMurni: 225100000,
        paguAktif: 225100000,
        jenisDpa: "MURNI",
        versi: 1
      }
    });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedUsers().then(() => prisma.$disconnect());
}
