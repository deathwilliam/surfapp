-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "hidden_by_receiver_at" TIMESTAMP(3),
ADD COLUMN     "hidden_by_sender_at" TIMESTAMP(3);
