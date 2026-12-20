-- CreateEnum
CREATE TYPE "ContentPillar" AS ENUM ('ai_dev_workflow', 'frontend_at_scale', 'legacy_to_cloud', 'build_in_public', 'dev_career');

-- CreateEnum
CREATE TYPE "IdeaSource" AS ENUM ('skill', 'manual', 'ai_daily');

-- CreateEnum
CREATE TYPE "IdeaStatus" AS ENUM ('idea', 'approved', 'discarded');

-- CreateEnum
CREATE TYPE "SocialNetwork" AS ENUM ('linkedin', 'x');

-- CreateEnum
CREATE TYPE "SocialPostStatus" AS ENUM ('draft', 'approved', 'scheduled', 'published');

-- CreateTable
CREATE TABLE "ContentIdea" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "insight" TEXT NOT NULL,
    "pillar" "ContentPillar" NOT NULL,
    "source" "IdeaSource" NOT NULL DEFAULT 'manual',
    "sourceLabel" TEXT,
    "status" "IdeaStatus" NOT NULL DEFAULT 'idea',
    "feedbackReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentIdea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialPost" (
    "id" TEXT NOT NULL,
    "ideaId" TEXT,
    "network" "SocialNetwork" NOT NULL,
    "locale" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "thread" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "firstComment" TEXT,
    "status" "SocialPostStatus" NOT NULL DEFAULT 'draft',
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "publishedUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "blocklist" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "defaultHour" INTEGER NOT NULL DEFAULT 8,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContentIdea_status_createdAt_idx" ON "ContentIdea"("status", "createdAt");

-- CreateIndex
CREATE INDEX "SocialPost_status_scheduledAt_idx" ON "SocialPost"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "SocialPost_ideaId_idx" ON "SocialPost"("ideaId");

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "ContentIdea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

