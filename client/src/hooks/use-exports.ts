import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useCreateExport() {
  return useMutation({
    mutationFn: async (data: { batchId: string; fileType: "excel" | "pdf" }) => {
      const validated = api.exports.create.input.parse(data);
      const res = await fetch(api.exports.create.path, {
        method: api.exports.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to generate export");
      return api.exports.create.responses[200].parse(await res.json());
    },
  });
}
