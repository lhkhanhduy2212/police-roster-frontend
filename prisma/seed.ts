import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // ============================================
  // 1. Upsert Team: "Tổ Trực Ban" (TEAM_DUTY)
  // ============================================
  console.log('📦 Creating/updating "Tổ Trực Ban" team...');
  
  const teamDuty = await prisma.team.upsert({
    where: { code: 'TEAM_DUTY' },
    update: {
      name: 'Tổ Trực Ban',
      description: 'Chuyên trách thường trực xử lý hành chính',
    },
    create: {
      code: 'TEAM_DUTY',
      name: 'Tổ Trực Ban',
      description: 'Chuyên trách thường trực xử lý hành chính',
    },
  });

  console.log(`✅ Team "Tổ Trực Ban" created/updated with ID: ${teamDuty.id}`);

  // ============================================
  // 2. Verify TEAM_UNIT exists (for "Trực Đơn Vị")
  // ============================================
  console.log('🔍 Verifying "Đơn Vị" team exists...');
  
  const teamUnit = await prisma.team.upsert({
    where: { code: 'TEAM_UNIT' },
    update: {
      // Keep existing data, just ensure it exists
    },
    create: {
      code: 'TEAM_UNIT',
      name: 'Đơn Vị',
      description: 'Đơn vị phụ trách trực đơn vị (sleeping/combat readiness)',
    },
  });

  console.log(`✅ Team "Đơn Vị" verified/created with ID: ${teamUnit.id}`);

  // ============================================
  // 3. Update Master Post: "Trực Ban" (POST_TRUC_BAN)
  // ============================================
  console.log('📝 Updating "Trực Ban" master post...');
  
  const trucBanPost = await prisma.masterPost.findUnique({
    where: { code: 'POST_TRUC_BAN' },
  });

  if (!trucBanPost) {
    console.warn('⚠️  Master post "POST_TRUC_BAN" not found. Creating it...');
    
    await prisma.masterPost.create({
      data: {
        code: 'POST_TRUC_BAN',
        name: 'Trực Ban',
        type: 'UNIT_DUTY',
        description: 'Vị trí trực ban đơn vị',
        managingTeamId: teamDuty.id,
      },
    });
    
    console.log('✅ Master post "Trực Ban" created and linked to "Tổ Trực Ban"');
  } else {
    // Update existing post to link to TEAM_DUTY
    await prisma.masterPost.update({
      where: { code: 'POST_TRUC_BAN' },
      data: {
        managingTeamId: teamDuty.id,
      },
    });
    
    console.log(`✅ Master post "Trực Ban" (ID: ${trucBanPost.id}) updated to link to "Tổ Trực Ban"`);
  }

  // ============================================
  // 4. Verify "Trực Đơn Vị" post is linked to TEAM_UNIT
  // ============================================
  console.log('🔍 Verifying "Trực Đơn Vị" post configuration...');
  
  const trucDonViPost = await prisma.masterPost.findUnique({
    where: { code: 'POST_TRUC_DON_VI' },
  });

  if (trucDonViPost) {
    if (trucDonViPost.managingTeamId !== teamUnit.id) {
      console.log('⚠️  "Trực Đơn Vị" post is not linked to TEAM_UNIT. Updating...');
      await prisma.masterPost.update({
        where: { code: 'POST_TRUC_DON_VI' },
        data: {
          managingTeamId: teamUnit.id,
        },
      });
      console.log('✅ "Trực Đơn Vị" post updated to link to "Đơn Vị" team');
    } else {
      console.log('✅ "Trực Đơn Vị" post is correctly linked to "Đơn Vị" team');
    }
  } else {
    console.warn('⚠️  Master post "POST_TRUC_DON_VI" not found. You may need to create it separately.');
  }

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

