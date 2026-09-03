/*
  Warnings:

  - A unique constraint covering the columns `[jobId]` on the table `MonitorCheck` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "MonitorCheck" ADD COLUMN     "jobId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "MonitorCheck_jobId_key" ON "MonitorCheck"("jobId");
