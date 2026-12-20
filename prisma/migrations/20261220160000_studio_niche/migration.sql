-- CreateTable
CREATE TABLE "NicheProfile" (
    "id" TEXT NOT NULL,
    "network" "SocialNetwork" NOT NULL,
    "handle" TEXT NOT NULL,
    "name" TEXT,
    "note" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NicheProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NicheScan" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "themes" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NicheScan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NicheProfile_network_handle_key" ON "NicheProfile"("network", "handle");

-- CreateIndex
CREATE UNIQUE INDEX "NicheScan_date_key" ON "NicheScan"("date");

