import { generateQuickDeliveryDocx } from "@/utils/quickDeliveryDocx";

export async function generateWord(fromAddress, toAddresses, layout) {
  return generateQuickDeliveryDocx(fromAddress, toAddresses, layout);
}

