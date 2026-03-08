import { generateQuickDeliveryPdf } from "@/utils/quickDeliveryPdf";

export async function generatePDF(fromAddress, toAddresses, layout) {
  return generateQuickDeliveryPdf(fromAddress, toAddresses, layout);
}

