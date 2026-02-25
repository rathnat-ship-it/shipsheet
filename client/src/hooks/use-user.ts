import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const validated = api.user.updateProfile.input.parse(data);
      const res = await fetch(api.user.updateProfile.path, {
        method: api.user.updateProfile.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = api.user.updateProfile.responses[400].parse(await res.json());
          throw new Error(err.message);
        }
        throw new Error("Failed to update profile");
      }
      return api.user.updateProfile.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.auth.me.path] });
      queryClient.invalidateQueries({ queryKey: [api.user.profile.path] });
    },
  });
}
