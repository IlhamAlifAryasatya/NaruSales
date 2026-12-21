
-- CreateEnum
CREATE TYPE "ItemType" AS ENUM ('PRODUCT', 'TREATMENT');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "type" "ItemType" NOT NULL DEFAULT 'PRODUCT';

